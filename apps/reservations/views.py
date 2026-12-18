from drf_spectacular.utils import OpenApiExample, extend_schema, extend_schema_view
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdmin, IsBranchManager, IsCustomer, IsOwnerOrStaff, IsStaff
from apps.core.exceptions import ConflictError
from apps.core.i18n import translate

from . import selectors, services
from .filters import ReservationFilter
from .models import Coupon, ExtraService, Reservation
from .serializers import (CouponSerializer, CouponValidateSerializer, DeliverSerializer, ExtraServiceSerializer,
                          PaymentInputSerializer, PaymentSerializer, QuoteInputSerializer,
                          QuoteOutputSerializer, RejectSerializer, ReservationSerializer,
                          ReservationUpdateSerializer, ReturnSerializer)


@extend_schema_view(
    list=extend_schema(summary="Ek hizmet listesi", description="Herkese açık. Admin dışındakiler yalnızca aktifleri görür."),
    retrieve=extend_schema(summary="Ek hizmet detayı", description="Herkese açık."),
    create=extend_schema(summary="Ek hizmet oluştur", description="Yetki: Admin."),
    update=extend_schema(summary="Ek hizmet güncelle (tam)", description="Yetki: Admin."),
    partial_update=extend_schema(summary="Ek hizmet güncelle (kısmi)", description="Yetki: Admin."),
    destroy=extend_schema(summary="Ek hizmet sil", description="Yetki: Admin. Rezervasyonda kullanıldıysa 409."),
)
@extend_schema(tags=["Extra services"])
class ExtraServiceViewSet(viewsets.ModelViewSet):
    serializer_class = ExtraServiceSerializer
    pagination_class = None

    def get_permissions(self):
        return [AllowAny()] if self.action in ("list", "retrieve") else [IsAdmin()]

    def get_queryset(self):
        qs = ExtraService.objects.all()
        user = self.request.user
        if not (user.is_authenticated and user.role == "admin"):
            qs = qs.filter(is_active=True)
        return qs


def _quote_response(quote):
    return {
        "days": quote.days, "base_price": quote.base_price, "pricing_breakdown": quote.breakdown,
        "extras_price": quote.extras_price,
        "extras": [{"extra_service": l["extra_service"].pk, "name": l["extra_service"].name,
                    "quantity": l["quantity"], "unit_price": l["unit_price"], "line_total": l["line_total"]}
                   for l in quote.extra_lines],
        "subtotal": quote.subtotal, "coupon_code": quote.coupon.code if quote.coupon else None,
        "discount_amount": quote.discount_amount, "total_price": quote.total_price,
    }


@extend_schema(tags=["Reservations"])
class ReservationViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin,
                         mixins.UpdateModelMixin, viewsets.GenericViewSet):
    serializer_class = ReservationSerializer
    filterset_class = ReservationFilter
    ordering_fields = ["created_at", "start_date", "total_price"]
    search_fields = []
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Reservation.objects.none()
        return selectors.reservation_queryset(self.request.user)

    def get_permissions(self):
        if self.action == "create":
            return [IsCustomer()]
        if self.action in ("approve", "reject", "deliver", "return_vehicle"):
            return [IsStaff()]
        if self.action in ("retrieve", "partial_update", "cancel", "pay"):
            return [IsAuthenticated(), IsOwnerOrStaff()]
        return [IsAuthenticated()]

    def _fresh(self, pk):
        return Response(ReservationSerializer(selectors.reservation_queryset().get(pk=pk),
                                              context=self.get_serializer_context()).data)

    @extend_schema(summary="Rezervasyonlarım / tüm rezervasyonlar",
                   description="Müşteri: yalnızca kendi kayıtları. Staff/Admin: hepsi. "
                               "Filtre: status, vehicle, user, start_from, start_to, end_from, end_to.")
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    @extend_schema(summary="Rezervasyon detayı", description="Yetki: sahibi veya Staff/Admin (başkasınınki 404).")
    def retrieve(self, request, *args, **kwargs):
        return super().retrieve(request, *args, **kwargs)

    @extend_schema(summary="Rezervasyon oluştur", request=QuoteInputSerializer, responses={201: ReservationSerializer},
                   description="Yetki: Müşteri. Fiyat sunucuda hesaplanır; istemci tutar gönderemez. "
                               "Başlangıç geçmişte olamaz; yaş/ehliyet kategori kuralını sağlamalı. "
                               "Araç doluysa 409. Durum: Beklemede.",
                   examples=[OpenApiExample("İstek", request_only=True, value={
                       "vehicle": 1, "pickup_branch": 1, "return_branch": 2,
                       "start_date": "2026-11-10", "end_date": "2026-11-19",
                       "extras": [{"extra_service": 1, "quantity": 1}], "coupon_code": "HOSGELDIN10"})])
    def create(self, request, *args, **kwargs):
        serializer = QuoteInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        reservation = services.create_reservation(request.user, serializer.validated_data)
        return Response(self._fresh(reservation.pk).data, status=status.HTTP_201_CREATED)

    @extend_schema(summary="Rezervasyonu güncelle (kısmi)", request=ReservationUpdateSerializer,
                   responses=ReservationSerializer,
                   description="Yetki: sahibi veya Staff/Admin. Yalnızca 'Beklemede' iken; aksi halde 409. "
                               "Fiyat yeniden hesaplanır.")
    def partial_update(self, request, *args, **kwargs):
        reservation = self.get_object()
        serializer = ReservationUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.update_reservation(reservation.pk, serializer.validated_data)
        return self._fresh(reservation.pk)

    @extend_schema(summary="Fiyat önizleme", request=QuoteInputSerializer, responses=QuoteOutputSerializer,
                   description="Yetki: giriş yapmış kullanıcı. Kayıt oluşturmaz; araç, tarih, ek hizmet ve kupona "
                               "göre kademeli fiyatı hesaplar (en ucuz günlük/haftalık/aylık kombinasyon).",
                   examples=[OpenApiExample("İstek", request_only=True, value={
                       "vehicle": 1, "pickup_branch": 1, "return_branch": 2,
                       "start_date": "2026-11-10", "end_date": "2026-11-19",
                       "extras": [{"extra_service": 1, "quantity": 1}], "coupon_code": "HOSGELDIN10"})])
    @action(detail=False, methods=["post"], url_path="quote")
    def quote(self, request):
        serializer = QuoteInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        quote = services.preview_quote(request.user, serializer.validated_data)
        return Response(QuoteOutputSerializer(_quote_response(quote)).data)

    @extend_schema(summary="İptal et", request=None, responses=ReservationSerializer,
                   description="Yetki: sahibi veya Staff/Admin. Yalnızca Beklemede/Onaylandı iken; aksi halde 409.")
    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        reservation = self.get_object()
        services.cancel(reservation.pk)
        return self._fresh(reservation.pk)

    @extend_schema(summary="Onayla", request=None, responses=ReservationSerializer,
                   description="Yetki: Staff/Admin. Beklemede -> Onaylandı. Çakışma varsa 409.")
    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        services.approve(self.get_object().pk)
        return self._fresh(pk)

    @extend_schema(summary="Reddet", request=RejectSerializer, responses=ReservationSerializer,
                   description="Yetki: Staff/Admin. Beklemede -> İptal.")
    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        body = RejectSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        services.reject(self.get_object().pk, body.validated_data["reason"])
        return self._fresh(pk)

    @extend_schema(summary="Teslim et", request={"multipart/form-data": DeliverSerializer}, responses=ReservationSerializer,
                   description="Yetki: Staff/Admin. Onaylandı -> Teslim Edildi; araç 'Kirada' olur. "
                               "Aracın en az bir fotoğrafı (photos, multipart) zorunludur.")
    @action(detail=True, methods=["post"])
    def deliver(self, request, pk=None):
        body = DeliverSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        services.deliver(self.get_object().pk, photos=body.validated_data["photos"], by=request.user)
        return self._fresh(pk)

    @extend_schema(summary="İade al", request={"multipart/form-data": ReturnSerializer}, responses=ReservationSerializer,
                   description="Yetki: Staff/Admin. Teslim Edildi -> Tamamlandı; kilometre ve hasar notu kaydedilir, "
                               "araç 'Müsait' olur ve iade şubesine geçer. "
                               "Aracın en az bir fotoğrafı (photos, multipart) zorunludur.")
    @action(detail=True, methods=["post"], url_path="return")
    def return_vehicle(self, request, pk=None):
        body = ReturnSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        services.complete_return(self.get_object().pk, **body.validated_data, by=request.user)
        return self._fresh(pk)

    @extend_schema(summary="Ödeme yap", request=PaymentInputSerializer, responses={200: PaymentSerializer},
                   description="Yetki: yalnızca rezervasyon sahibi. Tutar sunucudaki toplam ücrettir. Kart numarası ve "
                               "CVV saklanmaz; yalnızca son 4 hane tutulur. Kart reddedilirse 400 (code=payment_failed).",
                   examples=[OpenApiExample("Kartla", request_only=True, value={
                       "method": "card", "card_number": "4242 4242 4242 4242", "card_expiry": "12/30",
                       "card_cvv": "123"}), OpenApiExample("Şubede nakit", request_only=True,
                                                             value={"method": "cash"})])
    @action(detail=True, methods=["post"])
    def pay(self, request, pk=None):
        body = PaymentInputSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        payment = services.pay(request.user, self.get_object().pk, body.validated_data)
        if payment.status == "failed":
            return Response({"detail": translate("Ödeme reddedildi. Kart bilgilerinizi kontrol edin."),
                             "code": "payment_failed", "errors": {}, "payment": PaymentSerializer(payment).data},
                            status=status.HTTP_400_BAD_REQUEST)
        return Response(PaymentSerializer(payment).data)


@extend_schema_view(
    list=extend_schema(summary="Şubemin rezervasyonları",
                       description="Yetki: Şube yöneticisi (yalnızca kendi şubesinden alınan VEYA şubesine iade "
                                   "edilecek rezervasyonlar) veya Admin (tümü). Filtre: status, vehicle, user, "
                                   "start_from, start_to, end_from, end_to. Sıralama: created_at, start_date."),
    retrieve=extend_schema(summary="Rezervasyon detayı (şube)", description="Yetki: Şube yöneticisi; başka şubeninki 404."),
)
@extend_schema(tags=["Branch manager"])
class ManagerReservationViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = ReservationSerializer
    permission_classes = [IsBranchManager]
    filterset_class = ReservationFilter
    ordering_fields = ["created_at", "start_date", "total_price"]
    ordering = ["-created_at"]
    search_fields = []

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Reservation.objects.none()
        return selectors.reservation_queryset(self.request.user).order_by("-created_at", "-id")

    def _fresh(self, pk):
        return Response(ReservationSerializer(selectors.reservation_queryset().get(pk=pk),
                                              context=self.get_serializer_context()).data)

    @extend_schema(summary="Onayla (şube)", request=None, responses=ReservationSerializer,
                   description="Beklemede -> Onaylandı. Tarihler çakışıyorsa 409.")
    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        services.approve(self.get_object().pk)
        return self._fresh(pk)

    @extend_schema(summary="Reddet (şube)", request=RejectSerializer, responses=ReservationSerializer,
                   description="Beklemede -> İptal; gerekçe müşteriye gösterilir.")
    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        body = RejectSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        services.reject(self.get_object().pk, body.validated_data["reason"])
        return self._fresh(pk)

    @extend_schema(summary="Teslim et (şube)", request={"multipart/form-data": DeliverSerializer}, responses=ReservationSerializer,
                   description="Onaylandı -> Teslim Edildi; araç 'Kirada' olur. "
                               "Aracın en az bir fotoğrafı (photos, multipart) zorunludur.")
    @action(detail=True, methods=["post"])
    def deliver(self, request, pk=None):
        body = DeliverSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        services.deliver(self.get_object().pk, photos=body.validated_data["photos"], by=request.user)
        return self._fresh(pk)

    @extend_schema(summary="İade al (şube)", request={"multipart/form-data": ReturnSerializer}, responses=ReservationSerializer,
                   description="Teslim Edildi -> Tamamlandı; kilometre, hasar notu ve fotoğraflar kaydedilir.")
    @action(detail=True, methods=["post"], url_path="return")
    def return_vehicle(self, request, pk=None):
        body = ReturnSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        services.complete_return(self.get_object().pk, **body.validated_data, by=request.user)
        return self._fresh(pk)


@extend_schema(tags=["Coupons"])
class CouponValidateView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(summary="Kupon doğrula", request=CouponValidateSerializer, responses=CouponSerializer,
                   description="Yetki: giriş yapmış kullanıcı. Aktif, süresi dolmamış ve limiti dolmamış ise kupon "
                               "bilgisini döner; aksi halde 400.")
    def post(self, request):
        body = CouponValidateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            coupon = services.get_valid_coupon(body.validated_data["code"])
        except ValidationError as exc:
            raise ValidationError({"code": exc.detail["coupon_code"]})
        data = CouponSerializer(coupon).data
        for k in ("usage_limit", "used_count", "is_active"):
            data.pop(k)
        return Response(data)


@extend_schema_view(
    list=extend_schema(summary="Kupon listesi", description="Yetki: Admin."),
    retrieve=extend_schema(summary="Kupon detayı", description="Yetki: Admin."),
    create=extend_schema(summary="Kupon oluştur", description="Yetki: Admin. Yüzde indirim en fazla 100."),
    update=extend_schema(summary="Kupon güncelle (tam)", description="Yetki: Admin."),
    partial_update=extend_schema(summary="Kupon güncelle (kısmi)", description="Yetki: Admin."),
    destroy=extend_schema(summary="Kupon sil", description="Yetki: Admin. Rezervasyonda kullanıldıysa 409."),
)
@extend_schema(tags=["Coupons"])
class CouponViewSet(viewsets.ModelViewSet):
    queryset = Coupon.objects.all().order_by("-valid_to")
    serializer_class = CouponSerializer
    permission_classes = [IsAdmin]

    def perform_destroy(self, instance):
        if instance.reservations.exists():
            raise ConflictError("Rezervasyonlarda kullanılmış kupon silinemez; pasife alın.")
        instance.delete()


@extend_schema(tags=["Admin"])
@extend_schema_view(
    list=extend_schema(summary="Tüm rezervasyonlar (yönetim)",
                       description="Yetki: Staff/Admin. Filtre: status, user, vehicle, start_from/start_to, "
                                   "end_from/end_to. Sıralama: ?ordering=-created_at"),
    retrieve=extend_schema(summary="Rezervasyon detayı (yönetim)", description="Yetki: Staff/Admin."),
)
class AdminReservationViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = ReservationSerializer
    permission_classes = [IsStaff]
    filterset_class = ReservationFilter
    ordering_fields = ["created_at", "start_date", "total_price"]

    def get_queryset(self):
        return selectors.reservation_queryset()
