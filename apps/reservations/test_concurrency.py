import threading
from datetime import date, timedelta

from django.db import connection, connections
from django.test import TransactionTestCase, skipUnlessDBFeature
from django.utils import timezone

from apps.accounts.models import User
from apps.core.exceptions import ConflictError
from apps.reservations import services
from apps.reservations.models import Reservation
from apps.vehicles.models import Branch, Category, Vehicle

ROUNDS = 8


@skipUnlessDBFeature("has_select_for_update")
class DoubleBookingRaceTests(TransactionTestCase):
    def setUp(self):
        user = User.objects.create_user("c@x.com", "Sup3r-Gizli-1!", birth_date=date(1990, 1, 1),
                                        license_date=date(2012, 1, 1))
        cat = Category.objects.create(name="Eko")
        self.branch = Branch.objects.create(name="A", city="X", address="y")
        self.car = Vehicle.objects.create(
            brand="Fiat", model="Egea", year=2022, plate="34 AAA 111", transmission="manual", fuel="petrol",
            seats=5, body_type="sedan", daily_price=1000, weekly_price=6000, monthly_price=20000,
            category=cat, branch=self.branch)
        self.user = user

    def pending(self, start, end):
        today = timezone.localdate()
        return Reservation.objects.create(
            user=self.user, vehicle=self.car, pickup_branch=self.branch, return_branch=self.branch,
            start_date=today + timedelta(days=start), end_date=today + timedelta(days=end), total_price=3000)

    def test_only_one_of_two_concurrent_approvals_wins(self):
        for _ in range(ROUNDS):
            Reservation.objects.all().delete()
            a, b = self.pending(5, 9), self.pending(7, 11)
            barrier = threading.Barrier(2)
            results = []

            def worker(pk):
                try:
                    barrier.wait()
                    services.approve(pk)
                    results.append("ok")
                except ConflictError:
                    results.append("conflict")
                finally:
                    connections.close_all()

            threads = [threading.Thread(target=worker, args=(r.pk,)) for r in (a, b)]
            [t.start() for t in threads]
            [t.join() for t in threads]

            self.assertEqual(sorted(results), ["conflict", "ok"], results)
            self.assertEqual(Reservation.objects.filter(status="approved").count(), 1)
