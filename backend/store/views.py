import logging
from decimal import Decimal, ROUND_HALF_UP

from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import api_view
from rest_framework.decorators import permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import APIException
from django.db.models import DecimalField, OuterRef, Subquery, Value
from django.db.models.functions import Coalesce

from .models import Category, ContactMessage, NewsletterSubscriber, Order, OrderItem, Product, TagDiscount
from .serializers import (
    CategorySerializer,
    ContactMessageSerializer,
    NewsletterSubscriberSerializer,
    OrderPaymentMethodSerializer,
    ProductSerializer,
)

logger = logging.getLogger(__name__)


class OrderEmailDeliveryError(APIException):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = 'The order confirmation email could not be sent. The order was not placed.'


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    lookup_field = 'slug'


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Product.objects.filter(active=True)
    serializer_class = ProductSerializer

    def get_queryset(self):
        discount = TagDiscount.objects.filter(tag__iexact=OuterRef('tag')).values('percentage')[:1]
        queryset = super().get_queryset().annotate(
            discount=Coalesce(
                Subquery(discount, output_field=DecimalField(max_digits=5, decimal_places=2)),
                Value(Decimal('0.00'), output_field=DecimalField(max_digits=5, decimal_places=2)),
            )
        )
        category = self.request.query_params.get('category')
        search = self.request.query_params.get('search')
        if category:
            queryset = queryset.filter(category__slug=category)
        if search:
            queryset = queryset.filter(name__icontains=search)
        return queryset


class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Order.objects.prefetch_related('items').none()
    lookup_field = 'order_number'

    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return Order.objects.none()
        return Order.objects.filter(user=self.request.user).prefetch_related('items')

    def get_serializer_class(self):
        from .serializers import OrderDetailSerializer
        return OrderDetailSerializer


@api_view(['PATCH'])
def update_order_status(request, order_number):
    if not request.user.is_authenticated:
        return Response({'detail': 'Sign in to update orders.'}, status=status.HTTP_401_UNAUTHORIZED)
    try:
        order = Order.objects.get(order_number=order_number, user=request.user)
    except Order.DoesNotExist:
        return Response({'detail': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

    status_value = str(request.data.get('status', '')).strip()
    valid_statuses = [choice[0] for choice in Order.STATUS_CHOICES]
    if status_value not in valid_statuses:
        return Response({'detail': 'Invalid order status.'}, status=status.HTTP_400_BAD_REQUEST)

    order.status = status_value
    order.save(update_fields=['status'])
    return Response({'order_number': order.order_number, 'status': order.status})


@api_view(['POST'])
def subscribe_newsletter(request):
    serializer = NewsletterSubscriberSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response({'detail': 'Subscribed successfully.'}, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
def submit_contact(request):
    serializer = ContactMessageSerializer(data=request.data)
    if serializer.is_valid():
        ContactMessage.objects.create(**serializer.validated_data)
        return Response({'detail': 'Message received.'}, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@transaction.atomic
def place_order(request):
    payment_method_serializer = OrderPaymentMethodSerializer(data=request.data)
    if not payment_method_serializer.is_valid():
        return Response(
            {'detail': 'Invalid payment_method. Choose "cod" or "online".'},
            status=status.HTTP_400_BAD_REQUEST,
        )
    payment_method = payment_method_serializer.validated_data['payment_method']

    account_email = request.user.email.strip()
    try:
        validate_email(account_email)
    except ValidationError:
        return Response(
            {'detail': 'Add a valid email address to your account before placing an order.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    customer_name = str(request.data.get('customer_name', '')).strip()
    customer_email = str(request.data.get('customer_email', '')).strip()
    customer_phone = str(request.data.get('customer_phone', '')).strip()
    shipping_address = str(request.data.get('shipping_address', '')).strip()
    cart = request.data.get('items', [])

    if not all([customer_name, customer_email, customer_phone, shipping_address]):
        return Response({'detail': 'Complete all customer and shipping fields.'}, status=status.HTTP_400_BAD_REQUEST)
    try:
        validate_email(customer_email)
    except ValidationError:
        return Response({'detail': 'Enter a valid email address.'}, status=status.HTTP_400_BAD_REQUEST)
    if len(customer_phone) < 7 or not any(character.isdigit() for character in customer_phone):
        return Response({'detail': 'Enter a valid phone number.'}, status=status.HTTP_400_BAD_REQUEST)
    if not cart:
        return Response({'detail': 'Your bag is empty.'}, status=status.HTTP_400_BAD_REQUEST)
    if not isinstance(cart, list):
        return Response({'detail': 'Invalid cart data.'}, status=status.HTTP_400_BAD_REQUEST)

    total = Decimal('0.00')
    prepared_items = []
    tag_discounts = {
        discount.tag.casefold(): discount.percentage
        for discount in TagDiscount.objects.all()
    }
    for item in cart:
        if not isinstance(item, dict):
            return Response({'detail': 'Invalid cart item.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            product_id = int(item['product_id'])
            quantity = int(item['quantity'])
        except (KeyError, TypeError, ValueError):
            return Response({'detail': 'Invalid cart item.'}, status=status.HTTP_400_BAD_REQUEST)
        if quantity < 1:
            return Response({'detail': 'Quantity must be at least 1.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            product = Product.objects.select_for_update().get(pk=product_id)
        except Product.DoesNotExist:
            return Response({'detail': 'A product in your bag is unavailable.'}, status=status.HTTP_400_BAD_REQUEST)
        if not product.active:
            return Response({'detail': f'{product.name} is unavailable.'}, status=status.HTTP_400_BAD_REQUEST)
        if quantity > product.stock:
            return Response({'detail': f'Only {product.stock} of {product.name} is available.'}, status=status.HTTP_400_BAD_REQUEST)

        percentage = tag_discounts.get(product.tag.casefold(), Decimal('0.00'))
        unit_price = (product.price * (Decimal('100.00') - percentage) / Decimal('100.00')).quantize(
            Decimal('0.01'),
            rounding=ROUND_HALF_UP,
        )
        prepared_items.append((product, quantity, unit_price))
        total += unit_price * quantity

    order_number = f"PL-{timezone.now().strftime('%Y%m%d%H%M%S')}-{timezone.now().microsecond:06d}"
    order = Order.objects.create(
        order_number=order_number,
        user=request.user,
        customer_name=customer_name,
        customer_email=customer_email,
        customer_phone=customer_phone,
        shipping_address=shipping_address,
        payment_method=payment_method,
        status=Order.STATUS_PENDING,
        total=total,
    )

    for product, quantity, unit_price in prepared_items:
        OrderItem.objects.create(
            order=order,
            product=product,
            product_name=product.name,
            unit_price=unit_price,
            quantity=quantity,
        )
        product.stock -= quantity
        product.save(update_fields=['stock'])

    item_lines = [
        f'{item.product_name} × {item.quantity} — ₹{item.subtotal:.2f}'
        for item in order.items.all()
    ]
    email_body = '\n'.join([
        f'Thank you for your order, {order.customer_name}.',
        '',
        f'Order: {order.order_number}',
        *item_lines,
        '',
        f'Total: ₹{order.total:.2f}',
    ])
    try:
        sent_count = send_mail(
            subject=f'PL Studio order confirmation — {order.order_number}',
            message=email_body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[account_email],
            fail_silently=False,
        )
    except Exception as error:
        logger.exception('Could not send order confirmation for %s', order.order_number)
        raise OrderEmailDeliveryError() from error
    if sent_count != 1:
        logger.error('Order confirmation was not sent for %s', order.order_number)
        raise OrderEmailDeliveryError()

    return Response({
        'order_number': order.order_number,
        'total': str(order.total),
        'status': order.status,
    }, status=status.HTTP_201_CREATED)


