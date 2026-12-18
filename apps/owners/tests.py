from datetime import date, timedelta
from decimal import Decimal

from django.core.cache import cache
from django.test import SimpleTestCase, override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.core.test_files import image_file, temp_media
from apps.reservations.models import Reservation
from apps.vehicles.models import Branch, Category, Vehicle

from .models import VehicleApplication
from .services import commission_split

PWD = "Sup3r-Gizli-Parola!"
TODAY = timezone.localdate()
APPS = "/api/v1/owner/applications"
MGR = "/api/v1/manager/vehicle-applications"


class CommissionSplitTests(SimpleTestCase):
    def test_split_adds_up_and_rounds_commission(self):
        self.assertEqual(commission_split(Decimal("6000"), Decimal("20")), (Decimal("1200.00"), Decimal("4800.00")))
        commission, net = commission_split(Decimal("1999.99"), Decimal("17.5"))
        self.assertEqual(commission, Decimal("350.00"))
        self.assertEqual(commission + net, Decimal("1999.99"))


class OwnerRegisterTests(APITestCase):
    def setUp(self):
        cache.clear()

    def payload(self, **extra):
        return {"email": "Sahip@X.com", "password": PWD, "password2": PWD, "first_name": "Deniz",
                "last_name": "Aksoy", "phone": "0532 123 45 67", **extra}

    def test_register_creates_owner_without_license_fields(self):
        r = self.client.post("/api/v1/auth/register-owner", self.payload(role="admin"), format="json")
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data["role"], "owner")
        user = User.objects.get(email="sahip@x.com")
        self.assertEqual((user.role, user.is_staff, user.birth_date, user.email_verified),
                         ("owner", False, None, False))
        user.email_verified = True
        user.save(update_fields=["email_verified"])
        login = self.client.post("/api/v1/auth/login", {"email": "sahip@x.com", "password": PWD}, format="json")
        self.assertEqual(login.status_code, 202)
        self.assertTrue(login.data["code_required"])

    def test_phone_required_and_validated(self):
        r = self.client.post("/api/v1/auth/register-owner", self.payload(phone="123"), format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("phone", r.data["errors"])
        r = self.client.post("/api/v1/auth/register-owner", self.payload(phone=""), format="json")
        self.assertEqual(r.status_code, 400)

    def test_commission_is_public(self):
        self.assertEqual(self.client.get("/api/v1/owner/commission").data["commission_rate"], "20.00")


@temp_media
class OwnerFlowBase(APITestCase):
    def setUp(self):
        cache.clear()
        self.b1 = Branch.objects.create(name="Kadıköy", city="İstanbul", address="x")
        self.b2 = Branch.objects.create(name="Esenboğa", city="Ankara", address="y")
        self.cat = Category.objects.create(name="Konfor", min_age=18, min_license_years=0)
        mk = User.objects.create_user
        self.owner = mk("sahip@x.com", PWD, role="owner", first_name="Deniz", last_name="Aksoy", phone="05321234567")
        self.owner2 = mk("sahip2@x.com", PWD, role="owner")
        self.customer = mk("cust@x.com", PWD, first_name="Cem", last_name="Müşteri",
                           birth_date=date(1990, 1, 1), license_date=date(2010, 1, 1))
        self.m1 = mk("m1@x.com", PWD, role="manager", branch=self.b1)
        self.m2 = mk("m2@x.com", PWD, role="manager", branch=self.b2)
        self.admin = mk("admin@x.com", PWD, role="admin")
        self.staff = mk("staff@x.com", PWD, role="staff")

    def as_(self, user):
        self.client.force_authenticate(user)

    def form(self, **extra):
        return {"branch": self.b1.id, "category": self.cat.id, "brand": "Volkswagen", "model": "Golf", "year": 2021,
                "plate": "34 xyz 77", "transmission": "automatic", "fuel": "petrol", "seats": 5,
                "body_type": "hatchback", "mileage": 42000, "daily_price": "2500", "note": "Garajda duruyor",
                "photo": image_file("golf.png"), **extra}

    def apply(self, user=None, **extra):
        self.as_(user or self.owner)
        return self.client.post(APPS, self.form(**extra), format="multipart")


class ApplicationTests(OwnerFlowBase):
    def test_owner_submits_application(self):
        r = self.apply()
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual((r.data["status"], r.data["plate"], r.data["branch"]["id"]), ("pending", "34 XYZ 77", self.b1.id))
        self.assertEqual(r.data["commission_rate"], "20.00")
        self.assertEqual(r.data["commission_amount"], "500.00")
        self.assertEqual(r.data["owner_daily_earning"], "2000.00")
        self.assertIsNone(r.data["owner"])
        self.assertTrue(r.data["photo"].startswith("http://testserver/media/applications/"))
        app = VehicleApplication.objects.get()
        self.assertEqual((app.owner, app.commission_rate), (self.owner, Decimal("20.00")))

    @override_settings(OWNER_COMMISSION_RATE=15)
    def test_commission_rate_is_snapshot_at_application_time(self):
        self.apply()
        self.assertEqual(VehicleApplication.objects.get().commission_rate, Decimal("15.00"))

    def test_validation(self):
        r = self.apply(photo="", plate="ABC", daily_price="10", year=1980, seats=1)
        self.assertEqual(r.status_code, 400)
        for f in ("photo", "plate", "daily_price", "year", "seats"):
            self.assertIn(f, r.data["errors"], f)
        self.assertFalse(VehicleApplication.objects.exists())

    def test_plate_already_in_fleet_is_rejected(self):
        Vehicle.objects.create(brand="Fiat", model="Egea", year=2023, plate="34XYZ77", transmission="manual",
                               fuel="diesel", seats=5, body_type="sedan", daily_price=1, weekly_price=1,
                               monthly_price=1, category=self.cat, branch=self.b1)
        r = self.apply()
        self.assertEqual(r.status_code, 400)
        self.assertIn("filosunda", r.data["errors"]["plate"][0])

    def test_one_open_application_per_plate(self):
        self.assertEqual(self.apply().status_code, 201)
        r = self.apply(user=self.owner2, plate="34 XYZ 77")
        self.assertEqual(r.status_code, 400)
        self.assertIn("plate", r.data["errors"])

    def test_owner_sees_only_own_applications(self):
        mine = self.apply().data["id"]
        self.apply(user=self.owner2, plate="06 AB 123")
        self.as_(self.owner)
        r = self.client.get(APPS)
        self.assertEqual([a["id"] for a in r.data["results"]], [mine])
        other = VehicleApplication.objects.exclude(pk=mine).get().pk
        self.assertEqual(self.client.get(f"{APPS}/{other}").status_code, 404)

    def test_withdraw_only_while_pending(self):
        app_id = self.apply().data["id"]
        r = self.client.post(f"{APPS}/{app_id}/withdraw")
        self.assertEqual(r.data["status"], "withdrawn")
        self.assertEqual(self.client.post(f"{APPS}/{app_id}/withdraw").status_code, 409)
        self.assertEqual(self.apply().status_code, 201)
        self.as_(self.m1)
        self.assertEqual(self.client.post(f"{MGR}/{app_id}/approve").status_code, 409)


class ReviewTests(OwnerFlowBase):
    def test_manager_sees_only_own_branch_with_owner_contact(self):
        a1 = self.apply().data["id"]
        a2 = self.apply(user=self.owner2, plate="06 AB 123", branch=self.b2.id).data["id"]
        self.as_(self.m1)
        r = self.client.get(MGR)
        self.assertEqual([a["id"] for a in r.data["results"]], [a1])
        self.assertEqual(r.data["results"][0]["owner"]["phone"], "05321234567")
        self.assertEqual(self.client.get(f"{MGR}/{a2}").status_code, 404)
        self.assertEqual(self.client.post(f"{MGR}/{a2}/approve").status_code, 404)
        self.as_(self.admin)
        self.assertEqual(self.client.get(MGR).data["count"], 2)

    def test_approve_adds_vehicle_to_fleet(self):
        app_id = self.apply().data["id"]
        self.as_(self.m1)
        r = self.client.post(f"{MGR}/{app_id}/approve", {"note": "Ekspertiz temiz"}, format="json")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual((r.data["status"], r.data["review_note"]), ("approved", "Ekspertiz temiz"))
        v = Vehicle.objects.get(plate="34 XYZ 77")
        self.assertEqual((v.branch, v.category, v.status, v.mileage), (self.b1, self.cat, "available", 42000))
        self.assertEqual((v.daily_price, v.weekly_price, v.monthly_price),
                         (Decimal("2500.00"), Decimal("15000.00"), Decimal("55000.00")))
        self.assertTrue(v.image.name.startswith("vehicles/"))
        app = VehicleApplication.objects.get(pk=app_id)
        self.assertEqual((app.vehicle, app.reviewed_by), (v, self.m1))
        self.assertIsNotNone(app.reviewed_at)
        self.assertEqual(r.data["vehicle"]["id"], v.id)
        self.client.force_authenticate(None)
        self.assertIn(v.id, [x["id"] for x in self.client.get("/api/v1/vehicles?page_size=50").data["results"]])
        self.as_(self.m1)
        self.assertEqual(self.client.post(f"{MGR}/{app_id}/approve").status_code, 409)

    def test_reject_requires_reason_and_owner_sees_it(self):
        app_id = self.apply().data["id"]
        self.as_(self.m1)
        r = self.client.post(f"{MGR}/{app_id}/reject", {"reason": ""}, format="json")
        self.assertEqual(r.status_code, 400)
        r = self.client.post(f"{MGR}/{app_id}/reject", {"reason": "Araç 10 yaşından büyük olmamalı"}, format="json")
        self.assertEqual(r.data["status"], "rejected")
        self.assertFalse(Vehicle.objects.filter(plate="34 XYZ 77").exists())
        self.as_(self.owner)
        self.assertEqual(self.client.get(f"{APPS}/{app_id}").data["review_note"], "Araç 10 yaşından büyük olmamalı")

    def test_manager_summary_counts_pending_applications(self):
        self.apply()
        self.apply(user=self.owner2, plate="06 AB 123", branch=self.b2.id)
        self.as_(self.m1)
        self.assertEqual(self.client.get("/api/v1/manager/dashboard").data["pending_vehicle_applications"], 1)


class PermissionTests(OwnerFlowBase):
    def test_role_boundaries(self):
        self.as_(self.customer)
        self.assertEqual(self.client.post(APPS, self.form(), format="multipart").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/owner/summary").status_code, 403)
        self.assertEqual(self.client.get(MGR).status_code, 403)
        self.as_(self.staff)
        self.assertEqual(self.client.get(MGR).status_code, 403)
        self.as_(self.owner)
        self.assertEqual(self.client.get(MGR).status_code, 403)
        self.assertEqual(self.client.get("/api/v1/manager/reservations").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/admin/users").status_code, 403)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(APPS).status_code, 401)

    def test_owner_cannot_see_or_book_reservations(self):
        car = Vehicle.objects.create(brand="Fiat", model="Egea", year=2023, plate="34 A 1", transmission="manual",
                                     fuel="diesel", seats=5, body_type="sedan", daily_price=1000, weekly_price=6000,
                                     monthly_price=20000, category=self.cat, branch=self.b1)
        Reservation.objects.create(user=self.customer, vehicle=car, pickup_branch=self.b1, return_branch=self.b1,
                                   start_date=TODAY + timedelta(days=2), end_date=TODAY + timedelta(days=4),
                                   base_price=2000, total_price=2000)
        self.as_(self.owner)
        self.assertEqual(self.client.get("/api/v1/reservations").data["count"], 0)
        r = self.client.post("/api/v1/reservations", {"vehicle": car.id, "pickup_branch": self.b1.id,
                                                      "return_branch": self.b1.id,
                                                      "start_date": str(TODAY + timedelta(days=10)),
                                                      "end_date": str(TODAY + timedelta(days=12))}, format="json")
        self.assertEqual(r.status_code, 403)


class EarningsTests(OwnerFlowBase):
    def setUp(self):
        super().setUp()
        app_id = self.apply(daily_price="3000").data["id"]
        self.as_(self.m1)
        self.client.post(f"{MGR}/{app_id}/approve")
        self.car = Vehicle.objects.get(plate="34 XYZ 77")

    def rent(self, status, start, days=2, base="6000"):
        return Reservation.objects.create(
            user=self.customer, vehicle=self.car, pickup_branch=self.b1, return_branch=self.b1, status=status,
            start_date=TODAY + timedelta(days=start), end_date=TODAY + timedelta(days=start + days),
            base_price=Decimal(base), extras_price=Decimal("400"), total_price=Decimal(base) + 400)

    def test_rentals_and_summary(self):
        self.rent("completed", -10)
        self.rent("completed", -6, base="3000")
        self.rent("delivered", -1)
        self.rent("approved", 5)
        self.rent("pending", 9)
        self.rent("cancelled", 12)
        self.as_(self.owner)

        rentals = self.client.get("/api/v1/owner/rentals").data
        self.assertEqual(rentals["count"], 4)
        first = rentals["results"][-1]
        self.assertEqual((first["rental_fee"], first["commission"], first["owner_earning"]),
                         ("6000.00", "1200.00", "4800.00"))
        self.assertNotIn("user", first)

        s = self.client.get("/api/v1/owner/summary").data
        self.assertEqual(s["completed_rentals"], 2)
        self.assertEqual((s["active_rentals"], s["upcoming_rentals"]), (1, 1))
        self.assertEqual(s["gross_revenue"], "9000.00")
        self.assertEqual(s["commission_total"], "1800.00")
        self.assertEqual(s["net_earnings"], "7200.00")
        self.assertEqual(s["expected_earnings"], "9600.00")
        self.assertEqual(s["vehicles_in_fleet"], 1)
        self.assertEqual(s["applications_by_status"]["approved"], 1)

        app = self.client.get(APPS).data["results"][0]
        self.assertEqual((app["vehicle"]["completed_rentals"], app["vehicle"]["net_earnings"]), (2, "7200.00"))

    def test_other_owner_sees_nothing(self):
        self.rent("completed", -10)
        self.as_(self.owner2)
        self.assertEqual(self.client.get("/api/v1/owner/rentals").data["count"], 0)
        self.assertEqual(self.client.get("/api/v1/owner/summary").data["net_earnings"], "0.00")

    def test_owner_sees_delivery_photos_of_own_vehicle(self):
        res = self.rent("approved", 0)
        self.as_(self.staff)
        self.client.post(f"/api/v1/reservations/{res.id}/deliver", {"photos": [image_file()]}, format="multipart")
        self.as_(self.owner)
        photos = self.client.get("/api/v1/owner/rentals").data["results"][0]["photos"]
        self.assertEqual([p["stage"] for p in photos], ["delivery"])
