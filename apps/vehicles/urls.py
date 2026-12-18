from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter(trailing_slash=False)
router.register("vehicles", views.VehicleViewSet, basename="vehicle")
router.register("categories", views.CategoryViewSet, basename="category")
router.register("branches", views.BranchViewSet, basename="branch")

urlpatterns = router.urls
