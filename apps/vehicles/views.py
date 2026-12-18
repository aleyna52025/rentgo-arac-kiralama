from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin
from apps.core.i18n import translate

from . import selectors, services
from .filters import AvailableVehicleFilter, VehicleFilter
from .models import Branch, Category
from .serializers import (AvailabilityQuerySerializer, BranchSerializer, CategorySerializer,
                          VehicleSerializer)

READ_ACTIONS = ("list", "retrieve", "available")


class PublicReadAdminWriteViewSet(viewsets.ModelViewSet):
    def get_permissions(self):
        return [AllowAny()] if self.action in READ_ACTIONS else [IsAdmin()]

    def perform_destroy(self, instance):
        self.delete_service(instance)

    def delete_service(self, instance):
        raise NotImplementedError


DOC_READ = "Herkese açık."
DOC_WRITE = "Yetki: Admin."


@extend_schema_view(
    list=extend_schema(summary="Araç listesi", description=DOC_READ + " Filtre: brand, category, branch, body_type, "
                       "transmission, fuel, status, year, min_price, max_price. Sıralama: ?ordering=daily_price. "
                       "Arama: ?search=fiat."),
    retrieve=extend_schema(summary="Araç detayı", description=DOC_READ),
    create=extend_schema(summary="Araç oluştur", description=DOC_WRITE + " Görsel için multipart/form-data kullanın "
                         "(jpg/png/webp, en fazla 5 MB)."),
    update=extend_schema(summary="Araç güncelle (tam)", description=DOC_WRITE),
    partial_update=extend_schema(summary="Araç güncelle (kısmi)", description=DOC_WRITE),
    destroy=extend_schema(summary="Araç sil", description=DOC_WRITE + " Aktif rezervasyonu varsa 409 döner."),
)
@extend_schema(tags=["Vehicles"])
class VehicleViewSet(PublicReadAdminWriteViewSet):
    serializer_class = VehicleSerializer
    filterset_class = VehicleFilter
    ordering_fields = ["daily_price", "year", "brand", "seats", "mileage", "created_at"]
    search_fields = ["brand", "model", "plate"]

    def get_queryset(self):
        return selectors.vehicle_list()

    def delete_service(self, instance):
        services.delete_vehicle(instance)

    @extend_schema(
        summary="Müsait araç ara",
        description=(
            DOC_READ + " Seçilen tarih aralığında bakımda olmayan ve onaylı/teslim edilmiş rezervasyonla "
            "çakışmayan araçları döner. Sınır günleri çakışma sayılmaz (bir araç 10'unda dönüyorsa 10'unda "
            "tekrar kiralanabilir). Sonuç yoksa `results` boş ve `message` dolu gelir."),
        parameters=[
            AvailabilityQuerySerializer,
            OpenApiParameter("pickup_branch", int, description="Alış şubesi id"),
            OpenApiParameter("category", int), OpenApiParameter("body_type", str),
            OpenApiParameter("transmission", str), OpenApiParameter("fuel", str),
            OpenApiParameter("min_seats", int, description="En az koltuk sayısı"),
            OpenApiParameter("min_price", float, description="Günlük fiyat alt sınırı"),
            OpenApiParameter("max_price", float, description="Günlük fiyat üst sınırı"),
            OpenApiParameter("ordering", str, description="daily_price, -daily_price, year, brand, created_at"),
        ],
    )
    @action(detail=False, methods=["get"], url_path="available", filterset_class=AvailableVehicleFilter)
    def available(self, request):
        query = AvailabilityQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        start, end = query.validated_data["start"], query.validated_data["end"]

        qs = self.filter_queryset(selectors.available_vehicles(start, end))
        page = self.paginate_queryset(qs)
        response = self.get_paginated_response(self.get_serializer(page, many=True).data)
        response.data["message"] = (
            None if response.data["count"]
            else translate("Seçtiğiniz tarih aralığı ve kriterlere uygun müsait araç bulunamadı. "
                           "Tarihleri veya filtreleri değiştirmeyi deneyin."))
        return response


@extend_schema_view(
    list=extend_schema(summary="Kategori listesi", description=DOC_READ),
    retrieve=extend_schema(summary="Kategori detayı", description=DOC_READ),
    create=extend_schema(summary="Kategori oluştur", description=DOC_WRITE),
    update=extend_schema(summary="Kategori güncelle (tam)", description=DOC_WRITE),
    partial_update=extend_schema(summary="Kategori güncelle (kısmi)", description=DOC_WRITE),
    destroy=extend_schema(summary="Kategori sil", description=DOC_WRITE + " Araç bağlıysa 409."),
)
@extend_schema(tags=["Categories"])
class CategoryViewSet(PublicReadAdminWriteViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    pagination_class = None

    def delete_service(self, instance):
        services.delete_category(instance)


@extend_schema_view(
    list=extend_schema(summary="Şube listesi", description=DOC_READ + " Filtre: ?city="),
    retrieve=extend_schema(summary="Şube detayı", description=DOC_READ),
    create=extend_schema(summary="Şube oluştur", description=DOC_WRITE),
    update=extend_schema(summary="Şube güncelle (tam)", description=DOC_WRITE),
    partial_update=extend_schema(summary="Şube güncelle (kısmi)", description=DOC_WRITE),
    destroy=extend_schema(summary="Şube sil", description=DOC_WRITE + " Aktif rezervasyon/araç bağlıysa 409."),
)
@extend_schema(tags=["Branches"])
class BranchViewSet(PublicReadAdminWriteViewSet):
    queryset = Branch.objects.all()
    serializer_class = BranchSerializer
    filterset_fields = ["city"]
    pagination_class = None

    def delete_service(self, instance):
        services.delete_branch(instance)
