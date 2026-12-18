from django.db import transaction

from apps.core.exceptions import ConflictError
from apps.reservations.models import Reservation


def _active(qs):
    return qs.filter(status__in=Reservation.ACTIVE_STATUSES)


@transaction.atomic
def delete_vehicle(vehicle):
    if _active(Reservation.objects.filter(vehicle=vehicle)).exists():
        raise ConflictError("Bu aracın aktif rezervasyonu olduğu için silinemez.")
    vehicle.delete()


@transaction.atomic
def delete_branch(branch):
    from django.db.models import Q

    if _active(Reservation.objects.filter(Q(pickup_branch=branch) | Q(return_branch=branch))).exists():
        raise ConflictError("Bu şubeye bağlı aktif rezervasyonlar olduğu için silinemez.")
    if branch.vehicles.exists():
        raise ConflictError("Bu şubede kayıtlı araçlar var; önce araçları başka şubeye taşıyın.")
    branch.delete()


@transaction.atomic
def delete_category(category):
    if category.vehicles.exists():
        raise ConflictError("Bu kategoriye bağlı araçlar var; kategori silinemez.")
    category.delete()
