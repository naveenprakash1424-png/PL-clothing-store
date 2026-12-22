from io import StringIO
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core import mail
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APIClient

from .models import Category, Order, OrderItem, Product, TagDiscount


class OrderPlacementTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username='customer',
            email='account@example.com',
            password='StrongPassword!123',
        )
        self.category = Category.objects.create(name='Outerwear', slug='outerwear')
        self.product = Product.objects.create(
            name='Canvas jacket',
            description='Cotton canvas',
            price=Decimal('20.00'),
            tag='Limited',
            category=self.category,
            image='https://example.com/jacket.jpg',
            stock=10,
        )
        self.payload = {
            'customer_name': 'Customer Name',
            'customer_email': 'checkout@example.com',
            'customer_phone': '1234567890',
            'shipping_address': '1 Example Street, City',
            'payment_method': 'cod',
            'items': [{'product_id': self.product.pk, 'quantity': 2}],
        }
        self.client = APIClient()

    def test_guest_cannot_place_order(self):
        response = self.client.post('/api/orders/place/', self.payload, format='json')

        self.assertIn(response.status_code, (401, 403))
        self.assertFalse(Order.objects.exists())

    @override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
    def test_signed_in_order_uses_tag_discount_and_emails_account_address(self):
        TagDiscount.objects.create(tag='limited', percentage=Decimal('25.00'))
        self.client.force_authenticate(self.user)

        response = self.client.post('/api/orders/place/', self.payload, format='json')

        self.assertEqual(response.status_code, 201, response.data)
        order = Order.objects.get(order_number=response.data['order_number'])
        item = OrderItem.objects.get(order=order)
        self.assertEqual(order.user, self.user)
        self.assertEqual(order.total, Decimal('30.00'))
        self.assertEqual(item.unit_price, Decimal('15.00'))
        self.assertEqual(item.quantity, 2)
        self.assertEqual(self.product.__class__.objects.get(pk=self.product.pk).stock, 8)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ['account@example.com'])
        self.assertIn(order.order_number, mail.outbox[0].body)

    @override_settings(EMAIL_BACKEND='missing.email.backend')
    def test_order_is_not_saved_if_confirmation_email_fails(self):
        self.client.force_authenticate(self.user)

        with self.assertLogs('store.views', level='ERROR'):
            response = self.client.post('/api/orders/place/', self.payload, format='json')

        self.assertEqual(response.status_code, 503)
        self.assertFalse(Order.objects.exists())
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 10)

    def test_product_api_exposes_admin_configured_tag_discount(self):
        TagDiscount.objects.create(tag='LIMITED', percentage=Decimal('12.50'))

        response = self.client.get('/api/products/')

        self.assertEqual(response.status_code, 200)
        product = next(item for item in response.data if item['id'] == self.product.pk)
        self.assertEqual(product['discount'], '12.50')


class OrderAdminTests(TestCase):
    def setUp(self):
        admin_user = get_user_model().objects.create_superuser(
            username='store-admin',
            email='admin@example.com',
            password='StrongPassword!123',
        )
        self.client.force_login(admin_user)
        self.category = Category.objects.create(name='Accessories', slug='accessories')
        self.product = Product.objects.create(
            name='Canvas cap',
            description='Cotton canvas',
            price=Decimal('40.00'),
            tag='Bestseller',
            category=self.category,
            image='https://example.com/cap.jpg',
            stock=5,
        )
        TagDiscount.objects.create(tag='Bestseller', percentage=Decimal('10.00'))

    def test_admin_can_create_order_with_item_and_calculated_total(self):
        response = self.client.post(
            reverse('admin:store_order_add'),
            {
                'user': '',
                'customer_name': 'Admin-created customer',
                'customer_email': 'customer@example.com',
                'customer_phone': '1234567890',
                'shipping_address': '1 Example Street, City',
                'payment_method': 'cod',
                'status': 'pending',
                'items-TOTAL_FORMS': '1',
                'items-INITIAL_FORMS': '0',
                'items-MIN_NUM_FORMS': '0',
                'items-MAX_NUM_FORMS': '1000',
                'items-0-product': str(self.product.pk),
                'items-0-quantity': '2',
                '_save': 'Save',
            },
        )

        self.assertEqual(response.status_code, 302, response.context)
        order = Order.objects.get(customer_email='customer@example.com')
        item = OrderItem.objects.get(order=order)
        self.assertTrue(order.order_number.startswith('PL-'))
        self.assertEqual(item.unit_price, Decimal('36.00'))
        self.assertEqual(order.total, Decimal('72.00'))


class StoreSeedCommandTests(TestCase):
    def test_seed_adds_fifty_samples_per_tag_idempotently_and_creates_distinct_discounts(self):
        call_command('seed_store', stdout=StringIO())
        first_total = Product.objects.count()

        for tag in ('Bestseller', 'Essential', 'New', 'Limited'):
            self.assertEqual(Product.objects.filter(tag=tag, name__contains=' Sample ').count(), 50)

        self.assertEqual(
            dict(TagDiscount.objects.values_list('tag', 'percentage')),
            {
                'Bestseller': Decimal('10.00'),
                'Essential': Decimal('20.00'),
                'New': Decimal('70.00'),
                'Limited': Decimal('90.00'),
            },
        )

        call_command('seed_store', stdout=StringIO())
        self.assertEqual(Product.objects.count(), first_total)
