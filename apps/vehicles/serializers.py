import re

from rest_framework import serializers

from .models import Branch, Category, Vehicle


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "description", "min_age", "min_license_years"]

    def validate_min_age(self, value):
        if not 18 <= value <= 80:
            raise serializers.ValidationError("Minimum yaş 18 ile 80 arasında olmalıdır.")
        return value

    def validate_min_license_years(self, value):
        if value > 50:
            raise serializers.ValidationError("Minimum ehliyet yılı 50'den büyük olamaz.")
        return value


class BranchSerializer(serializers.ModelSerializer):
    class Meta:
        model = Branch
        fields = ["id", "name", "city", "address", "phone"]


class VehicleSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    branch = BranchSerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), source="category", write_only=True)
    branch_id = serializers.PrimaryKeyRelatedField(
        queryset=Branch.objects.all(), source="branch", write_only=True)

    avg_rating = serializers.FloatField(read_only=True, default=None)
    review_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Vehicle
        fields = ["id", "brand", "model", "year", "plate", "transmission", "fuel", "seats", "body_type",
                  "mileage", "daily_price", "weekly_price", "monthly_price", "image", "status", "category", "branch",
                  "category_id", "branch_id", "avg_rating", "review_count", "created_at"]
        read_only_fields = ["id", "created_at"]
        extra_kwargs = {"plate": {"validators": []}}

    def validate_plate(self, value):
        value = re.sub(r"\s+", " ", value.strip().upper())
        if not re.fullmatch(r"\d{2} ?[A-Z]{1,3} ?\d{2,4}", value):
            raise serializers.ValidationError("Plaka biçimi geçersiz (örn. 34 ABC 123).")
        clash = Vehicle.objects.filter(plate__iexact=value)
        if self.instance:
            clash = clash.exclude(pk=self.instance.pk)
        if clash.exists():
            raise serializers.ValidationError("Bu plaka ile kayıtlı bir araç zaten var.")
        return value

    def validate_seats(self, value):
        if not 1 <= value <= 20:
            raise serializers.ValidationError("Koltuk sayısı 1 ile 20 arasında olmalıdır.")
        return value

    def _positive(self, value, label):
        if value is not None and value <= 0:
            raise serializers.ValidationError(f"{label} 0'dan büyük olmalıdır.")
        return value

    def validate_daily_price(self, v):
        return self._positive(v, "Günlük fiyat")

    def validate_weekly_price(self, v):
        return self._positive(v, "Haftalık fiyat")

    def validate_monthly_price(self, v):
        return self._positive(v, "Aylık fiyat")

    def validate(self, attrs):
        get = lambda k: attrs.get(k, getattr(self.instance, k, None))
        daily, weekly, monthly = get("daily_price"), get("weekly_price"), get("monthly_price")
        if daily and weekly and weekly > daily * 7:
            raise serializers.ValidationError(
                {"weekly_price": ["Haftalık fiyat, 7 günlük toplamdan (günlük x 7) yüksek olamaz."]})
        if daily and monthly and monthly > daily * 30:
            raise serializers.ValidationError(
                {"monthly_price": ["Aylık fiyat, 30 günlük toplamdan (günlük x 30) yüksek olamaz."]})
        return attrs


class AvailabilityQuerySerializer(serializers.Serializer):
    MAX_RANGE_DAYS = 365

    start = serializers.DateField(label="Başlangıç tarihi (YYYY-AA-GG)")
    end = serializers.DateField(label="Bitiş tarihi (YYYY-AA-GG)")

    def validate_start(self, value):
        from datetime import date

        if value < date.today():
            raise serializers.ValidationError("Başlangıç tarihi geçmişte olamaz.")
        return value

    def validate(self, attrs):
        if attrs["end"] <= attrs["start"]:
            raise serializers.ValidationError({"end": ["Bitiş tarihi başlangıçtan sonra olmalıdır."]})
        if (attrs["end"] - attrs["start"]).days > self.MAX_RANGE_DAYS:
            raise serializers.ValidationError(
                {"end": [f"Kiralama süresi en fazla {self.MAX_RANGE_DAYS} gün olabilir."]})
        return attrs
