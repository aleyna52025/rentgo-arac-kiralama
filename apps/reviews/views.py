from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import generics, mixins, status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin, IsCustomer
from apps.vehicles.models import Vehicle

from . import services
from .models import Review
from .serializers import AdminReviewSerializer, ReviewSerializer


@extend_schema(tags=["Reviews"])
class VehicleReviewListCreateView(generics.ListCreateAPIView):
    serializer_class = ReviewSerializer
    filter_backends = []

    def get_permissions(self):
        return [AllowAny()] if self.request.method == "GET" else [IsCustomer()]

    def get_queryset(self):
        return Review.objects.filter(vehicle_id=self.kwargs["vehicle_id"]).select_related("user")

    @extend_schema(summary="Araç yorumları", description="Herkese açık. Yeniden eskiye sıralı, sayfalı.")
    def get(self, request, *args, **kwargs):
        get_object_or_404(Vehicle, pk=kwargs["vehicle_id"])
        return super().get(request, *args, **kwargs)

    @extend_schema(summary="Yorum yap", request=ReviewSerializer, responses={201: ReviewSerializer},
                   description="Yetki: Müşteri; o aracı kiralayıp tamamlamış olmalı (aksi halde 403). "
                               "Kiralama başına tek yorum (aksi halde 409).")
    def post(self, request, *args, **kwargs):
        vehicle = get_object_or_404(Vehicle, pk=kwargs["vehicle_id"])
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        review = services.create_review(request.user, vehicle, **serializer.validated_data)
        return Response(self.get_serializer(review).data, status=status.HTTP_201_CREATED)


@extend_schema(tags=["Reviews"], summary="Yorum sil", description="Yetki: Admin.")
class ReviewDeleteView(generics.DestroyAPIView):
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer
    permission_classes = [IsAdmin]


@extend_schema_view(
    list=extend_schema(summary="Tüm yorumlar (yönetim)", description="Yetki: Admin. Filtre: rating, vehicle. "
                                                                    "Arama: yorum metni, yazar e-postası, plaka."),
    retrieve=extend_schema(summary="Yorum detayı (yönetim)", description="Yetki: Admin."),
)
@extend_schema(tags=["Admin"])
class AdminReviewViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = Review.objects.select_related("user", "vehicle").order_by("-created_at", "-id")
    serializer_class = AdminReviewSerializer
    permission_classes = [IsAdmin]
    filterset_fields = ["rating", "vehicle"]
    search_fields = ["comment", "user__email", "vehicle__plate"]
    ordering_fields = ["created_at", "rating"]
