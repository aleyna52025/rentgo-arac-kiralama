from django.db import transaction
from rest_framework.exceptions import PermissionDenied

from apps.core.exceptions import ConflictError
from apps.reservations.models import Reservation

from .models import Review


@transaction.atomic
def create_review(user, vehicle, rating, comment=""):
    completed = (Reservation.objects.select_for_update(of=("self",))
                 .filter(user=user, vehicle=vehicle, status=Reservation.Status.COMPLETED)
                 .order_by("end_date"))
    if not completed.exists():
        raise PermissionDenied("Yalnızca bu aracı kiralayıp teslim etmiş müşteriler yorum yapabilir.")
    reservation = completed.filter(review__isnull=True).first()
    if reservation is None:
        raise ConflictError("Tamamlanan tüm kiralamalarınız için zaten yorum yaptınız.", code="already_reviewed")
    return Review.objects.create(user=user, vehicle=vehicle, reservation=reservation, rating=rating,
                                 comment=comment)
