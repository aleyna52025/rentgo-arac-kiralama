from django.urls import path

from . import views

urlpatterns = [
    path("vehicles/<int:vehicle_id>/reviews", views.VehicleReviewListCreateView.as_view(), name="vehicle-reviews"),
    path("reviews/<int:pk>", views.ReviewDeleteView.as_view(), name="review-delete"),
]
