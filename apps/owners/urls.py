from django.urls import path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter(trailing_slash=False)
router.register("owner/applications", views.OwnerApplicationViewSet, basename="owner-application")
router.register("owner/rentals", views.OwnerRentalViewSet, basename="owner-rental")
router.register("manager/vehicle-applications", views.ManagerApplicationViewSet, basename="manager-application")

urlpatterns = [
    path("owner/summary", views.OwnerSummaryView.as_view(), name="owner-summary"),
    path("owner/commission", views.CommissionInfoView.as_view(), name="owner-commission"),
] + router.urls
