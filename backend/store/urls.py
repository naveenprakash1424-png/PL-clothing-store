from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    CategoryViewSet,
    OrderViewSet,
    ProductViewSet,
    place_order,
    submit_contact,
    subscribe_newsletter,
    update_order_status,
)


router = DefaultRouter()
router.register('categories', CategoryViewSet)
router.register('products', ProductViewSet)
router.register('orders', OrderViewSet)

urlpatterns = [
    path('newsletter/', subscribe_newsletter),
    path('contact/', submit_contact),
    path('orders/place/', place_order),
    path('orders/<str:order_number>/status/', update_order_status),
    path('', include(router.urls)),
]
