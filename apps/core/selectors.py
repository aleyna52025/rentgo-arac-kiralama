from datetime import date
from decimal import Decimal

from django.db.models import Count, Q, Sum
from django.db.models.functions import TruncMonth
from django.utils import timezone

from apps.accounts.models import User
from apps.reservations.models import Payment, Reservation
from apps.vehicles.models import Vehicle


def _month_start(d: date, back: int = 0) -> date:
    months = d.year * 12 + d.month - 1 - back
    return date(months // 12, months % 12 + 1, 1)


def dashboard_stats():
    today = timezone.localdate()
    this_month = _month_start(today)
    paid = Payment.objects.filter(status=Payment.Status.SUCCESS)

    vehicle_counts = Vehicle.objects.aggregate(
        total=Count("id"),
        available=Count("id", filter=Q(status=Vehicle.Status.AVAILABLE)),
        rented=Count("id", filter=Q(status=Vehicle.Status.RENTED)),
        maintenance=Count("id", filter=Q(status=Vehicle.Status.MAINTENANCE)),
    )
    reservation_counts = Reservation.objects.aggregate(
        active=Count("id", filter=Q(status__in=Reservation.ACTIVE_STATUSES)),
        pending=Count("id", filter=Q(status=Reservation.Status.PENDING)),
    )
    monthly = paid.filter(paid_at__date__gte=this_month).aggregate(total=Sum("amount"))["total"] or Decimal("0.00")

    series_start = _month_start(today, back=5)
    series = (paid.filter(paid_at__date__gte=series_start)
              .annotate(month=TruncMonth("paid_at")).values("month")
              .annotate(revenue=Sum("amount")).order_by("month"))
    by_month = {row["month"].strftime("%Y-%m"): row["revenue"] for row in series}
    revenue_last_6_months = []
    for back in range(5, -1, -1):
        key = _month_start(today, back).strftime("%Y-%m")
        revenue_last_6_months.append({"month": key, "revenue": by_month.get(key, Decimal("0.00"))})

    top = (Vehicle.objects
           .annotate(rental_count=Count("reservations", filter=~Q(reservations__status=Reservation.Status.CANCELLED)))
           .filter(rental_count__gt=0).order_by("-rental_count", "brand")[:5]
           .values("id", "brand", "model", "plate", "rental_count"))

    return {
        "total_vehicles": vehicle_counts["total"],
        "vehicles_by_status": {k: vehicle_counts[k] for k in ("available", "rented", "maintenance")},
        "active_reservations": reservation_counts["active"],
        "pending_reservations": reservation_counts["pending"],
        "monthly_revenue": monthly,
        "revenue_last_6_months": revenue_last_6_months,
        "top_rented_vehicles": list(top),
        "total_customers": User.objects.filter(role=User.Role.CUSTOMER).count(),
    }


def manager_dashboard_stats(branch_id=None):
    from apps.reservations.selectors import branch_filter
    from apps.vehicles.models import Branch

    from .models import ContactMessage

    today = timezone.localdate()
    res = Reservation.objects.all()
    msgs = ContactMessage.objects.all()
    if branch_id is not None:
        res = res.filter(branch_filter(branch_id))
        msgs = msgs.filter(branch_id=branch_id)
    counts = dict(res.values_list("status").annotate(n=Count("id")))
    branch = Branch.objects.filter(pk=branch_id).values("id", "name", "city").first() if branch_id else None
    pickup_q = Q(status=Reservation.Status.APPROVED, start_date=today)
    return_q = Q(status=Reservation.Status.DELIVERED, end_date=today)
    if branch_id is not None:
        pickup_q &= Q(pickup_branch_id=branch_id)
        return_q &= Q(return_branch_id=branch_id)
    return {
        "branch": branch,
        "reservations_by_status": {s: counts.get(s, 0) for s, _ in Reservation.Status.choices},
        "pickups_today": Reservation.objects.filter(pickup_q).count(),
        "returns_today": Reservation.objects.filter(return_q).count(),
        "unanswered_messages": msgs.filter(reply="").count(),
        "total_messages": msgs.count(),
        "pending_vehicle_applications": _pending_applications(branch_id),
    }


def _pending_applications(branch_id):
    from apps.owners.models import VehicleApplication

    qs = VehicleApplication.objects.filter(status=VehicleApplication.Status.PENDING)
    return (qs.filter(branch_id=branch_id) if branch_id is not None else qs).count()
