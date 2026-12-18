from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsBranchManager, IsVehicleOwner
from apps.reservations.models import Reservation

from . import selectors, services
from .models import VehicleApplication
from .serializers import (CommissionInfoSerializer, OwnerRentalSerializer, OwnerSummarySerializer,
                          ApplicationApproveSerializer, RejectApplicationSerializer, VehicleApplicationCreateSerializer,
                          VehicleApplicationSerializer)


class _ApplicationListMixin:
    include_owner = False

    def get_serializer_context(self):
        return {**super().get_serializer_context(), "include_owner": self.include_owner}

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(qs)
        items = page if page is not None else list(qs)
        ctx = {**self.get_serializer_context(), "vehicle_stats": selectors.vehicle_stats(items)}
        data = VehicleApplicationSerializer(items, many=True, context=ctx).data
        return self.get_paginated_response(data) if page is not None else Response(data)

    def _out(self, app, code=status.HTTP_200_OK):
        fresh = selectors.application_queryset().get(pk=app.pk)
        return Response(VehicleApplicationSerializer(fresh, context=self.get_serializer_context()).data, status=code)


@extend_schema_view(
    list=extend_schema(summary="Başvurularım", description="Yetki: Araç sahibi. Filtre: status."),
    retrieve=extend_schema(summary="Başvuru detayı", description="Yetki: Araç sahibi; başkasınınki 404."),
)
@extend_schema(tags=["Vehicle owner"])
class OwnerApplicationViewSet(_ApplicationListMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin,
                              mixins.CreateModelMixin, viewsets.GenericViewSet):
    serializer_class = VehicleApplicationSerializer
    permission_classes = [IsVehicleOwner]
    filterset_fields = ["status"]
    ordering_fields = ["created_at"]
    search_fields = []

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return VehicleApplication.objects.none()
        return selectors.applications_for_owner(self.request.user)

    @extend_schema(summary="Aracımı kiraya vermek için başvur",
                   request={"multipart/form-data": VehicleApplicationCreateSerializer},
                   responses={201: VehicleApplicationSerializer},
                   description="Yetki: Araç sahibi. multipart/form-data; fotoğraf zorunlu. Başvuru seçilen şubenin "
                               "yöneticisine düşer. Komisyon oranı başvuru anında sabitlenir. Plaka filoda veya açık "
                               "bir başvuruda varsa 400.")
    def create(self, request, *args, **kwargs):
        body = VehicleApplicationCreateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        app = services.submit_application(request.user, body.validated_data)
        return self._out(app, status.HTTP_201_CREATED)

    @extend_schema(summary="Başvuruyu geri çek", request=None, responses=VehicleApplicationSerializer,
                   description="Yalnızca 'İncelemede' iken; aksi halde 409.")
    @action(detail=True, methods=["post"])
    def withdraw(self, request, pk=None):
        return self._out(services.withdraw(self.get_object().pk))


@extend_schema(tags=["Vehicle owner"])
class OwnerRentalViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = OwnerRentalSerializer
    permission_classes = [IsVehicleOwner]
    filterset_fields = ["status"]
    ordering_fields = []
    search_fields = []

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Reservation.objects.none()
        return selectors.rentals_for_owner(self.request.user)

    @extend_schema(summary="Araçlarımın kiralamaları",
                   description="Yetki: Araç sahibi. Onaylı, kirada ve tamamlanan kiralamalar; her satırda kiralama "
                               "bedeli, RentGo komisyonu, size kalan tutar ve teslim/iade fotoğrafları. Müşteri "
                               "bilgisi gösterilmez. Filtre: status.")
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)


@extend_schema(tags=["Vehicle owner"], summary="Kazanç özeti", responses=OwnerSummarySerializer,
               description="Yetki: Araç sahibi. Başvuru sayıları, filodaki araçlar ve kazanç: brüt kiralama bedeli, "
                           "RentGo komisyonu, net kazanç (tamamlanan kiralamalar) ve beklenen kazanç (onaylı/kirada).")
class OwnerSummaryView(APIView):
    permission_classes = [IsVehicleOwner]

    def get(self, request):
        data = {**selectors.owner_summary(request.user), **CommissionInfoSerializer.current()}
        return Response(OwnerSummarySerializer(data).data)


@extend_schema(tags=["Vehicle owner"], summary="Güncel komisyon oranı (herkese açık)",
               responses=CommissionInfoSerializer,
               description="RentGo'nun araç sahiplerinin kiralama bedelinden aldığı komisyon oranı (%).")
class CommissionInfoView(APIView):
    permission_classes = []
    authentication_classes = []

    def get(self, request):
        return Response(CommissionInfoSerializer(CommissionInfoSerializer.current()).data)


@extend_schema_view(
    list=extend_schema(summary="Şubeme gelen araç başvuruları",
                       description="Yetki: Şube yöneticisi (yalnızca kendi şubesi) veya Admin (tümü). "
                                   "Araç sahibinin iletişim bilgileri dahildir. Filtre: status."),
    retrieve=extend_schema(summary="Araç başvurusu detayı (şube)", description="Başka şubenin başvurusu 404."),
)
@extend_schema(tags=["Branch manager"])
class ManagerApplicationViewSet(_ApplicationListMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin,
                                viewsets.GenericViewSet):
    serializer_class = VehicleApplicationSerializer
    permission_classes = [IsBranchManager]
    filterset_fields = ["status"]
    ordering_fields = ["created_at"]
    search_fields = ["brand", "model", "plate", "owner__first_name", "owner__last_name"]
    include_owner = True

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return VehicleApplication.objects.none()
        return selectors.applications_for_reviewer(self.request.user)

    @extend_schema(summary="Başvuruyu onayla", request=ApplicationApproveSerializer, responses=VehicleApplicationSerializer,
                   description="İncelemede -> Onaylandı. Araç, başvurudaki bilgiler ve fiyatla bu şubede filoya eklenir "
                               "ve hemen kiralanabilir olur; başvuru fotoğrafı aracın görseli olur.")
    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        body = ApplicationApproveSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        return self._out(services.approve(self.get_object().pk, request.user, body.validated_data["note"]))

    @extend_schema(summary="Başvuruyu reddet", request=RejectApplicationSerializer,
                   responses=VehicleApplicationSerializer,
                   description="İncelemede -> Reddedildi. Gerekçe zorunludur ve araç sahibine gösterilir.")
    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        body = RejectApplicationSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        return self._out(services.reject(self.get_object().pk, request.user, body.validated_data["reason"]))
