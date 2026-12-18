import io
import shutil
import tempfile
from datetime import date, timedelta

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.cache import cache
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.reservations.models import ExtraService, Reservation
from apps.vehicles.models import Branch, Category, Vehicle

PWD = "Sup3r-Gizli-Parola!"
TMP_MEDIA = tempfile.mkdtemp()


def png_bytes(fmt="PNG"):
    buf = io.BytesIO()
    Image.new("RGB", (10, 10), "red").save(buf, fmt)
    return buf.getvalue()


@override_settings(MEDIA_ROOT=TMP_MEDIA)
class VehicleApiTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(TMP_MEDIA, ignore_errors=True)

    def setUp(self):
        cache.clear()
        self.admin = User.objects.create_user("admin@x.com", PWD, role="admin")
        self.staff = User.objects.create_user("staff@x.com", PWD, role="staff")
        self.cust = User.objects.create_user("cust@x.com", PWD)
        self.cat = Category.objects.create(name="Eko")
        self.branch = Branch.objects.create(name="Merkez", city="Ankara", address="x")
        self.branch2 = Branch.objects.create(name="Ikinci", city="Izmir", address="y")
        self.v = Vehicle.objects.create(
            brand="Fiat", model="Egea", year=2022, plate="34 ABC 123", transmission="manual", fuel="diesel",
            seats=5, body_type="sedan", daily_price=1000, weekly_price=6000, monthly_price=20000,
            category=self.cat, branch=self.branch)

    def as_(self, user):
        self.client.force_authenticate(user)

    def payload(self, **over):
        data = dict(brand="Renault", model="Clio", year=2023, plate="06 DEF 456", transmission="manual",
                    fuel="petrol", seats=5, body_type="hatchback", daily_price="900.00", weekly_price="5400.00",
                    monthly_price="18000.00", category_id=self.cat.id, branch_id=self.branch.id)
        data.update(over)
        return data

    def test_public_can_list_and_retrieve(self):
        for url in ("/api/v1/vehicles", f"/api/v1/vehicles/{self.v.id}", "/api/v1/categories", "/api/v1/branches",
                    "/api/v1/extra-services"):
            self.assertEqual(self.client.get(url).status_code, 200, url)

    def test_list_is_paginated_and_nested(self):
        res = self.client.get("/api/v1/vehicles")
        self.assertEqual(res.data["count"], 1)
        self.assertEqual(res.data["results"][0]["category"]["name"], "Eko")

    def test_list_query_count_is_constant(self):
        for i in range(5):
            Vehicle.objects.create(
                brand="B", model="M", year=2022, plate=f"34 AB {100 + i}", transmission="manual", fuel="petrol",
                seats=5, body_type="sedan", daily_price=100, weekly_price=600, monthly_price=2000,
                category=self.cat, branch=self.branch)
        with self.assertNumQueries(2):
            self.client.get("/api/v1/vehicles")

    def test_filter_ordering_search(self):
        Vehicle.objects.create(
            brand="BMW", model="320i", year=2023, plate="34 XY 999", transmission="automatic", fuel="petrol",
            seats=5, body_type="sedan", daily_price=3000, weekly_price=18000, monthly_price=60000,
            category=self.cat, branch=self.branch2)
        r = self.client.get("/api/v1/vehicles?transmission=automatic")
        self.assertEqual([v["brand"] for v in r.data["results"]], ["BMW"])
        r = self.client.get("/api/v1/vehicles?min_price=2000")
        self.assertEqual(r.data["count"], 1)
        r = self.client.get("/api/v1/vehicles?ordering=-daily_price")
        self.assertEqual(r.data["results"][0]["brand"], "BMW")
        r = self.client.get("/api/v1/vehicles?search=egea")
        self.assertEqual(r.data["count"], 1)

    def test_write_requires_admin(self):
        self.assertEqual(self.client.post("/api/v1/vehicles", self.payload(), format="json").status_code, 401)
        for user in (self.cust, self.staff):
            self.as_(user)
            self.assertEqual(self.client.post("/api/v1/vehicles", self.payload(), format="json").status_code, 403)
            self.assertEqual(self.client.delete(f"/api/v1/vehicles/{self.v.id}").status_code, 403)
            self.assertEqual(self.client.post("/api/v1/categories", {"name": "Z"}, format="json").status_code, 403)
            self.assertEqual(self.client.post("/api/v1/branches", {}, format="json").status_code, 403)

    def test_admin_crud_vehicle(self):
        self.as_(self.admin)
        r = self.client.post("/api/v1/vehicles", self.payload(), format="json")
        self.assertEqual(r.status_code, 201, r.data)
        vid = r.data["id"]
        r = self.client.patch(f"/api/v1/vehicles/{vid}", {"status": "maintenance"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["status"], "maintenance")
        self.assertEqual(self.client.delete(f"/api/v1/vehicles/{vid}").status_code, 204)
        self.assertEqual(self.client.get(f"/api/v1/vehicles/{vid}").status_code, 404)

    def test_validation_errors(self):
        self.as_(self.admin)
        cases = {
            "plate": self.payload(plate="34 abc 123"),
            "daily_price": self.payload(daily_price="0"),
            "year": self.payload(year=1950),
            "seats": self.payload(seats=0),
            "weekly_price": self.payload(weekly_price="9000.00"),
        }
        for field, data in cases.items():
            r = self.client.post("/api/v1/vehicles", data, format="json")
            self.assertEqual(r.status_code, 400, field)
            self.assertIn(field, r.data["errors"], field)
        r = self.client.post("/api/v1/vehicles", self.payload(plate="BOZUK"), format="json")
        self.assertIn("plate", r.data["errors"])

    def test_cannot_overpost_id_or_created_at(self):
        self.as_(self.admin)
        r = self.client.post("/api/v1/vehicles", self.payload(id=9999, created_at="2000-01-01T00:00:00Z"),
                             format="json")
        self.assertEqual(r.status_code, 201)
        self.assertNotEqual(r.data["id"], 9999)

    def test_mileage_is_exposed_and_admin_can_set_it(self):
        self.assertEqual(self.client.get(f"/api/v1/vehicles/{self.v.id}").data["mileage"], 0)
        self.as_(self.admin)
        r = self.client.post("/api/v1/vehicles", self.payload(mileage=18400), format="json")
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data["mileage"], 18400)
        r = self.client.patch(f"/api/v1/vehicles/{r.data['id']}", {"mileage": 19000}, format="json")
        self.assertEqual(r.data["mileage"], 19000)
        self.as_(self.cust)
        self.assertEqual(self.client.patch(f"/api/v1/vehicles/{self.v.id}", {"mileage": 5}, format="json").status_code, 403)

    def test_mileage_validation_and_ordering(self):
        self.as_(self.admin)
        for bad in (-1, 1_000_001, "abc"):
            r = self.client.post("/api/v1/vehicles", self.payload(mileage=bad), format="json")
            self.assertEqual(r.status_code, 400, bad)
            self.assertIn("mileage", r.data["errors"], bad)
        Vehicle.objects.filter(pk=self.v.pk).update(mileage=50000)
        r = self.client.post("/api/v1/vehicles", self.payload(mileage=100), format="json")
        order = [v["mileage"] for v in self.client.get("/api/v1/vehicles", {"ordering": "mileage"}).data["results"]]
        self.assertEqual(order, sorted(order))

    def test_image_upload_valid_and_invalid(self):
        self.as_(self.admin)
        good = SimpleUploadedFile("car.png", png_bytes(), content_type="image/png")
        r = self.client.post("/api/v1/vehicles", {**self.payload(), "image": good}, format="multipart")
        self.assertEqual(r.status_code, 201, r.data)
        self.assertTrue(r.data["image"])

        fake = SimpleUploadedFile("car.png", b"bu bir resim degil", content_type="image/png")
        r = self.client.post("/api/v1/vehicles", {**self.payload(plate="06 DEF 457"), "image": fake},
                             format="multipart")
        self.assertEqual(r.status_code, 400)
        self.assertIn("image", r.data["errors"])

        bad_ext = SimpleUploadedFile("car.exe", png_bytes(), content_type="image/png")
        r = self.client.post("/api/v1/vehicles", {**self.payload(plate="06 DEF 458"), "image": bad_ext},
                             format="multipart")
        self.assertEqual(r.status_code, 400)

        big = SimpleUploadedFile("big.png", png_bytes() + b"0" * (5 * 1024 * 1024), content_type="image/png")
        r = self.client.post("/api/v1/vehicles", {**self.payload(plate="06 DEF 459"), "image": big},
                             format="multipart")
        self.assertEqual(r.status_code, 400)

    def _reserve(self, status):
        today = date.today()
        return Reservation.objects.create(
            user=self.cust, vehicle=self.v, pickup_branch=self.branch, return_branch=self.branch2,
            start_date=today, end_date=today + timedelta(days=3), total_price=3000, status=status)

    def test_delete_vehicle_with_active_reservation_conflict(self):
        self._reserve("approved")
        self.as_(self.admin)
        r = self.client.delete(f"/api/v1/vehicles/{self.v.id}")
        self.assertEqual(r.status_code, 409)
        self.assertEqual(r.data["code"], "conflict")
        self.assertIn("aktif rezervasyon", r.data["detail"])

    def test_delete_vehicle_with_history_conflict_via_protect(self):
        self._reserve("completed")
        self.as_(self.admin)
        r = self.client.delete(f"/api/v1/vehicles/{self.v.id}")
        self.assertEqual(r.status_code, 409)
        self.assertEqual(r.data["code"], "protected")

    def test_delete_branch_and_category_conflicts(self):
        self.as_(self.admin)
        self.assertEqual(self.client.delete(f"/api/v1/branches/{self.branch.id}").status_code, 409)
        self.assertEqual(self.client.delete(f"/api/v1/categories/{self.cat.id}").status_code, 409)
        self._reserve("pending")
        r = self.client.delete(f"/api/v1/branches/{self.branch2.id}")
        self.assertEqual(r.status_code, 409)
        self.assertIn("aktif rezervasyon", r.data["detail"])

    def test_delete_unused_branch_and_category_ok(self):
        self.as_(self.admin)
        c = Category.objects.create(name="Bos")
        b = Branch.objects.create(name="Bos", city="X", address="y")
        self.assertEqual(self.client.delete(f"/api/v1/categories/{c.id}").status_code, 204)
        self.assertEqual(self.client.delete(f"/api/v1/branches/{b.id}").status_code, 204)

    def test_category_rules_validation(self):
        self.as_(self.admin)
        r = self.client.post("/api/v1/categories", {"name": "Y", "min_age": 10, "min_license_years": 0}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("min_age", r.data["errors"])

    def test_extra_services_visibility_and_write(self):
        ExtraService.objects.create(name="Aktif", price_per_day=50)
        ExtraService.objects.create(name="Pasif", price_per_day=50, is_active=False)
        self.assertEqual(len(self.client.get("/api/v1/extra-services").data), 1)
        self.as_(self.admin)
        self.assertEqual(len(self.client.get("/api/v1/extra-services").data), 2)
        r = self.client.post("/api/v1/extra-services", {"name": "Yeni", "price_per_day": "0"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.as_(self.cust)
        r = self.client.post("/api/v1/extra-services", {"name": "Yeni", "price_per_day": "10"}, format="json")
        self.assertEqual(r.status_code, 403)

    def test_unknown_url_returns_json_404(self):
        r = self.client.get("/api/v1/yok")
        self.assertEqual(r.status_code, 404)
        self.assertEqual(r.json()["code"], "not_found")
