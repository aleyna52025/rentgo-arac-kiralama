from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.reservations.serializers import UserBriefSerializer, VehicleBriefSerializer

from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ["id", "author", "rating", "comment", "created_at"]
        read_only_fields = ["id", "author", "created_at"]

    @extend_schema_field(serializers.CharField())
    def get_author(self, obj):
        first = obj.user.first_name or "Kullanıcı"
        last = f" {obj.user.last_name[:1]}." if obj.user.last_name else ""
        return f"{first}{last}"

    def validate_rating(self, value):
        if not 1 <= value <= 5:
            raise serializers.ValidationError("Puan 1 ile 5 arasında olmalıdır.")
        return value


class AdminReviewSerializer(serializers.ModelSerializer):
    user = UserBriefSerializer(read_only=True)
    vehicle = VehicleBriefSerializer(read_only=True)

    class Meta:
        model = Review
        fields = ["id", "user", "vehicle", "reservation", "rating", "comment", "created_at"]
        read_only_fields = fields
