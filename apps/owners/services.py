import os
from decimal import ROUND_HALF_UP, Decimal

from django.conf import settings
from django.core.files.base import ContentFile
from django.db import transaction
from django.db.models import Value
from django.db.models.functions import Replace, Upper
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.core.exceptions import ConflictError
from apps.vehicles.models import Vehicle

from .models import VehicleApplication

STATUS = VehicleApplication.Status
CENT = Decimal("0.01")


def current_commission_rate():
    return Decimal(str(settings.OWNER_COMMISSION_RATE)).quantize(CENT)


def commission_split(amount, rate):
    amount = Decimal(amount)
    commission = (amount * Decimal(rate) / 100).quantize(CENT, rounding=ROUND_HALF_UP)
    return commission, amount - commission


def _compact(plate):
    return "".join(plate.upper().split())


def _plate_in_fleet(plate):
    return (Vehicle.objects.annotate(p=Replace(Upper("plate"), Value(" "), Value("")))
            .filter(p=_compact(plate)).exists())


def _assert_plate_free(plate, exclude_id=None):
    if _plate_in_fleet(plate):
        raise ValidationError({"plate": ["Bu plakalı araç zaten RentGo filosunda kayıtlı."]})
    open_apps = VehicleApplication.objects.filter(status__in=VehicleApplication.OPEN_STATUSES)
    if exclude_id:
        open_apps = open_apps.exclude(pk=exclude_id)
    if any(_compact(p) == _compact(plate) for p in open_apps.values_list("plate", flat=True)):
        raise ValidationError({"plate": ["Bu plaka için incelemede veya onaylı bir başvuru zaten var."]})


@transaction.atomic
def submit_application(owner, data):
    _assert_plate_free(data["plate"])
    return VehicleApplication.objects.create(owner=owner, commission_rate=current_commission_rate(), **data)


def _lock(application_id):
    return VehicleApplication.objects.select_for_update().get(pk=application_id)


def _not_pending(app, action):
    return ConflictError(f"'{app.get_status_display()}' durumundaki başvuru {action}namaz.", code="invalid_transition")


@transaction.atomic
def withdraw(application_id):
    app = _lock(application_id)
    if app.status != STATUS.PENDING:
        raise _not_pending(app, "geri çeki")
    app.status = STATUS.WITHDRAWN
    app.save(update_fields=["status", "updated_at"])
    return app


@transaction.atomic
def approve(application_id, reviewer, note=""):
    app = _lock(application_id)
    if app.status != STATUS.PENDING:
        raise _not_pending(app, "onayla")
    if _plate_in_fleet(app.plate):
        raise ConflictError("Bu plakalı araç zaten filoda kayıtlı.", code="plate_in_fleet")

    daily = app.daily_price
    vehicle = Vehicle(
        brand=app.brand, model=app.model, year=app.year, plate=app.plate, transmission=app.transmission,
        fuel=app.fuel, seats=app.seats, body_type=app.body_type, mileage=app.mileage,
        daily_price=daily, weekly_price=(daily * 6).quantize(CENT), monthly_price=(daily * 22).quantize(CENT),
        category_id=app.category_id, branch_id=app.branch_id, status=Vehicle.Status.AVAILABLE,
    )
    with app.photo.open("rb") as f:
        vehicle.image.save(os.path.basename(app.photo.name), ContentFile(f.read()), save=False)
    vehicle.save()

    app.status, app.vehicle = STATUS.APPROVED, vehicle
    app.review_note, app.reviewed_by, app.reviewed_at = note, reviewer, timezone.now()
    app.save(update_fields=["status", "vehicle", "review_note", "reviewed_by", "reviewed_at", "updated_at"])
    return app


@transaction.atomic
def reject(application_id, reviewer, reason):
    app = _lock(application_id)
    if app.status != STATUS.PENDING:
        raise _not_pending(app, "reddedil")
    app.status = STATUS.REJECTED
    app.review_note, app.reviewed_by, app.reviewed_at = reason, reviewer, timezone.now()
    app.save(update_fields=["status", "review_note", "reviewed_by", "reviewed_at", "updated_at"])
    return app
