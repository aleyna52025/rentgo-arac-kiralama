from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.accounts.views import AdminUserViewSet
from apps.reservations.views import AdminReservationViewSet
from apps.reviews.views import AdminReviewViewSet

from . import views

router = DefaultRouter(trailing_slash=False)
router.register("admin/users", AdminUserViewSet, basename="admin-user")
router.register("admin/reservations", AdminReservationViewSet, basename="admin-reservation")
router.register("admin/reviews", AdminReviewViewSet, basename="admin-review")
router.register("admin/contact-messages", views.AdminContactMessageViewSet, basename="admin-contact-message")
router.register("manager/messages", views.ManagerMessageViewSet, basename="manager-message")
router.register("messages", views.MyMessageViewSet, basename="my-message")

urlpatterns = [
    path("contact", views.ContactView.as_view(), name="contact"),
    path("admin/dashboard", views.DashboardView.as_view(), name="admin-dashboard"),
    path("manager/dashboard", views.ManagerDashboardView.as_view(), name="manager-dashboard"),
] + router.urls
