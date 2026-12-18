from datetime import date

from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from django.contrib.auth.models import update_last_login
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer, TokenObtainSerializer
from rest_framework_simplejwt.settings import api_settings as jwt_settings

from apps.core.utils import years_between

from .models import User

MIN_AGE = 18


class ProfileValidationMixin:
    def validate_birth_date(self, value):
        if value is None:
            return value
        if years_between(value, date.today()) < MIN_AGE:
            raise serializers.ValidationError(f"Kayıt için en az {MIN_AGE} yaşında olmalısınız.")
        if value.year < 1900:
            raise serializers.ValidationError("Geçerli bir doğum tarihi giriniz.")
        return value

    def validate_license_date(self, value):
        if value is not None and value > date.today():
            raise serializers.ValidationError("Ehliyet tarihi gelecekte olamaz.")
        return value

    def validate(self, attrs):
        attrs = super().validate(attrs)
        birth = attrs.get("birth_date", getattr(self.instance, "birth_date", None))
        lic = attrs.get("license_date", getattr(self.instance, "license_date", None))
        if birth and lic and years_between(birth, lic) < MIN_AGE:
            raise serializers.ValidationError(
                {"license_date": ["Ehliyet tarihi, 18. yaş gününden önce olamaz."]}
            )
        return attrs


class BranchBriefSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()
    city = serializers.CharField()


class UserSerializer(serializers.ModelSerializer):
    branch = BranchBriefSerializer(read_only=True, allow_null=True)

    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "phone", "birth_date", "license_date", "role",
                  "branch", "is_active", "email_verified", "date_joined"]
        read_only_fields = fields


class RegisterSerializer(ProfileValidationMixin, serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    password2 = serializers.CharField(write_only=True, label="Parola tekrar")
    birth_date = serializers.DateField()
    license_date = serializers.DateField()

    class Meta:
        model = User
        fields = ["email", "password", "password2", "first_name", "last_name", "phone", "birth_date",
                  "license_date"]
        extra_kwargs = {"first_name": {"required": True}, "last_name": {"required": True}}

    def validate_email(self, value):
        value = value.lower().strip()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Bu e-posta adresi zaten kayıtlı.")
        return value

    def validate(self, attrs):
        if attrs["password"] != attrs.pop("password2"):
            raise serializers.ValidationError({"password2": ["Parolalar eşleşmiyor."]})
        attrs = super().validate(attrs)
        candidate = User(email=attrs["email"], first_name=attrs.get("first_name", ""),
                         last_name=attrs.get("last_name", ""))
        try:
            validate_password(attrs["password"], candidate)
        except Exception as exc:
            raise serializers.ValidationError({"password": list(exc.messages)})
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(**validated_data, email_verified=False)


class OwnerRegisterSerializer(RegisterSerializer):
    birth_date = None
    license_date = None
    phone = serializers.RegexField(r"^0?5\d{2}\s?\d{3}\s?\d{2}\s?\d{2}$", max_length=20,
                                   error_messages={"invalid": "Geçerli bir cep telefonu girin (örn. 0532 123 45 67)."})

    class Meta(RegisterSerializer.Meta):
        fields = ["email", "password", "password2", "first_name", "last_name", "phone"]

    def create(self, validated_data):
        return User.objects.create_user(**validated_data, role=User.Role.OWNER, email_verified=False)


class MeUpdateSerializer(ProfileValidationMixin, serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["first_name", "last_name", "phone", "birth_date", "license_date"]


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)

    def validate_old_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Mevcut parola hatalı.")
        return value

    def validate_new_password(self, value):
        try:
            validate_password(value, self.context["request"].user)
        except Exception as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()


class LoginSerializer(TokenObtainPairSerializer):
    default_error_messages = {"no_active_account": "E-posta veya parola hatalı."}

    def validate(self, attrs):
        from . import services

        data = TokenObtainSerializer.validate(self, attrs)
        if not self.user.email_verified:
            raise services.EmailNotVerified()
        if services.login_code_required(self.user):
            challenge, sent = services.start_login(self.user)
            return {"code_required": True, "challenge": challenge, "email": self.user.email, "email_sent": sent}
        refresh = self.get_token(self.user)
        data["refresh"], data["access"] = str(refresh), str(refresh.access_token)
        if jwt_settings.UPDATE_LAST_LOGIN:
            update_last_login(None, self.user)
        data["user"] = UserSerializer(self.user).data
        return data


class VerifyEmailSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.RegexField(r"^\s*\d{6}\s*$", error_messages={"invalid": "Kod 6 haneli olmalıdır."})


class ResendVerificationSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.RegexField(r"^\s*\d{6}\s*$", error_messages={"invalid": "Kod 6 haneli olmalıdır."})
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_new_password(self, value):
        try:
            validate_password(value)
        except Exception as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value


class LoginCodeSerializer(serializers.Serializer):
    challenge = serializers.CharField(max_length=500)
    code = serializers.RegexField(r"^\s*\d{6}\s*$", error_messages={"invalid": "Kod 6 haneli olmalıdır."})


class LoginChallengeSerializer(serializers.Serializer):
    challenge = serializers.CharField(max_length=500)


class LoginCodeRequiredSerializer(serializers.Serializer):
    code_required = serializers.BooleanField()
    challenge = serializers.CharField(help_text="`/auth/login/verify` için 15 dakika geçerli imzalı bilet")
    email = serializers.EmailField()
    email_sent = serializers.BooleanField()


class AdminUserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["role", "branch", "is_active"]

    def validate(self, attrs):
        role = attrs.get("role", getattr(self.instance, "role", None))
        branch = attrs.get("branch", getattr(self.instance, "branch", None))
        if role == User.Role.MANAGER and branch is None:
            raise serializers.ValidationError({"branch": ["Şube yöneticisi için şube seçilmelidir."]})
        if role != User.Role.MANAGER:
            attrs["branch"] = None
        return attrs


class RegisteredUserSerializer(UserSerializer):
    email_sent = serializers.BooleanField(read_only=True)

    class Meta(UserSerializer.Meta):
        fields = [*UserSerializer.Meta.fields, "email_sent"]


class AuthTokensSerializer(serializers.Serializer):
    access = serializers.CharField()
    refresh = serializers.CharField()
    user = UserSerializer()


class DetailMessageSerializer(serializers.Serializer):
    detail = serializers.CharField()
