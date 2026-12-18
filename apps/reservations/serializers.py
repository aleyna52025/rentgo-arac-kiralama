import re
from datetime import date

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.vehicles.models import Branch, Vehicle
from apps.vehicles.serializers import BranchSerializer
from apps.vehicles.validators import validate_image

from .models import Coupon, ExtraService, Payment, Reservation, ReservationPhoto


class ExtraServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExtraService
        fields = ["id", "name", "description", "price_per_day", "is_active"]

    def validate_price_per_day(self, value):
        if value <= 0:
            raise serializers.ValidationError("Günlük ücret 0'dan büyük olmalıdır.")
        return value


class ExtraItemSerializer(serializers.Serializer):
    extra_service = serializers.PrimaryKeyRelatedField(queryset=ExtraService.objects.filter(is_active=True))
    quantity = serializers.IntegerField(min_value=1, max_value=5, default=1)


def _no_duplicate_extras(items):
    ids = [i["extra_service"].pk for i in items]
    if len(ids) != len(set(ids)):
        raise serializers.ValidationError("Aynı ek hizmet birden fazla kez eklenemez.")
    return items


class QuoteInputSerializer(serializers.Serializer):
    vehicle = serializers.PrimaryKeyRelatedField(queryset=Vehicle.objects.select_related("category", "branch"))
    pickup_branch = serializers.PrimaryKeyRelatedField(queryset=Branch.objects.all(), required=False)
    return_branch = serializers.PrimaryKeyRelatedField(queryset=Branch.objects.all(), required=False)
    start_date = serializers.DateField()
    end_date = serializers.DateField()
    extras = ExtraItemSerializer(many=True, required=False)
    coupon_code = serializers.CharField(required=False, allow_blank=True, max_length=30)

    def validate_extras(self, items):
        return _no_duplicate_extras(items)


class ReservationUpdateSerializer(serializers.Serializer):
    start_date = serializers.DateField(required=False)
    end_date = serializers.DateField(required=False)
    return_branch = serializers.PrimaryKeyRelatedField(queryset=Branch.objects.all(), required=False)
    extras = ExtraItemSerializer(many=True, required=False)
    coupon_code = serializers.CharField(required=False, allow_blank=True, allow_null=True, max_length=30)

    def validate_extras(self, items):
        return _no_duplicate_extras(items)


class RejectSerializer(serializers.Serializer):
    reason = serializers.CharField(required=False, allow_blank=True, max_length=255, default="")


def _photos_field():
    return serializers.ListField(child=serializers.ImageField(validators=[validate_image]), required=False,
                                 default=list, help_text="Aracın fotoğrafları (jpg/png/webp, en fazla 5 MB, 1-8 adet)")


class DeliverSerializer(serializers.Serializer):
    photos = _photos_field()


class ReturnSerializer(serializers.Serializer):
    return_km = serializers.IntegerField(min_value=0, max_value=2_000_000)
    damage_note = serializers.CharField(required=False, allow_blank=True, max_length=2000, default="")
    photos = _photos_field()


class ReservationPhotoSerializer(serializers.ModelSerializer):
    stage_display = serializers.CharField(source="get_stage_display", read_only=True)

    class Meta:
        model = ReservationPhoto
        fields = ["id", "stage", "stage_display", "image", "created_at"]
        read_only_fields = fields


def luhn_ok(number: str) -> bool:
    digits = [int(c) for c in number][::-1]
    total = sum(d if i % 2 == 0 else (d * 2 - 9 if d * 2 > 9 else d * 2) for i, d in enumerate(digits))
    return total % 10 == 0


class PaymentInputSerializer(serializers.Serializer):
    method = serializers.ChoiceField(choices=Payment.Method.choices, default=Payment.Method.CARD)
    card_number = serializers.CharField(required=False, write_only=True)
    card_expiry = serializers.CharField(required=False, write_only=True, help_text="AA/YY")
    card_cvv = serializers.CharField(required=False, write_only=True)

    def validate(self, attrs):
        if attrs["method"] != Payment.Method.CARD:
            return attrs
        errors = {}
        number = re.sub(r"[\s-]", "", attrs.get("card_number", ""))
        if not (number.isdigit() and 13 <= len(number) <= 19 and luhn_ok(number)):
            errors["card_number"] = ["Kart numarası geçersiz."]
        m = re.fullmatch(r"(0[1-9]|1[0-2])/(\d{2})", attrs.get("card_expiry", ""))
        if not m:
            errors["card_expiry"] = ["Son kullanma tarihi AA/YY biçiminde olmalıdır."]
        else:
            year, month = 2000 + int(m.group(2)), int(m.group(1))
            today = date.today()
            if (year, month) < (today.year, today.month):
                errors["card_expiry"] = ["Kartın son kullanma tarihi geçmiş."]
        if not re.fullmatch(r"\d{3,4}", attrs.get("card_cvv", "")):
            errors["card_cvv"] = ["CVV 3 veya 4 haneli olmalıdır."]
        if errors:
            raise serializers.ValidationError(errors)
        attrs["card_number"] = number
        return attrs


class CouponValidateSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=30)


class UserBriefSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    email = serializers.EmailField()
    first_name = serializers.CharField()
    last_name = serializers.CharField()


class VehicleBriefSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vehicle
        fields = ["id", "brand", "model", "plate", "image", "daily_price"]


class ReservationExtraLineSerializer(serializers.Serializer):
    extra_service = serializers.IntegerField(source="extra_service_id")
    name = serializers.CharField(source="extra_service.name")
    quantity = serializers.IntegerField()
    unit_price = serializers.DecimalField(max_digits=8, decimal_places=2)


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ["id", "reservation", "amount", "method", "status", "card_last4", "transaction_ref", "paid_at"]
        read_only_fields = fields


class ReservationSerializer(serializers.ModelSerializer):
    user = UserBriefSerializer(read_only=True)
    vehicle = VehicleBriefSerializer(read_only=True)
    pickup_branch = BranchSerializer(read_only=True)
    return_branch = BranchSerializer(read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    days = serializers.SerializerMethodField()
    extras = ReservationExtraLineSerializer(source="reservation_extras", many=True, read_only=True)
    coupon_code = serializers.CharField(source="coupon.code", read_only=True, default=None)
    is_paid = serializers.SerializerMethodField()
    has_review = serializers.SerializerMethodField()
    photos = ReservationPhotoSerializer(many=True, read_only=True)

    class Meta:
        model = Reservation
        fields = ["id", "user", "vehicle", "pickup_branch", "return_branch", "start_date", "end_date", "days",
                  "status", "status_display", "extras", "coupon_code", "base_price", "extras_price",
                  "discount_amount", "total_price", "is_paid", "has_review", "return_km", "damage_note",
                  "reject_reason", "photos",
                  "created_at", "updated_at"]
        read_only_fields = fields

    @extend_schema_field(serializers.IntegerField())
    def get_days(self, obj):
        return (obj.end_date - obj.start_date).days

    @extend_schema_field(serializers.BooleanField())
    def get_is_paid(self, obj):
        if hasattr(obj, "is_paid"):
            return obj.is_paid
        return obj.payments.filter(status=Payment.Status.SUCCESS).exists()

    @extend_schema_field(serializers.BooleanField())
    def get_has_review(self, obj):
        if hasattr(obj, "has_review"):
            return obj.has_review
        return hasattr(obj, "review")


class QuoteOutputSerializer(serializers.Serializer):
    days = serializers.IntegerField()
    base_price = serializers.DecimalField(max_digits=10, decimal_places=2)
    pricing_breakdown = serializers.ListField(child=serializers.DictField())
    extras_price = serializers.DecimalField(max_digits=10, decimal_places=2)
    extras = serializers.ListField(child=serializers.DictField())
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2)
    coupon_code = serializers.CharField(allow_null=True)
    discount_amount = serializers.DecimalField(max_digits=10, decimal_places=2)
    total_price = serializers.DecimalField(max_digits=10, decimal_places=2)


class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = ["id", "code", "discount_type", "value", "valid_from", "valid_to", "is_active", "usage_limit",
                  "used_count"]
        read_only_fields = ["id", "used_count"]

    def validate_code(self, value):
        value = value.strip().upper()
        clash = Coupon.objects.filter(code=value)
        if self.instance:
            clash = clash.exclude(pk=self.instance.pk)
        if clash.exists():
            raise serializers.ValidationError("Bu kupon kodu zaten var.")
        return value

    def validate(self, attrs):
        get = lambda k: attrs.get(k, getattr(self.instance, k, None))
        if get("valid_from") and get("valid_to") and get("valid_to") < get("valid_from"):
            raise serializers.ValidationError({"valid_to": ["Bitiş tarihi başlangıçtan önce olamaz."]})
        value, kind = get("value"), get("discount_type")
        if value is not None and value <= 0:
            raise serializers.ValidationError({"value": ["İndirim değeri 0'dan büyük olmalıdır."]})
        if kind == "percent" and value is not None and value > 100:
            raise serializers.ValidationError({"value": ["Yüzde indirim 100'den büyük olamaz."]})
        return attrs
