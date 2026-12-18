from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.reservations.serializers import ReservationPhotoSerializer
from apps.vehicles.models import Branch, Category
from apps.vehicles.serializers import BranchSerializer

from . import selectors
from .models import VehicleApplication
from .services import commission_split, current_commission_rate


class PersonBriefSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    first_name = serializers.CharField()
    last_name = serializers.CharField()
    email = serializers.EmailField()
    phone = serializers.CharField()


class ApplicationVehicleSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    status = serializers.CharField()
    status_display = serializers.CharField()
    branch = serializers.CharField()
    completed_rentals = serializers.IntegerField()
    net_earnings = serializers.DecimalField(max_digits=12, decimal_places=2)


class VehicleApplicationSerializer(serializers.ModelSerializer):
    branch = BranchSerializer(read_only=True)
    category = serializers.CharField(source="category.name", read_only=True)
    category_id = serializers.IntegerField(read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    transmission_display = serializers.CharField(source="get_transmission_display", read_only=True)
    fuel_display = serializers.CharField(source="get_fuel_display", read_only=True)
    body_type_display = serializers.CharField(source="get_body_type_display", read_only=True)
    commission_amount = serializers.SerializerMethodField()
    owner_daily_earning = serializers.SerializerMethodField()
    owner = serializers.SerializerMethodField()
    vehicle = serializers.SerializerMethodField()

    class Meta:
        model = VehicleApplication
        fields = ["id", "status", "status_display", "branch", "category", "category_id", "brand", "model", "year",
                  "plate", "transmission", "transmission_display", "fuel", "fuel_display", "seats", "body_type",
                  "body_type_display", "mileage", "daily_price", "commission_rate", "commission_amount",
                  "owner_daily_earning", "photo", "note", "review_note", "reviewed_at", "owner", "vehicle",
                  "created_at"]
        read_only_fields = fields

    @extend_schema_field(serializers.DecimalField(max_digits=10, decimal_places=2))
    def get_commission_amount(self, obj):
        return str(commission_split(obj.daily_price, obj.commission_rate)[0])

    @extend_schema_field(serializers.DecimalField(max_digits=10, decimal_places=2))
    def get_owner_daily_earning(self, obj):
        return str(commission_split(obj.daily_price, obj.commission_rate)[1])

    @extend_schema_field(PersonBriefSerializer(allow_null=True))
    def get_owner(self, obj):
        if not self.context.get("include_owner"):
            return None
        return PersonBriefSerializer(obj.owner).data

    @extend_schema_field(ApplicationVehicleSerializer(allow_null=True))
    def get_vehicle(self, obj):
        if not obj.vehicle_id:
            return None
        stats = self.context.get("vehicle_stats", {}).get(obj.vehicle_id) or \
            selectors.vehicle_stats([obj])[obj.vehicle_id]
        v = obj.vehicle
        return ApplicationVehicleSerializer({"id": v.id, "status": v.status, "status_display": v.get_status_display(),
                                             "branch": v.branch.name, **stats}).data


class VehicleApplicationCreateSerializer(serializers.ModelSerializer):
    branch = serializers.PrimaryKeyRelatedField(queryset=Branch.objects.all(),
                                                error_messages={"does_not_exist": "Geçerli bir şube seçin."})
    category = serializers.PrimaryKeyRelatedField(queryset=Category.objects.all(),
                                                  error_messages={"does_not_exist": "Geçerli bir kategori seçin."})

    class Meta:
        model = VehicleApplication
        fields = ["branch", "category", "brand", "model", "year", "plate", "transmission", "fuel", "seats",
                  "body_type", "mileage", "daily_price", "photo", "note"]
        extra_kwargs = {"photo": {"required": True}}

    def validate_brand(self, value):
        return value.strip()

    def validate_model(self, value):
        return value.strip()

    def validate_plate(self, value):
        return " ".join(value.upper().split())


class ApplicationApproveSerializer(serializers.Serializer):
    note = serializers.CharField(required=False, allow_blank=True, max_length=500, default="")


class RejectApplicationSerializer(serializers.Serializer):
    reason = serializers.CharField(max_length=500, error_messages={
        "required": "Ret gerekçesi zorunludur.", "blank": "Ret gerekçesi zorunludur."})


class CommissionInfoSerializer(serializers.Serializer):
    commission_rate = serializers.DecimalField(max_digits=5, decimal_places=2)

    @staticmethod
    def current():
        return {"commission_rate": current_commission_rate()}


class OwnerRentalSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    vehicle = serializers.SerializerMethodField()
    pickup_branch = serializers.CharField(source="pickup_branch.name")
    return_branch = serializers.CharField(source="return_branch.name")
    start_date = serializers.DateField()
    end_date = serializers.DateField()
    days = serializers.SerializerMethodField()
    status = serializers.CharField()
    status_display = serializers.CharField(source="get_status_display")
    rental_fee = serializers.DecimalField(source="base_price", max_digits=10, decimal_places=2)
    commission_rate = serializers.DecimalField(source="vehicle.owner_application.commission_rate", max_digits=5,
                                               decimal_places=2)
    commission = serializers.SerializerMethodField()
    owner_earning = serializers.SerializerMethodField()
    return_km = serializers.IntegerField(allow_null=True)
    damage_note = serializers.CharField()
    photos = ReservationPhotoSerializer(many=True)

    @extend_schema_field(serializers.DictField())
    def get_vehicle(self, obj):
        v = obj.vehicle
        return {"id": v.id, "brand": v.brand, "model": v.model, "plate": v.plate}

    @extend_schema_field(serializers.IntegerField())
    def get_days(self, obj):
        return (obj.end_date - obj.start_date).days

    @extend_schema_field(serializers.DecimalField(max_digits=10, decimal_places=2))
    def get_commission(self, obj):
        return str(selectors.split_for(obj)[0])

    @extend_schema_field(serializers.DecimalField(max_digits=10, decimal_places=2))
    def get_owner_earning(self, obj):
        return str(selectors.split_for(obj)[1])


class OwnerSummarySerializer(serializers.Serializer):
    applications_by_status = serializers.DictField(child=serializers.IntegerField())
    vehicles_in_fleet = serializers.IntegerField()
    vehicles_rented_now = serializers.IntegerField()
    completed_rentals = serializers.IntegerField()
    active_rentals = serializers.IntegerField()
    upcoming_rentals = serializers.IntegerField()
    gross_revenue = serializers.DecimalField(max_digits=12, decimal_places=2)
    commission_total = serializers.DecimalField(max_digits=12, decimal_places=2)
    net_earnings = serializers.DecimalField(max_digits=12, decimal_places=2)
    expected_earnings = serializers.DecimalField(max_digits=12, decimal_places=2)
    commission_rate = serializers.DecimalField(max_digits=5, decimal_places=2)
