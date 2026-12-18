from decimal import Decimal

from django.db.models import Count, Prefetch

from apps.reservations.models import Reservation, ReservationPhoto

from .models import VehicleApplication
from .services import commission_split

OWNER_VISIBLE_RESERVATIONS = ("approved", "delivered", "completed")
ZERO = Decimal("0.00")


def application_queryset():
    return VehicleApplication.objects.select_related("owner", "branch", "category", "vehicle", "vehicle__branch", "reviewed_by")


def applications_for_owner(user):
    return application_queryset().filter(owner=user)


def applications_for_reviewer(user):
    qs = application_queryset()
    return qs.filter(branch_id=user.branch_id) if user.role == "manager" else qs


def rentals_for_owner(user):
    return (Reservation.objects
            .filter(vehicle__owner_application__owner=user, status__in=OWNER_VISIBLE_RESERVATIONS)
            .select_related("vehicle", "vehicle__owner_application", "pickup_branch", "return_branch")
            .prefetch_related(Prefetch("photos", queryset=ReservationPhoto.objects.all()))
            .order_by("-start_date", "-id"))


def split_for(reservation):
    return commission_split(reservation.base_price, reservation.vehicle.owner_application.commission_rate)


def owner_summary(user):
    apps = dict(applications_for_owner(user).values_list("status").annotate(n=Count("id")))
    totals = {"gross": ZERO, "commission": ZERO, "net": ZERO, "expected_net": ZERO}
    completed = upcoming = active = 0
    for r in rentals_for_owner(user).prefetch_related(None):
        commission, net = split_for(r)
        if r.status == Reservation.Status.COMPLETED:
            completed += 1
            totals["gross"] += r.base_price
            totals["commission"] += commission
            totals["net"] += net
        else:
            totals["expected_net"] += net
            if r.status == Reservation.Status.DELIVERED:
                active += 1
            else:
                upcoming += 1
    vehicles = applications_for_owner(user).filter(status="approved", vehicle__isnull=False)
    return {
        "applications_by_status": {s: apps.get(s, 0) for s, _ in VehicleApplication.Status.choices},
        "vehicles_in_fleet": vehicles.count(),
        "vehicles_rented_now": vehicles.filter(vehicle__status="rented").count(),
        "completed_rentals": completed,
        "active_rentals": active,
        "upcoming_rentals": upcoming,
        "gross_revenue": totals["gross"],
        "commission_total": totals["commission"],
        "net_earnings": totals["net"],
        "expected_earnings": totals["expected_net"],
    }


def pending_count_for_reviewer(user):
    return applications_for_reviewer(user).filter(status="pending").count()


def vehicle_stats(applications):
    ids = [a.vehicle_id for a in applications if a.vehicle_id]
    stats = {vid: {"completed_rentals": 0, "net_earnings": ZERO} for vid in ids}
    rates = {a.vehicle_id: a.commission_rate for a in applications if a.vehicle_id}
    rows = (Reservation.objects.filter(vehicle_id__in=ids, status=Reservation.Status.COMPLETED)
            .values_list("vehicle_id", "base_price"))
    for vid, base in rows:
        stats[vid]["completed_rentals"] += 1
        stats[vid]["net_earnings"] += commission_split(base, rates[vid])[1]
    return stats


