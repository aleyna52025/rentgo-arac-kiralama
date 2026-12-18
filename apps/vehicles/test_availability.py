from datetime import date, timedelta

from django.core.cache import cache
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.reservations.models import Reservation
from apps.vehicles.models import Branch, Category, Vehicle

URL = "/api/v1/vehicles/available"
D = date.today()


def day(n):
    return D + timedelta(days=n)


class AvailabilityTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user("c@x.com", "Sup3r-Gizli-1!")
        self.eko = Category.objects.create(name="Eko")
        self.suv = Category.objects.create(name="SUV")
        self.b1 = Branch.objects.create(name="A", city="Ankara", address="x")
        self.b2 = Branch.objects.create(name="B", city="Izmir", address="y")
        self.car = self.mk("34 AAA 111", price=1000, branch=self.b1, category=self.eko)
        self.other = self.mk("34 BBB 222", price=3000, branch=self.b2, category=self.suv, fuel="diesel",
                             transmission="automatic", body_type="suv")

    def mk(self, plate, price=1000, branch=None, category=None, **kw):
        data = dict(brand="M", model=plate, year=2022, plate=plate, transmission="manual", fuel="petrol", seats=5,
                    body_type="sedan", daily_price=price, weekly_price=price * 6, monthly_price=price * 20,
                    category=category or self.eko, branch=branch or self.b1)
        data.update(kw)
        return Vehicle.objects.create(**data)

    def reserve(self, vehicle, s, e, status="approved"):
        return Reservation.objects.create(
            user=self.user, vehicle=vehicle, pickup_branch=vehicle.branch, return_branch=vehicle.branch,
            start_date=day(s), end_date=day(e), total_price=100, status=status)

    def search(self, s, e, **extra):
        q = {"start": day(s).isoformat(), "end": day(e).isoformat(), **extra}
        return self.client.get(URL, q)

    def plates(self, res):
        return sorted(v["plate"] for v in res.data["results"])

    def test_no_reservations_all_available(self):
        r = self.search(5, 8)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(self.plates(r), ["34 AAA 111", "34 BBB 222"])
        self.assertIsNone(r.data["message"])

    def test_overlapping_approved_and_delivered_excluded(self):
        for status in ("approved", "delivered"):
            Reservation.objects.all().delete()
            self.reserve(self.car, 6, 10, status)
            for s, e in [(5, 8), (8, 12), (7, 9), (4, 12)]:
                self.assertEqual(self.plates(self.search(s, e)), ["34 BBB 222"], (status, s, e))

    def test_boundary_days_are_not_conflicts(self):
        self.reserve(self.car, 6, 10)
        self.assertIn("34 AAA 111", self.plates(self.search(2, 6)))
        self.assertIn("34 AAA 111", self.plates(self.search(10, 12)))

    def test_non_blocking_statuses_ignored(self):
        for status in ("pending", "completed", "cancelled"):
            Reservation.objects.all().delete()
            self.reserve(self.car, 6, 10, status)
            self.assertIn("34 AAA 111", self.plates(self.search(6, 10)), status)

    def test_maintenance_excluded(self):
        self.car.status = "maintenance"
        self.car.save()
        self.assertEqual(self.plates(self.search(5, 8)), ["34 BBB 222"])

    def test_filters(self):
        self.assertEqual(self.plates(self.search(5, 8, pickup_branch=self.b2.id)), ["34 BBB 222"])
        self.assertEqual(self.plates(self.search(5, 8, category=self.eko.id)), ["34 AAA 111"])
        self.assertEqual(self.plates(self.search(5, 8, body_type="suv")), ["34 BBB 222"])
        self.assertEqual(self.plates(self.search(5, 8, transmission="automatic")), ["34 BBB 222"])
        self.assertEqual(self.plates(self.search(5, 8, fuel="petrol")), ["34 AAA 111"])
        self.assertEqual(self.plates(self.search(5, 8, min_price=2000)), ["34 BBB 222"])
        self.assertEqual(self.plates(self.search(5, 8, max_price=2000)), ["34 AAA 111"])

    def test_ordering(self):
        r = self.search(5, 8, ordering="-daily_price")
        self.assertEqual([v["plate"] for v in r.data["results"]], ["34 BBB 222", "34 AAA 111"])
        r = self.search(5, 8, ordering="daily_price")
        self.assertEqual([v["plate"] for v in r.data["results"]], ["34 AAA 111", "34 BBB 222"])

    def test_invalid_filter_value_is_400_unified(self):
        r = self.search(5, 8, category="abc")
        self.assertEqual(r.status_code, 400)
        self.assertEqual(r.data["code"], "validation_error")
        self.assertIn("category", r.data["errors"])

    def test_empty_result_has_message(self):
        r = self.search(5, 8, min_price=99999)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["results"], [])
        self.assertEqual(r.data["count"], 0)
        self.assertIn("uygun müsait araç bulunamadı", r.data["message"])

    def test_date_validation(self):
        cases = {
            "missing": ({}, ["start", "end"]),
            "bad_format": ({"start": "10-01-2030", "end": "2030-01-12"}, ["start"]),
            "past": ({"start": day(-1).isoformat(), "end": day(2).isoformat()}, ["start"]),
            "end_before": ({"start": day(5).isoformat(), "end": day(3).isoformat()}, ["end"]),
            "end_equal": ({"start": day(5).isoformat(), "end": day(5).isoformat()}, ["end"]),
            "too_long": ({"start": day(1).isoformat(), "end": day(400).isoformat()}, ["end"]),
        }
        for name, (params, fields) in cases.items():
            r = self.client.get(URL, params)
            self.assertEqual(r.status_code, 400, name)
            for f in fields:
                self.assertIn(f, r.data["errors"], name)

    def test_public_access_and_pagination(self):
        r = self.search(5, 8, page_size=1)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.data["results"]), 1)
        self.assertEqual(r.data["count"], 2)

    def test_single_query_for_availability(self):
        for i in range(5):
            self.mk(f"06 CC {100 + i}")
        self.reserve(self.car, 6, 10)
        with self.assertNumQueries(2):
            self.search(5, 8)

    def test_available_route_not_shadowed_by_detail(self):
        self.assertEqual(self.client.get(f"/api/v1/vehicles/{self.car.id}").status_code, 200)
        self.assertEqual(self.client.get(URL).status_code, 400)
