from datetime import date, timedelta
from decimal import Decimal

from django.db import IntegrityError, transaction
from django.db.models import ProtectedError
from django.test import TestCase

from apps.accounts.models import User
from apps.reservations.models import Reservation
from apps.vehicles.models import Branch, Category, Vehicle


def make_vehicle(**kw):
    cat, _ = Category.objects.get_or_create(name="Test")
    br, _ = Branch.objects.get_or_create(name="Sube", defaults=dict(city="X", address="Y"))
    data = dict(brand="A", model="B", year=2022, plate="34 ABC 123", transmission="manual", fuel="petrol",
                seats=5, body_type="sedan", daily_price=100, weekly_price=600, monthly_price=2000,
                category=cat, branch=br)
    data.update(kw)
    return Vehicle.objects.create(**data)


class ModelConstraintTests(TestCase):
    def test_plate_unique(self):
        make_vehicle()
        with self.assertRaises(IntegrityError), transaction.atomic():
            make_vehicle()

    def test_price_must_be_positive(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            make_vehicle(daily_price=Decimal("0"))

    def test_end_must_be_after_start(self):
        v = make_vehicle()
        u = User.objects.create_user("a@a.com", "x")
        today = date.today()
        with self.assertRaises(IntegrityError), transaction.atomic():
            Reservation.objects.create(user=u, vehicle=v, pickup_branch=v.branch, return_branch=v.branch,
                                       start_date=today, end_date=today, total_price=1)

    def test_vehicle_with_reservation_cannot_be_deleted(self):
        v = make_vehicle()
        u = User.objects.create_user("a@a.com", "x")
        today = date.today()
        Reservation.objects.create(user=u, vehicle=v, pickup_branch=v.branch, return_branch=v.branch,
                                   start_date=today, end_date=today + timedelta(days=2), total_price=200)
        with self.assertRaises(ProtectedError):
            v.delete()
        with self.assertRaises(ProtectedError):
            v.branch.delete()
