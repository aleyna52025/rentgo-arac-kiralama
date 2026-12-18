from django.urls import path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter(trailing_slash=False)
router.register("extra-services", views.ExtraServiceViewSet, basename="extra-service")
router.register("reservations", views.ReservationViewSet, basename="reservation")
router.register("coupons", views.CouponViewSet, basename="coupon")
router.register("manager/reservations", views.ManagerReservationViewSet, basename="manager-reservation")

urlpatterns = [
    path("coupons/validate", views.CouponValidateView.as_view(), name="coupon-validate"),
] + router.urls
