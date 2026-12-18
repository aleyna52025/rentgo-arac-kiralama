import django_filters

from .models import Vehicle


class VehicleFilter(django_filters.FilterSet):
    min_price = django_filters.NumberFilter(field_name="daily_price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="daily_price", lookup_expr="lte")
    min_seats = django_filters.NumberFilter(field_name="seats", lookup_expr="gte")
    brand = django_filters.CharFilter(lookup_expr="icontains")

    class Meta:
        model = Vehicle
        fields = ["brand", "category", "branch", "body_type", "transmission", "fuel", "status", "year",
                  "seats", "min_seats", "min_price", "max_price"]


class AvailableVehicleFilter(VehicleFilter):
    pickup_branch = django_filters.NumberFilter(field_name="branch")

    class Meta(VehicleFilter.Meta):
        fields = VehicleFilter.Meta.fields + ["pickup_branch"]
