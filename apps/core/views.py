from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import generics, mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdmin, IsBranchManager, IsCustomer, managed_branch_id

from . import selectors, services
from .models import ContactMessage
from .serializers import (ContactMessageSerializer, CustomerMessageSerializer, DashboardSerializer,
                          ManagerDashboardSerializer, MessageSerializer, ReplySerializer)


class ContactThrottle(AnonRateThrottle):
    scope = "contact"


@extend_schema(tags=["Contact"], summary="İletişim mesajı gönder",
               description="Herkese açık. Saatte 5 mesaj sınırı vardır (aşılırsa 429). Şube seçilmez; "
                           "mesaj genel kutuya (yönetici) düşer.")
class ContactView(generics.CreateAPIView):
    serializer_class = ContactMessageSerializer
    permission_classes = [AllowAny]
    throttle_classes = [ContactThrottle]


@extend_schema(tags=["Admin"], summary="Yönetim paneli özeti",
               responses=DashboardSerializer,
               description="Yetki: Admin. Araç sayıları, aktif rezervasyon, aylık gelir (başarılı ödemeler), "
                           "son 6 ay gelir serisi, en çok kiralanan 5 araç.")
class DashboardView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        return Response(selectors.dashboard_stats())


_ANSWERED_PARAM = OpenApiParameter("answered", OpenApiTypes.BOOL, description="true: yanıtlanmış, false: yanıt bekleyen")


class _MessageListMixin:
    serializer_class = MessageSerializer
    search_fields = ["name", "email", "subject", "message"]
    ordering_fields = ["created_at"]

    def base_queryset(self):
        return (ContactMessage.objects.select_related("branch", "replied_by", "reservation__vehicle")
                .order_by("-created_at", "-id"))

    def filter_answered(self, qs):
        answered = self.request.query_params.get("answered")
        if answered in ("true", "1"):
            return qs.exclude(reply="")
        if answered in ("false", "0"):
            return qs.filter(reply="")
        return qs

    def _reply(self, request):
        message = self.get_object()
        body = ReplySerializer(data=request.data)
        body.is_valid(raise_exception=True)
        services.reply_message(message.pk, request.user, body.validated_data["reply"])
        return Response(MessageSerializer(self.base_queryset().get(pk=message.pk)).data)


@extend_schema_view(
    list=extend_schema(summary="İletişim mesajları (tümü)", parameters=[_ANSWERED_PARAM],
                       description="Yetki: Admin. Tüm şubelerin ve genel iletişim formunun mesajları. "
                                   "Filtre: branch, answered. Arama: ?search=ad/e-posta/konu/mesaj."),
    retrieve=extend_schema(summary="İletişim mesajı detayı", description="Yetki: Admin."),
    destroy=extend_schema(summary="İletişim mesajını sil", description="Yetki: Admin."),
)
@extend_schema(tags=["Admin"])
class AdminContactMessageViewSet(_MessageListMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin,
                                 mixins.DestroyModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsAdmin]
    filterset_fields = ["branch"]

    def get_queryset(self):
        return self.filter_answered(self.base_queryset())

    @extend_schema(summary="Mesajı yanıtla", request=ReplySerializer, responses=MessageSerializer,
                   description="Yetki: Admin. Yanıt bir kez verilir; zaten yanıtlanmışsa 409.")
    @action(detail=True, methods=["post"])
    def reply(self, request, pk=None):
        return self._reply(request)


@extend_schema_view(
    list=extend_schema(summary="Şubeme gelen mesajlar", parameters=[_ANSWERED_PARAM],
                       description="Yetki: Şube yöneticisi (yalnızca kendi şubesi) veya Admin (tümü). "
                                   "Filtre: answered. Arama: ?search=ad/e-posta/konu/mesaj."),
    retrieve=extend_schema(summary="Mesaj detayı", description="Yetki: Şube yöneticisi (başka şubeninki 404)."),
)
@extend_schema(tags=["Branch manager"])
class ManagerMessageViewSet(_MessageListMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin,
                            viewsets.GenericViewSet):
    permission_classes = [IsBranchManager]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ContactMessage.objects.none()
        qs = self.base_queryset()
        branch_id = managed_branch_id(self.request.user)
        if branch_id is not None:
            qs = qs.filter(branch_id=branch_id)
        return self.filter_answered(qs)

    @extend_schema(summary="Mesajı yanıtla", request=ReplySerializer, responses=MessageSerializer,
                   description="Yetki: Şube yöneticisi. Yanıt müşterinin hesabında görünür. Zaten yanıtlanmışsa 409.")
    @action(detail=True, methods=["post"])
    def reply(self, request, pk=None):
        return self._reply(request)


@extend_schema(tags=["Branch manager"], summary="Şube özeti", responses=ManagerDashboardSerializer,
               description="Yetki: Şube yöneticisi (kendi şubesi) veya Admin (tüm şubeler). Duruma göre rezervasyon "
                           "sayıları, bugün teslim edilecek / iade alınacak araçlar, yanıt bekleyen mesajlar.")
class ManagerDashboardView(APIView):
    permission_classes = [IsBranchManager]

    def get(self, request):
        return Response(selectors.manager_dashboard_stats(managed_branch_id(request.user)))


@extend_schema_view(
    list=extend_schema(summary="Mesajlarım", description="Yetki: Müşteri. Kendi mesajları ve şubenin yanıtları. "
                                                         "Filtre: ?reservation=id."),
    create=extend_schema(summary="Şubeye mesaj gönder",
                         description="Yetki: Müşteri. `reservation` verilirse mesaj o rezervasyonun alış şubesine "
                                     "gider. Kullanıcı başına saatte 30 mesaj sınırı vardır."),
)
@extend_schema(tags=["Messages"])
class MyMessageViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    serializer_class = CustomerMessageSerializer
    permission_classes = [IsCustomer]
    filterset_fields = ["reservation"]
    ordering_fields = ["created_at"]

    def get_throttles(self):
        if self.action == "create":
            self.throttle_scope = "messages"
            return [ScopedRateThrottle()]
        return super().get_throttles()

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ContactMessage.objects.none()
        return (ContactMessage.objects.filter(user=self.request.user).select_related("branch")
                .order_by("-created_at", "-id"))

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message = services.create_customer_message(request.user, **serializer.validated_data)
        return Response(self.get_serializer(message).data, status=status.HTTP_201_CREATED)
