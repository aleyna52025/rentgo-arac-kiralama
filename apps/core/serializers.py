from rest_framework import serializers

from apps.accounts.serializers import BranchBriefSerializer
from apps.reservations.models import Reservation

from .models import ContactMessage


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ["id", "name", "email", "subject", "message", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_message(self, value):
        if len(value.strip()) < 10:
            raise serializers.ValidationError("Mesaj en az 10 karakter olmalıdır.")
        return value.strip()


class ReservationRefSerializer(serializers.ModelSerializer):
    vehicle = serializers.SerializerMethodField()
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Reservation
        fields = ["id", "vehicle", "start_date", "end_date", "status", "status_display"]
        read_only_fields = fields

    def get_vehicle(self, obj) -> str:
        return f"{obj.vehicle.brand} {obj.vehicle.model}"


class MessageSerializer(serializers.ModelSerializer):
    branch = BranchBriefSerializer(read_only=True, allow_null=True)
    reservation = ReservationRefSerializer(read_only=True, allow_null=True)
    replied_by_name = serializers.SerializerMethodField()
    is_answered = serializers.BooleanField(read_only=True)

    class Meta:
        model = ContactMessage
        fields = ["id", "name", "email", "subject", "message", "branch", "reservation", "created_at",
                  "is_answered", "reply", "replied_at", "replied_by_name"]
        read_only_fields = fields

    def get_replied_by_name(self, obj) -> str | None:
        u = obj.replied_by
        return (f"{u.first_name} {u.last_name}".strip() or u.email) if u else None


class CustomerMessageSerializer(serializers.ModelSerializer):
    reservation = serializers.PrimaryKeyRelatedField(queryset=Reservation.objects.all(), required=False,
                                                     allow_null=True)
    branch = BranchBriefSerializer(read_only=True, allow_null=True)
    is_answered = serializers.BooleanField(read_only=True)

    class Meta:
        model = ContactMessage
        fields = ["id", "subject", "message", "reservation", "branch", "created_at", "is_answered", "reply",
                  "replied_at"]
        read_only_fields = ["id", "branch", "created_at", "is_answered", "reply", "replied_at"]

    def validate_reservation(self, value):
        if value is not None and value.user_id != self.context["request"].user.pk:
            raise serializers.ValidationError("Rezervasyon bulunamadı.")
        return value

    def validate_subject(self, value):
        if len(value.strip()) < 3:
            raise serializers.ValidationError("Konu en az 3 karakter olmalıdır.")
        return value.strip()

    def validate_message(self, value):
        if len(value.strip()) < 10:
            raise serializers.ValidationError("Mesaj en az 10 karakter olmalıdır.")
        return value.strip()


class ReplySerializer(serializers.Serializer):
    reply = serializers.CharField(max_length=3000)

    def validate_reply(self, value):
        if len(value.strip()) < 2:
            raise serializers.ValidationError("Yanıt boş olamaz.")
        return value.strip()


class ManagerDashboardSerializer(serializers.Serializer):
    branch = BranchBriefSerializer(allow_null=True)
    reservations_by_status = serializers.DictField(child=serializers.IntegerField())
    pickups_today = serializers.IntegerField()
    returns_today = serializers.IntegerField()
    unanswered_messages = serializers.IntegerField()
    total_messages = serializers.IntegerField()
    pending_vehicle_applications = serializers.IntegerField()


class DashboardSerializer(serializers.Serializer):
    total_vehicles = serializers.IntegerField()
    vehicles_by_status = serializers.DictField(child=serializers.IntegerField())
    active_reservations = serializers.IntegerField()
    pending_reservations = serializers.IntegerField()
    monthly_revenue = serializers.DecimalField(max_digits=12, decimal_places=2)
    revenue_last_6_months = serializers.ListField(child=serializers.DictField())
    top_rented_vehicles = serializers.ListField(child=serializers.DictField())
    total_customers = serializers.IntegerField()
