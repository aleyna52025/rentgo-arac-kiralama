from datetime import date, timedelta

from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.core.models import ContactMessage
from apps.reservations.models import Reservation
from apps.reviews.models import Review
from apps.vehicles.models import Branch, Category, Vehicle


class AdminListsTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.admin = User.objects.create_user("a@x.com", "Sup3r-Gizli-1!", role="admin")
        self.staff = User.objects.create_user("s@x.com", "Sup3r-Gizli-1!", role="staff")
        self.cust = User.objects.create_user("c@x.com", "Sup3r-Gizli-1!", first_name="Cem", last_name="Müşteri",
                                             birth_date=date(1990, 1, 1), license_date=date(2012, 1, 1))
        cat = Category.objects.create(name="Eko")
        br = Branch.objects.create(name="A", city="X", address="y")
        self.car = self.vehicle("34 AAA 111", br, cat, seats=5)
        self.van = self.vehicle("34 VAN 777", br, cat, seats=8, brand="Fiat", model="Doblo")

    def vehicle(self, plate, br, cat, seats, brand="Renault", model="Clio"):
        return Vehicle.objects.create(
            brand=brand, model=model, year=2022, plate=plate, transmission="manual", fuel="petrol", seats=seats,
            body_type="sedan", daily_price=1000, weekly_price=6000, monthly_price=20000, category=cat, branch=br)

    def review(self, rating, comment="Güzel", vehicle=None):
        today = timezone.localdate()
        res = Reservation.objects.create(
            user=self.cust, vehicle=vehicle or self.car, pickup_branch=self.car.branch, return_branch=self.car.branch,
            start_date=today - timedelta(days=9), end_date=today - timedelta(days=5), total_price=1,
            status="completed")
        return Review.objects.create(user=self.cust, vehicle=res.vehicle, reservation=res, rating=rating,
                                     comment=comment)

    def test_contact_messages_admin_only(self):
        ContactMessage.objects.create(name="Ali", email="ali@x.com", subject="Fiyat", message="Hafta sonu fiyatı?")
        ContactMessage.objects.create(name="Veli", email="veli@x.com", subject="İade", message="İade şartları nedir?")
        url = "/api/v1/admin/contact-messages"
        self.assertEqual(self.client.get(url).status_code, 401)
        for u in (self.cust, self.staff):
            self.client.force_authenticate(u)
            self.assertEqual(self.client.get(url).status_code, 403)
        self.client.force_authenticate(self.admin)
        res = self.client.get(url)
        self.assertEqual(res.data["count"], 2)
        self.assertEqual(res.data["results"][0]["name"], "Veli")
        self.assertEqual(self.client.get(url, {"search": "fiyat"}).data["count"], 1)

    def test_contact_message_retrieve_and_delete(self):
        m = ContactMessage.objects.create(name="Ali", email="ali@x.com", subject="S", message="Mesaj gövdesi uzun")
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get(f"/api/v1/admin/contact-messages/{m.id}").data["email"], "ali@x.com")
        self.assertEqual(self.client.delete(f"/api/v1/admin/contact-messages/{m.id}").status_code, 204)
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_contact_messages_are_read_only_except_delete(self):
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.post("/api/v1/admin/contact-messages", {}, format="json").status_code, 405)

    def test_admin_reviews_list_filters_and_access(self):
        self.review(5, "Harika")
        self.review(2, "Kötü", vehicle=self.van)
        url = "/api/v1/admin/reviews"
        self.client.force_authenticate(self.staff)
        self.assertEqual(self.client.get(url).status_code, 403)
        self.client.force_authenticate(self.admin)
        res = self.client.get(url)
        self.assertEqual(res.data["count"], 2)
        first = res.data["results"][0]
        self.assertEqual(set(first), {"id", "user", "vehicle", "reservation", "rating", "comment", "created_at"})
        self.assertEqual(first["user"]["email"], "c@x.com")
        self.assertEqual(self.client.get(url, {"rating": 2}).data["count"], 1)
        self.assertEqual(self.client.get(url, {"search": "VAN"}).data["count"], 1)
        self.assertNotIn("password", self.client.get(url).content.decode())

    def test_admin_reviews_no_n_plus_one_and_delete_works(self):
        for i in range(4):
            self.review(3)
        self.client.force_authenticate(self.admin)
        with self.assertNumQueries(2):
            self.client.get("/api/v1/admin/reviews")
        rid = Review.objects.first().id
        self.assertEqual(self.client.delete(f"/api/v1/reviews/{rid}").status_code, 204)

    def test_seat_filters_and_ordering(self):
        urls = ("/api/v1/vehicles", "/api/v1/vehicles/available")
        extra = {"start": (date.today() + timedelta(days=3)).isoformat(),
                 "end": (date.today() + timedelta(days=5)).isoformat()}
        for url in urls:
            ids = lambda params: [v["plate"] for v in self.client.get(url, {**extra, **params}).data["results"]]
            self.assertEqual(ids({"min_seats": 7}), ["34 VAN 777"])
            self.assertEqual(ids({"seats": 5}), ["34 AAA 111"])
            self.assertEqual(len(ids({"min_seats": 5})), 2)
            self.assertEqual(ids({"ordering": "-seats"})[0], "34 VAN 777")
        bad = self.client.get("/api/v1/vehicles", {"min_seats": "abc"})
        self.assertEqual(bad.status_code, 400)
        self.assertEqual(bad.data["code"], "validation_error")
