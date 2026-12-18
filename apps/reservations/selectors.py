from django.db.models import Exists, OuterRef, Prefetch, Q

from .models import Payment, Reservation, ReservationExtra, ReservationPhoto


def branch_filter(branch_id):
    return Q(pickup_branch_id=branch_id) | Q(return_branch_id=branch_id)


def reservation_queryset(user=None):
    from apps.reviews.models import Review
    qs = (Reservation.objects
          .select_related("user", "vehicle", "pickup_branch", "return_branch", "coupon")
          .prefetch_related(Prefetch("reservation_extras",
                                     queryset=ReservationExtra.objects.select_related("extra_service")),
                            Prefetch("photos", queryset=ReservationPhoto.objects.all()))
          .annotate(is_paid=Exists(Payment.objects.filter(reservation=OuterRef("pk"),
                                                          status=Payment.Status.SUCCESS)),
                    has_review=Exists(Review.objects.filter(reservation=OuterRef("pk")))))
    if user is None or user.role in ("staff", "admin"):
        return qs
    if user.role == "customer":
        return qs.filter(user=user)
    if user.role == "manager":
        return qs.filter(branch_filter(user.branch_id))
    return qs.none()
