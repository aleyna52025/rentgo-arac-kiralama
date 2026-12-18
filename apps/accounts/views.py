from drf_spectacular.utils import OpenApiExample, extend_schema, extend_schema_view, inline_serializer
from rest_framework import generics, mixins, serializers, status, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.core.exceptions import ConflictError
from apps.core.i18n import translate

from . import services
from .models import User
from .permissions import IsAdmin
from .serializers import (AdminUserUpdateSerializer, ChangePasswordSerializer, LoginSerializer, LogoutSerializer, MeUpdateSerializer,
                          AuthTokensSerializer, DetailMessageSerializer, LoginChallengeSerializer,
                          LoginCodeRequiredSerializer, LoginCodeSerializer, OwnerRegisterSerializer,
                          PasswordResetConfirmSerializer, PasswordResetRequestSerializer,
                          RegisteredUserSerializer, RegisterSerializer, ResendVerificationSerializer, UserSerializer,
                          VerifyEmailSerializer)


class LoginThrottle(AnonRateThrottle):
    scope = "login"


class RefreshThrottle(AnonRateThrottle):
    scope = "refresh"


class RegisterThrottle(AnonRateThrottle):
    scope = "register"


class VerifyEmailThrottle(AnonRateThrottle):
    scope = "email_verify"


class ResendThrottle(AnonRateThrottle):
    scope = "email_resend"


@extend_schema(tags=["Auth"], summary="Kayıt (herkese açık)", responses={201: RegisteredUserSerializer},
               description="Yeni müşteri hesabı oluşturur. Rol her zaman `customer`dır. Yaş en az 18 olmalıdır. "
                           "E-postaya 6 haneli doğrulama kodu gönderilir (`email_sent`); kod `/auth/verify-email` ile "
                           "doğrulanana kadar giriş yapılamaz.",
               examples=[OpenApiExample("İstek", request_only=True, value={
                   "email": "ayse@example.com", "password": "Gizli-Parola-9!", "password2": "Gizli-Parola-9!",
                   "first_name": "Ayşe", "last_name": "Yılmaz", "phone": "05551112233",
                   "birth_date": "1998-04-10", "license_date": "2018-05-01"})])
class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]
    throttle_classes = [RegisterThrottle]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        sent = services.send_verification_code(user, respect_cooldown=False)
        return Response({**UserSerializer(user).data, "email_sent": sent}, status=status.HTTP_201_CREATED)


@extend_schema(tags=["Auth"], summary="Araç sahibi kaydı (herkese açık)", responses={201: RegisteredUserSerializer},
               description="Aracını RentGo'ya kiraya vermek isteyen kişi için hesap açar (rol: Araç Sahibi). "
                           "Doğum/ehliyet tarihi istenmez; telefon zorunludur. Saatte 10 kayıt sınırı vardır.",
               examples=[OpenApiExample("İstek", request_only=True, value={
                   "email": "sahip@example.com", "password": "Guclu.Parola1", "password2": "Guclu.Parola1",
                   "first_name": "Deniz", "last_name": "Aksoy", "phone": "0532 123 45 67"})])
class OwnerRegisterView(RegisterView):
    serializer_class = OwnerRegisterSerializer


@extend_schema(tags=["Auth"], summary="E-posta doğrula (herkese açık)", request=VerifyEmailSerializer,
               responses=AuthTokensSerializer,
               description="Kayıtta e-postaya gönderilen 6 haneli kodu doğrular; başarılıysa giriş yapılmış sayılır ve "
                           "`access`, `refresh`, `user` döner. Kod 15 dakika geçerlidir; 5 hatalı denemeden sonra yeni kod "
                           "istenmelidir. Hata kodları: invalid_code, code_expired, too_many_attempts, already_verified.",
               examples=[OpenApiExample("İstek", request_only=True, value={"email": "ayse@example.com", "code": "482913"})])
class VerifyEmailView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [VerifyEmailThrottle]

    def post(self, request):
        body = VerifyEmailSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        user = services.verify_email(body.validated_data["email"], body.validated_data["code"])
        return Response({**services.tokens_for(user), "user": UserSerializer(user).data})


@extend_schema(tags=["Auth"], summary="Doğrulama kodunu yeniden gönder (herkese açık)",
               request=ResendVerificationSerializer, responses=DetailMessageSerializer,
               description="Doğrulanmamış hesaba yeni kod gönderir; önceki kod geçersiz olur. Hesap varlığı sızdırılmaz: "
                           "her durumda aynı yanıt döner. Aynı hesap için dakikada bir kod istenebilir (429).")
class ResendVerificationView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ResendThrottle]

    def post(self, request):
        body = ResendVerificationSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        sent = services.resend_verification_code(body.validated_data["email"])
        if not sent:
            return Response({"detail": translate("E-posta şu anda gönderilemedi. Lütfen biraz sonra tekrar deneyin."),
                             "code": "email_send_failed", "errors": {}}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        return Response({"detail": translate("Hesabınız doğrulanmamışsa e-postanıza yeni bir kod gönderildi.")})


@extend_schema(tags=["Auth"], summary="Giriş (herkese açık)",
               responses={200: AuthTokensSerializer, 202: LoginCodeRequiredSerializer},
               description="E-posta + parola. Dakikada 5 deneme sınırı vardır.\n\n"
                           "**İki adımlı giriş:** parola doğruysa e-postaya 6 haneli giriş kodu gönderilir ve "
                           "`202 {code_required, challenge, email, email_sent}` döner. Kod `challenge` ile birlikte "
                           "`/auth/login/verify`'a gönderilince `access` ve `refresh` JWT alınır. E-posta alamayan ayrılmış "
                           "alan adlarındaki (example.com) hesaplar için ikinci adım uygulanmaz ve doğrudan `200` token döner.\n\n"
                           "Parola doğru ama e-posta doğrulanmamışsa 403 `email_not_verified` döner.",
               examples=[OpenApiExample("İstek", value={"email": "customer@example.com",
                                                        "password": "Parolaniz-1!"}, request_only=True)])
class LoginView(TokenObtainPairView):
    serializer_class = LoginSerializer
    permission_classes = [AllowAny]
    throttle_classes = [LoginThrottle]

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.data.get("code_required"):
            response.status_code = status.HTTP_202_ACCEPTED
        return response


@extend_schema(tags=["Auth"], summary="Giriş kodunu doğrula (herkese açık)", request=LoginCodeSerializer,
               responses=AuthTokensSerializer,
               description="Girişte alınan `challenge` ve e-postaya gelen 6 haneli kodla oturum açar. Kod 15 dakika "
                           "geçerlidir, 5 hatalı denemeden sonra yeni kod istenmelidir. Hata kodları: invalid_code, "
                           "code_expired, too_many_attempts, login_expired (bilet süresi doldu veya parola değişti).")
class LoginVerifyView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [VerifyEmailThrottle]

    def post(self, request):
        body = LoginCodeSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        user = services.verify_login(body.validated_data["challenge"], body.validated_data["code"])
        return Response({**services.tokens_for(user), "user": UserSerializer(user).data})


@extend_schema(tags=["Auth"], summary="Giriş kodunu yeniden gönder (herkese açık)", request=LoginChallengeSerializer,
               responses=DetailMessageSerializer,
               description="Aynı `challenge` ile yeni giriş kodu gönderir; önceki kod geçersiz olur. Dakikada bir (429).")
class LoginResendView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ResendThrottle]

    def post(self, request):
        body = LoginChallengeSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        if not services.resend_login_code(body.validated_data["challenge"]):
            return Response({"detail": translate("E-posta şu anda gönderilemedi. Lütfen biraz sonra tekrar deneyin."),
                             "code": "email_send_failed", "errors": {}}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        return Response({"detail": translate("Yeni giriş kodu e-postanıza gönderildi.")})


@extend_schema(tags=["Auth"], summary="Parola sıfırlama kodu iste (herkese açık)",
               request=PasswordResetRequestSerializer, responses=DetailMessageSerializer,
               description="E-postaya 6 haneli parola sıfırlama kodu gönderir; kod 15 dakika geçerlidir. Hesabın varlığı "
                           "sızdırılmaz: kayıtlı olmayan adres için de aynı yanıt döner. Saatte 10 istek sınırı vardır.",
               examples=[OpenApiExample("İstek", request_only=True, value={"email": "ayse@example.com"})])
class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ResendThrottle]

    def post(self, request):
        body = PasswordResetRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        if not services.request_password_reset(body.validated_data["email"]):
            return Response({"detail": translate("E-posta şu anda gönderilemedi. Lütfen biraz sonra tekrar deneyin."),
                             "code": "email_send_failed", "errors": {}}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        return Response({"detail": translate("Bu e-posta adresine kayıtlı bir hesap varsa parola sıfırlama kodu gönderildi.")})


@extend_schema(tags=["Auth"], summary="Yeni parolayı belirle (herkese açık)",
               request=PasswordResetConfirmSerializer, responses=DetailMessageSerializer,
               description="E-postaya gelen kodla yeni parolayı kaydeder. Başarılı olunca tüm cihazlardaki oturumlar "
                           "kapatılır ve kullanıcı yeni parolasıyla giriş yapar. 5 hatalı denemeden sonra yeni kod "
                           "istenmelidir. Hata kodları: invalid_code, code_expired, too_many_attempts, validation_error.",
               examples=[OpenApiExample("İstek", request_only=True, value={
                   "email": "ayse@example.com", "code": "482913", "new_password": "Yeni-Parola-7!"})])
class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [VerifyEmailThrottle]

    def post(self, request):
        body = PasswordResetConfirmSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        data = body.validated_data
        services.reset_password(data["email"], data["code"], data["new_password"])
        return Response({"detail": translate("Parolanız değiştirildi. Yeni parolanızla giriş yapabilirsiniz.")})


@extend_schema(tags=["Auth"], summary="Access token yenile (herkese açık)",
               description="Geçerli `refresh` ile yeni `access` (ve rotasyonla yeni `refresh`) döner.")
class RefreshView(TokenRefreshView):
    permission_classes = [AllowAny]
    throttle_classes = [RefreshThrottle]


@extend_schema(tags=["Auth"], summary="Çıkış", request=LogoutSerializer, responses={204: None},
               description="Gönderilen refresh token'ı kara listeye alır. Yetki: giriş yapmış kullanıcı.")
class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            services.blacklist_refresh_token(serializer.validated_data["refresh"])
        except services.InvalidRefreshToken:
            return Response({"detail": translate("Refresh token geçersiz veya süresi dolmuş."), "code": "invalid_token",
                             "errors": {}}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(tags=["Auth"])
class MeView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(summary="Kendi profilim", responses=UserSerializer)
    def get(self, request):
        return Response(UserSerializer(request.user).data)

    @extend_schema(summary="Profilimi güncelle", request=MeUpdateSerializer, responses=UserSerializer,
                   description="Yalnızca ad, soyad, telefon, doğum ve ehliyet tarihi değişir. E-posta ve rol değişmez.")
    def patch(self, request):
        serializer = MeUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(request.user).data)


@extend_schema(tags=["Auth"], summary="Parola değiştir", request=ChangePasswordSerializer,
               responses=inline_serializer("PasswordChangedTokens", {"access": serializers.CharField(),
                                                                     "refresh": serializers.CharField()}),
               description="Başarılı olunca diğer cihazlardaki tüm oturumlar kapanır; bu cihaz için yeni `access` ve `refresh` döner "
                           "(yeniden giriş kodu istenmez, çünkü mevcut parola zaten doğrulandı).")
class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        services.change_password(request.user, serializer.validated_data["new_password"])
        return Response(services.tokens_for(request.user))


@extend_schema_view(
    list=extend_schema(summary="Kullanıcı listesi", description="Yetki: Admin. Filtre: role, is_active. Arama: ?search=e-posta/ad."),
    retrieve=extend_schema(summary="Kullanıcı detayı", description="Yetki: Admin."),
    partial_update=extend_schema(summary="Rol değiştir / pasife al", request=AdminUserUpdateSerializer,
                                 responses=UserSerializer,
                                 description="Yetki: Admin. Yalnızca `role` ve `is_active`. Yönetici kendi rolünü "
                                             "düşüremez ve kendini pasife alamaz (409). Pasife alınan kullanıcının "
                                             "oturumları kapanır."),
)
@extend_schema(tags=["Admin"])
class AdminUserViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin,
                       viewsets.GenericViewSet):
    queryset = User.objects.select_related("branch").order_by("-date_joined")
    permission_classes = [IsAdmin]
    filterset_fields = ["role", "is_active"]
    search_fields = ["email", "first_name", "last_name"]
    ordering_fields = ["date_joined", "email"]
    http_method_names = ["get", "patch", "head", "options"]

    def get_serializer_class(self):
        return AdminUserUpdateSerializer if self.action == "partial_update" else UserSerializer

    def partial_update(self, request, *args, **kwargs):
        user = self.get_object()
        serializer = AdminUserUpdateSerializer(user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        new_role = serializer.validated_data.get("role", user.role)
        new_active = serializer.validated_data.get("is_active", user.is_active)
        if user.pk == request.user.pk and (new_role != User.Role.ADMIN or not new_active):
            raise ConflictError("Kendi yönetici yetkinizi kaldıramaz veya hesabınızı pasife alamazsınız.",
                                code="self_demotion")
        serializer.save()
        user.is_staff = user.role == User.Role.ADMIN
        user.save(update_fields=["is_staff"])
        if not user.is_active:
            services.revoke_all_tokens(user)
        return Response(UserSerializer(user).data)
