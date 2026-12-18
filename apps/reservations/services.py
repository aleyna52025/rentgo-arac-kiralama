import uuid
from dataclasses import dataclass, field
from datetime import timedelta
from decimal import Decimal

from django.db import transaction
from django.db.models import F
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.core.exceptions import ConflictError
from apps.core.utils import years_between
from apps.vehicles.models import Vehicle
from apps.vehicles.selectors import overlapping_reservations

from . import pricing
from .models import Coupon, Payment, Reservation, ReservationExtra, ReservationPhoto

MAX_RENTAL_DAYS = 365
STATUS = Reservation.Status

STATUS_LABELS = dict(Reservation.Status.choices)


def _fail(field_name, message):
    raise ValidationError({field_name: [message]})


def get_valid_coupon(code, for_update=False):
    qs = Coupon.objects.select_for_update() if for_update else Coupon.objects
    coupon = qs.filter(code=str(code).strip().upper()).first()
    if coupon is None:
        _fail("coupon_code", "Kupon kodu geçersiz.")
    today = timezone.localdate()
    if not coupon.is_active:
        _fail("coupon_code", "Bu kupon aktif değil.")
    if not coupon.valid_from <= today <= coupon.valid_to:
        _fail("coupon_code", "Bu kuponun geçerlilik süresi dolmuş veya henüz başlamamış.")
    if coupon.usage_limit is not None and coupon.used_count >= coupon.usage_limit:
        _fail("coupon_code", "Bu kuponun kullanım limiti dolmuş.")
    return coupon


def _consume_coupon(coupon):
    Coupon.objects.filter(pk=coupon.pk).update(used_count=F("used_count") + 1)


def _release_coupon(coupon):
    if coupon:
        Coupon.objects.filter(pk=coupon.pk, used_count__gt=0).update(used_count=F("used_count") - 1)


@dataclass
class Quote:
    days: int
    base_price: Decimal
    extras_price: Decimal
    subtotal: Decimal
    discount_amount: Decimal
    total_price: Decimal
    breakdown: list
    extra_lines: list = field(default_factory=list)
    coupon: Coupon = None


def assert_driver_eligible(user, vehicle, start):
    if not user.birth_date or not user.license_date:
        raise ValidationError({"non_field_errors": ["Rezervasyon için profilinizde doğum ve ehliyet tarihi olmalıdır."]})
    category = vehicle.category
    age = years_between(user.birth_date, start)
    if age < category.min_age:
        raise ValidationError({"non_field_errors": [
            f"'{category.name}' kategorisi için en az {category.min_age} yaşında olmalısınız."]})
    license_years = years_between(user.license_date, start)
    if license_years < category.min_license_years:
        raise ValidationError({"non_field_errors": [
            f"'{category.name}' kategorisi için ehliyetiniz en az {category.min_license_years} yıllık olmalıdır."]})


def assert_vehicle_free(vehicle, start, end, exclude_id=None):
    qs = overlapping_reservations(start, end).filter(vehicle=vehicle)
    if exclude_id:
        qs = qs.exclude(pk=exclude_id)
    if qs.exists():
        raise ConflictError("Araç seçilen tarihlerde müsait değil.", code="vehicle_unavailable")


def build_quote(*, user, vehicle, pickup_branch, return_branch, start_date, end_date, extras, coupon,
                exclude_reservation_id=None, check_pickup=True):
    today = timezone.localdate()
    if start_date < today:
        _fail("start_date", "Başlangıç tarihi geçmişte olamaz.")
    if end_date <= start_date:
        _fail("end_date", "Bitiş tarihi başlangıç tarihinden sonra olmalıdır.")
    days = (end_date - start_date).days
    if days > MAX_RENTAL_DAYS:
        _fail("end_date", f"Kiralama süresi en fazla {MAX_RENTAL_DAYS} gün olabilir.")
    if vehicle.status == Vehicle.Status.MAINTENANCE:
        raise ConflictError("Araç şu anda bakımda olduğu için kiralanamaz.", code="vehicle_unavailable")
    if check_pickup and pickup_branch.pk != vehicle.branch_id:
        _fail("pickup_branch", "Araç seçilen alış şubesinde bulunmuyor.")
    assert_driver_eligible(user, vehicle, start_date)
    assert_vehicle_free(vehicle, start_date, end_date, exclude_reservation_id)

    base, breakdown = pricing.cheapest_base_price(days, vehicle.daily_price, vehicle.weekly_price,
                                                  vehicle.monthly_price)
    lines, extras_total = [], Decimal("0.00")
    for item in extras:
        service, qty = item["extra_service"], item.get("quantity", 1)
        unit = service.price_per_day
        line_total = pricing.money(unit * qty * days)
        extras_total += line_total
        lines.append({"extra_service": service, "quantity": qty, "unit_price": unit, "line_total": line_total})
    subtotal = base + extras_total
    discount = pricing.discount_for(coupon, subtotal)
    return Quote(days=days, base_price=base, extras_price=extras_total, subtotal=subtotal,
                 discount_amount=discount, total_price=subtotal - discount, breakdown=breakdown,
                 extra_lines=lines, coupon=coupon)


def _resolve_inputs(data):
    vehicle = data["vehicle"]
    pickup = data.get("pickup_branch") or vehicle.branch
    return vehicle, pickup, data.get("return_branch") or pickup


def preview_quote(user, data):
    vehicle, pickup, ret = _resolve_inputs(data)
    coupon = get_valid_coupon(data["coupon_code"]) if data.get("coupon_code") else None
    return build_quote(user=user, vehicle=vehicle, pickup_branch=pickup, return_branch=ret,
                       start_date=data["start_date"], end_date=data["end_date"],
                       extras=data.get("extras", []), coupon=coupon)


def _save_extras(reservation, lines):
    ReservationExtra.objects.filter(reservation=reservation).delete()
    ReservationExtra.objects.bulk_create([
        ReservationExtra(reservation=reservation, extra_service=l["extra_service"], quantity=l["quantity"],
                         unit_price=l["unit_price"]) for l in lines])


@transaction.atomic
def create_reservation(user, data):
    vehicle = Vehicle.objects.select_for_update().get(pk=data["vehicle"].pk)
    _, pickup, ret = _resolve_inputs({**data, "vehicle": vehicle})
    coupon = get_valid_coupon(data["coupon_code"], for_update=True) if data.get("coupon_code") else None
    quote = build_quote(user=user, vehicle=vehicle, pickup_branch=pickup, return_branch=ret,
                        start_date=data["start_date"], end_date=data["end_date"],
                        extras=data.get("extras", []), coupon=coupon)
    reservation = Reservation.objects.create(
        user=user, vehicle=vehicle, pickup_branch=pickup, return_branch=ret,
        start_date=data["start_date"], end_date=data["end_date"], coupon=coupon,
        base_price=quote.base_price, extras_price=quote.extras_price, discount_amount=quote.discount_amount,
        total_price=quote.total_price, status=STATUS.PENDING)
    _save_extras(reservation, quote.extra_lines)
    if coupon:
        _consume_coupon(coupon)
    return reservation


@transaction.atomic
def update_reservation(reservation_id, data):
    r = Reservation.objects.select_for_update(of=("self",)).select_related("user", "coupon").get(pk=reservation_id)
    if r.status != STATUS.PENDING:
        raise ConflictError("Yalnızca 'Beklemede' durumundaki rezervasyon değiştirilebilir.",
                            code="invalid_transition")
    vehicle = Vehicle.objects.select_for_update().get(pk=r.vehicle_id)

    old_coupon = r.coupon
    if "coupon_code" in data:
        code = data["coupon_code"]
        coupon = get_valid_coupon(code, for_update=True) if code else None
        if coupon and old_coupon and coupon.pk == old_coupon.pk:
            coupon = old_coupon
    else:
        coupon = old_coupon

    if "extras" in data:
        extras = data["extras"]
    else:
        extras = [{"extra_service": e.extra_service, "quantity": e.quantity}
                  for e in r.reservation_extras.select_related("extra_service")]

    return_branch = data.get("return_branch", r.return_branch)
    quote = build_quote(user=r.user, vehicle=vehicle, pickup_branch=r.pickup_branch, return_branch=return_branch,
                        start_date=data.get("start_date", r.start_date), end_date=data.get("end_date", r.end_date),
                        extras=extras, coupon=coupon, exclude_reservation_id=r.pk, check_pickup=False)

    r.start_date = data.get("start_date", r.start_date)
    r.end_date = data.get("end_date", r.end_date)
    r.return_branch = return_branch
    r.coupon = coupon
    r.base_price, r.extras_price = quote.base_price, quote.extras_price
    r.discount_amount, r.total_price = quote.discount_amount, quote.total_price
    r.save()
    _save_extras(r, quote.extra_lines)

    if (old_coupon.pk if old_coupon else None) != (coupon.pk if coupon else None):
        _release_coupon(old_coupon)
        if coupon:
            _consume_coupon(coupon)
    return r


def _transition_error(r, action_label):
    return ConflictError(
        f"'{STATUS_LABELS[r.status]}' durumundaki rezervasyon için '{action_label}' işlemi yapılamaz.",
        code="invalid_transition")


def _lock(reservation_id):
    return Reservation.objects.select_for_update(of=("self",)).select_related("vehicle", "coupon").get(pk=reservation_id)


@transaction.atomic
def approve(reservation_id):
    r = _lock(reservation_id)
    if r.status != STATUS.PENDING:
        raise _transition_error(r, "onayla")
    vehicle = Vehicle.objects.select_for_update().get(pk=r.vehicle_id)
    if vehicle.status == Vehicle.Status.MAINTENANCE:
        raise ConflictError("Araç bakımda olduğu için rezervasyon onaylanamaz.", code="vehicle_unavailable")
    assert_vehicle_free(vehicle, r.start_date, r.end_date, exclude_id=r.pk)
    r.status = STATUS.APPROVED
    r.save(update_fields=["status", "updated_at"])
    return r


@transaction.atomic
def reject(reservation_id, reason=""):
    r = _lock(reservation_id)
    if r.status != STATUS.PENDING:
        raise _transition_error(r, "reddet")
    r.status = STATUS.CANCELLED
    r.reject_reason = reason
    r.save(update_fields=["status", "reject_reason", "updated_at"])
    _release_coupon(r.coupon)
    return r


@transaction.atomic
def cancel(reservation_id):
    r = _lock(reservation_id)
    if r.status not in (STATUS.PENDING, STATUS.APPROVED):
        raise _transition_error(r, "iptal et")
    r.status = STATUS.CANCELLED
    r.save(update_fields=["status", "updated_at"])
    _release_coupon(r.coupon)
    return r


MAX_PHOTOS = 8


def _require_photos(photos, stage_label):
    if not photos:
        raise ValidationError({"photos": [f"{stage_label} için aracın en az bir fotoğrafını ekleyin."]})
    if len(photos) > MAX_PHOTOS:
        raise ValidationError({"photos": [f"En fazla {MAX_PHOTOS} fotoğraf yüklenebilir."]})


def _save_photos(reservation, photos, stage, by):
    ReservationPhoto.objects.bulk_create(
        [ReservationPhoto(reservation=reservation, stage=stage, image=f, uploaded_by=by) for f in photos])


@transaction.atomic
def deliver(reservation_id, photos=(), by=None):
    r = _lock(reservation_id)
    if r.status != STATUS.APPROVED:
        raise _transition_error(r, "teslim et")
    if r.start_date > timezone.localdate():
        raise ConflictError("Teslim tarihi henüz gelmedi.", code="invalid_transition")
    vehicle = Vehicle.objects.select_for_update().get(pk=r.vehicle_id)
    if vehicle.status != Vehicle.Status.AVAILABLE:
        raise ConflictError("Araç şu anda müsait değil (kirada veya bakımda).", code="vehicle_unavailable")
    _require_photos(photos, "Teslim")
    vehicle.status = Vehicle.Status.RENTED
    vehicle.save(update_fields=["status"])
    r.status = STATUS.DELIVERED
    r.save(update_fields=["status", "updated_at"])
    _save_photos(r, photos, ReservationPhoto.Stage.DELIVERY, by)
    return r


@transaction.atomic
def complete_return(reservation_id, return_km, damage_note="", photos=(), by=None):
    r = _lock(reservation_id)
    if r.status != STATUS.DELIVERED:
        raise _transition_error(r, "iade al")
    vehicle = Vehicle.objects.select_for_update().get(pk=r.vehicle_id)
    if return_km < vehicle.mileage:
        tr_km = f"{vehicle.mileage:,}".replace(",", ".")
        raise ValidationError({"return_km": [f"Dönüş kilometresi aracın kayıtlı kilometresinden ({tr_km} km) küçük olamaz."]})
    _require_photos(photos, "İade")
    vehicle.status = Vehicle.Status.AVAILABLE
    vehicle.branch_id = r.return_branch_id
    vehicle.mileage = return_km
    vehicle.save(update_fields=["status", "branch", "mileage"])
    r.status = STATUS.COMPLETED
    r.return_km, r.damage_note = return_km, damage_note
    r.save(update_fields=["status", "return_km", "damage_note", "updated_at"])
    _save_photos(r, photos, ReservationPhoto.Stage.RETURN, by)
    return r


DECLINE_SUFFIX = "0002"


@transaction.atomic
def pay(user, reservation_id, data):
    r = _lock(reservation_id)
    if r.user_id != user.id:
        raise PermissionDenied("Yalnızca rezervasyon sahibi ödeme yapabilir.")
    if r.status == STATUS.CANCELLED:
        raise ConflictError("İptal edilmiş rezervasyon için ödeme yapılamaz.", code="invalid_transition")
    if r.payments.filter(status=Payment.Status.SUCCESS).exists():
        raise ConflictError("Bu rezervasyon için ödeme zaten yapılmış.", code="already_paid")

    method = data["method"]
    last4 = data.get("card_number", "")[-4:] if method == Payment.Method.CARD else ""
    declined = method == Payment.Method.CARD and last4 == DECLINE_SUFFIX
    payment = Payment.objects.create(
        reservation=r, amount=r.total_price, method=method, card_last4=last4,
        status=Payment.Status.FAILED if declined else Payment.Status.SUCCESS,
        transaction_ref=f"RG-{uuid.uuid4().hex[:20].upper()}")
    return payment
