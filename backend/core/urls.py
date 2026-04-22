from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    BillingCheckoutAPIView,
    CategoryViewSet,
    CustomerDemandViewSet,
    CustomerViewSet,
    NotificationViewSet,
    ProductViewSet,
    ProductTypeViewSet,
    PrescriptionViewSet,
    ReservationViewSet,
    StockTransferViewSet,
    StoreInventoryViewSet,
    StoreViewSet,
    LoginAPIView,
    MeAPIView,
    UserViewSet,
)

router = DefaultRouter()
router.register("stores", StoreViewSet)
router.register("categories", CategoryViewSet)
router.register("product-types", ProductTypeViewSet)
router.register("products", ProductViewSet)
router.register("inventories", StoreInventoryViewSet)
router.register("transfers", StockTransferViewSet)
router.register("reservations", ReservationViewSet)
router.register("customers", CustomerViewSet)
router.register("prescriptions", PrescriptionViewSet)
router.register("demands", CustomerDemandViewSet)
router.register("notifications", NotificationViewSet)
router.register("users", UserViewSet, basename="users")

urlpatterns = [
    path("auth/login/", LoginAPIView.as_view(), name="auth-login"),
    path("auth/me/", MeAPIView.as_view(), name="auth-me"),
    path("billing/checkout/", BillingCheckoutAPIView.as_view(), name="billing-checkout"),
    *router.urls,
]
