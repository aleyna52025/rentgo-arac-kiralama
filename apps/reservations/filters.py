import django_filters

from .models import Reservation


class CharInFilter(django_filters.BaseInFilter, django_filters.CharFilter):
    pass


class ReservationFilter(django_filters.FilterSet):
    statuses = CharInFilter(field_name="status", lookup_expr="in")
    start_from = django_filters.DateFilter(field_name="start_date", lookup_expr="gte")
    start_to = django_filters.DateFilter(field_name="start_date", lookup_expr="lte")
    end_from = django_filters.DateFilter(field_name="end_date", lookup_expr="gte")
    end_to = django_filters.DateFilter(field_name="end_date", lookup_expr="lte")

    class Meta:
        model = Reservation
        fields = ["status", "statuses", "vehicle", "user", "start_from", "start_to", "end_from", "end_to"]
