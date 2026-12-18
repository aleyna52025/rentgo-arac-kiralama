from django.db.models import Avg, Count, Exists, OuterRef

from apps.reservations.models import Reservation

from .models import Vehicle


def vehicle_list():
    return (Vehicle.objects.select_related("category", "branch")
            .annotate(avg_rating=Avg("reviews__rating"), review_count=Count("reviews"))
            .order_by("brand", "model", "id"))


def overlapping_reservations(start, end):
    return Reservation.objects.filter(
        status__in=Reservation.BLOCKING_STATUSES, start_date__lt=end, end_date__gt=start)


def available_vehicles(start, end):
    conflicts = overlapping_reservations(start, end).filter(vehicle=OuterRef("pk"))
    return (vehicle_list()
            .exclude(status=Vehicle.Status.MAINTENANCE)
            .filter(~Exists(conflicts)))
