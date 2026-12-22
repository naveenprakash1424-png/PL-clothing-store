from django.contrib import admin
from decimal import Decimal, ROUND_HALF_UP

from .models import Category, ContactMessage, NewsletterSubscriber, Order, OrderItem, Product, TagDiscount


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['name', 'category', 'price', 'stock', 'active']
    list_filter = ['category', 'active']
    search_fields = ['name', 'description']


@admin.register(NewsletterSubscriber)
class NewsletterSubscriberAdmin(admin.ModelAdmin):
    list_display = ['email', 'created_at']


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'subject', 'created_at']
    search_fields = ['name', 'email', 'subject', 'message']


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    fields = ['product', 'quantity']
    extra = 1


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['order_number', 'customer_name', 'status', 'total', 'created_at']
    list_filter = ['status']
    search_fields = ['order_number', 'customer_name', 'customer_email']
    inlines = [OrderItemInline]
    readonly_fields = ['order_number', 'total', 'created_at']
    fields = [
        'order_number',
        'user',
        'customer_name',
        'customer_email',
        'customer_phone',
        'shipping_address',
        'payment_method',
        'status',
        'total',
        'created_at',
    ]

    def save_model(self, request, obj, form, change):
        if not obj.order_number:
            from django.utils import timezone
            obj.order_number = f"PL-{timezone.now().strftime('%Y%m%d%H%M%S')}-{timezone.now().microsecond:06d}"
        super().save_model(request, obj, form, change)

    def save_related(self, request, form, formsets, change):
        super().save_related(request, form, formsets, change)
        order = form.instance
        order.total = sum((item.subtotal for item in order.items.all()), start=0)
        order.save(update_fields=['total'])

    def save_formset(self, request, form, formset, change):
        instances = formset.save(commit=False)
        for deleted in formset.deleted_objects:
            deleted.delete()
        for instance in instances:
            instance.product_name = instance.product.name
            tag_discount = TagDiscount.objects.filter(tag__iexact=instance.product.tag).first()
            percentage = tag_discount.percentage if tag_discount else Decimal('0.00')
            instance.unit_price = (
                instance.product.price * (Decimal('100.00') - percentage) / Decimal('100.00')
            ).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
            instance.save()
        formset.save_m2m()

# Register your models here.


@admin.register(TagDiscount)
class TagDiscountAdmin(admin.ModelAdmin):
    list_display = ['tag', 'percentage']
    search_fields = ['tag']
