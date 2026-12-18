from datetime import timedelta
from decimal import Decimal

from django.core.cache import cache
from django.test import SimpleTestCase
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.core.test_files import image_file, temp_media
from apps.reservations import pricing
from apps.reservations.models import Coupon, ExtraService, Payment, Reservation
from apps.vehicles.models import Branch, Category, Vehicle

PWD = "Sup3r-Gizli-Parola!"
TODAY = timezone.localdate()
D = Decimal


def day(n):
    return TODAY + timedelta(days=n)


class PricingTests(SimpleTestCase):
    daily, weekly, monthly = D("1000"), D("6000"), D("20000")

    def price(self, days):
        return pricing.cheapest_base_price(days, self.daily, self.weekly, self.monthly)

    def test_tiers(self):
        self.assertEqual(self.price(1)[0], D("1000.00"))
        self.assertEqual(self.price(3)[0], D("3000.00"))
        self.assertEqual(self.price(7)[0], D("6000.00"))
        self.assertEqual(self.price(9)[0], D("8000.00"))
        self.assertEqual(self.price(30)[0], D("20000.00"))
        self.assertEqual(self.price(35)[0], D("25000.00"))

    def test_overshoot_when_package_cheaper(self):
        total, parts = pricing.cheapest_base_price(6, D("1000"), D("5000"), D("20000"))
        self.assertEqual(total, D("5000.00"))
        self.assertEqual(parts[0]["unit"], "weekly")

    def test_price_never_decreases_with_days(self):
        prev = D(0)
        for d in range(1, 120):
            cur = self.price(d)[0]
            self.assertGreaterEqual(cur, prev, d)
            prev = cur

    def test_breakdown_sums_to_total(self):
        for d in (1, 8, 23, 31, 65):
            total, parts = self.price(d)
            self.assertEqual(sum(p["subtotal"] for p in parts), total)

    def test_discount_percent_fixed_and_cap(self):
        pct = Coupon(discount_type="percent", value=D("10"))
        fixed = Coupon(discount_type="fixed", value=D("200"))
        big = Coupon(discount_type="fixed", value=D("99999"))
        self.assertEqual(pricing.discount_for(pct, D("3333.33")), D("333.33"))
        self.assertEqual(pricing.discount_for(fixed, D("1000")), D("200.00"))
        self.assertEqual(pricing.discount_for(big, D("1000")), D("1000.00"))
        self.assertEqual(pricing.discount_for(None, D("1000")), D("0.00"))


class ReservationBase(APITestCase):
    def setUp(self):
        cache.clear()
        mk = User.objects.create_user
        from datetime import date
        self.customer = mk("cust@x.com", PWD, birth_date=date(1990, 1, 1), license_date=date(2012, 1, 1),
                           first_name="Cem", last_name="Müşteri")
        self.other = mk("other@x.com", PWD, birth_date=date(1990, 1, 1), license_date=date(2012, 1, 1))
        self.staff = mk("staff@x.com", PWD, role="staff")
        self.admin = mk("admin@x.com", PWD, role="admin")
        self.cat = Category.objects.create(name="Eko", min_age=18, min_license_years=0)
        self.premium = Category.objects.create(name="Premium", min_age=25, min_license_years=5)
        self.b1 = Branch.objects.create(name="A", city="Ankara", address="x")
        self.b2 = Branch.objects.create(name="B", city="Izmir", address="y")
        self.car = self.vehicle("34 AAA 111")
        self.extra = ExtraService.objects.create(name="Bebek koltuğu", price_per_day=D("80"))

    def vehicle(self, plate, category=None, **kw):
        data = dict(brand="Fiat", model="Egea", year=2022, plate=plate, transmission="manual", fuel="diesel",
                    seats=5, body_type="sedan", daily_price=D("1000"), weekly_price=D("6000"),
                    monthly_price=D("20000"), category=category or self.cat, branch=self.b1)
        data.update(kw)
        return Vehicle.objects.create(**data)

    def as_(self, user):
        self.client.force_authenticate(user)

    def body(self, s=5, e=8, **over):
        data = {"vehicle": self.car.id, "pickup_branch": self.b1.id, "return_branch": self.b2.id,
                "start_date": day(s).isoformat(), "end_date": day(e).isoformat()}
        data.update(over)
        return data

    def book(self, as_user=None, **kw):
        self.as_(as_user or self.customer)
        return self.client.post("/api/v1/reservations", self.body(**kw), format="json")

    def make(self, status="pending", s=5, e=8, vehicle=None, user=None):
        v = vehicle or self.car
        return Reservation.objects.create(
            user=user or self.customer, vehicle=v, pickup_branch=self.b1, return_branch=self.b2,
            start_date=day(s), end_date=day(e), total_price=D("3000"), status=status)


class QuoteAndCreateTests(ReservationBase):
    def test_quote_computes_server_side(self):
        self.as_(self.customer)
        Coupon.objects.create(code="TEN", discount_type="percent", value=10, valid_from=day(-1), valid_to=day(30))
        r = self.client.post("/api/v1/reservations/quote", self.body(
            s=5, e=14, extras=[{"extra_service": self.extra.id, "quantity": 2}], coupon_code="ten",
            total_price="1"), format="json")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data["days"], 9)
        self.assertEqual(D(r.data["base_price"]), D("8000.00"))
        self.assertEqual(D(r.data["extras_price"]), D("1440.00"))
        self.assertEqual(D(r.data["subtotal"]), D("9440.00"))
        self.assertEqual(D(r.data["discount_amount"]), D("944.00"))
        self.assertEqual(D(r.data["total_price"]), D("8496.00"))
        self.assertEqual(Reservation.objects.count(), 0)

    def test_create_and_response(self):
        r = self.book(extras=[{"extra_service": self.extra.id}])
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data["status"], "pending")
        self.assertEqual(r.data["user"]["email"], "cust@x.com")
        self.assertEqual(D(r.data["total_price"]), D("3240.00"))
        self.assertFalse(r.data["is_paid"])
        self.assertEqual(r.data["extras"][0]["name"], "Bebek koltuğu")

    def test_client_cannot_set_price_or_status(self):
        r = self.book(total_price="1.00", status="completed", user=self.other.id)
        self.assertEqual(r.status_code, 201)
        res = Reservation.objects.get()
        self.assertEqual(res.total_price, D("3000.00"))
        self.assertEqual(res.status, "pending")
        self.assertEqual(res.user, self.customer)

    def test_auth_and_role(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.post("/api/v1/reservations", self.body(), format="json").status_code, 401)
        self.assertEqual(self.book(as_user=self.staff).status_code, 403)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.post("/api/v1/reservations/quote", self.body(), format="json").status_code, 401)
        self.as_(self.customer)
        self.assertEqual(self.client.post("/api/v1/reservations/quote", self.body(), format="json").status_code, 200)

    def test_date_rules(self):
        r = self.book(s=-1, e=3)
        self.assertEqual(r.status_code, 400)
        self.assertIn("start_date", r.data["errors"])
        r = self.book(s=5, e=5)
        self.assertIn("end_date", self.book(s=5, e=5).data["errors"])
        self.assertIn("end_date", self.book(s=5, e=3).data["errors"])
        self.assertIn("end_date", self.book(s=1, e=400).data["errors"])

    def test_maintenance_vehicle_rejected(self):
        self.car.status = "maintenance"
        self.car.save()
        r = self.book()
        self.assertEqual(r.status_code, 409)
        self.assertEqual(r.data["code"], "vehicle_unavailable")

    def test_pickup_must_be_vehicle_branch(self):
        r = self.book(pickup_branch=self.b2.id)
        self.assertEqual(r.status_code, 400)
        self.assertIn("pickup_branch", r.data["errors"])

    def test_age_and_license_rules(self):
        from datetime import date
        premium = self.vehicle("34 PRM 111", category=self.premium)
        young = User.objects.create_user("y@x.com", PWD, birth_date=date(date.today().year - 22, 1, 1),
                                         license_date=date(date.today().year - 3, 1, 1))
        r = self.book(as_user=young, vehicle=premium.id)
        self.assertEqual(r.status_code, 400)
        self.assertIn("en az 25 yaşında", r.data["errors"]["non_field_errors"][0])
        new_license = User.objects.create_user("l@x.com", PWD, birth_date=date(1980, 1, 1),
                                               license_date=date(date.today().year - 2, 1, 1))
        r = self.book(as_user=new_license, vehicle=premium.id)
        self.assertEqual(r.status_code, 400)
        self.assertIn("ehliyet", r.data["errors"]["non_field_errors"][0])
        ok = self.book(as_user=self.customer, vehicle=premium.id)
        self.assertEqual(ok.status_code, 201, ok.data)

    def test_overlap_with_approved_conflicts_pending_does_not(self):
        self.make("pending", 5, 8, user=self.other)
        self.assertEqual(self.book().status_code, 201)
        Reservation.objects.all().delete()
        self.make("approved", 6, 9, user=self.other)
        r = self.book(s=5, e=8)
        self.assertEqual(r.status_code, 409)
        self.assertEqual(r.data["code"], "vehicle_unavailable")
        self.assertEqual(self.book(s=9, e=12).status_code, 201)

    def test_invalid_extras_and_dupes(self):
        r = self.book(extras=[{"extra_service": self.extra.id}, {"extra_service": self.extra.id}])
        self.assertEqual(r.status_code, 400)
        self.assertIn("extras", r.data["errors"])
        r = self.book(extras=[{"extra_service": 9999}])
        self.assertEqual(r.status_code, 400)
        r = self.book(extras=[{"extra_service": self.extra.id, "quantity": 0}])
        self.assertEqual(r.status_code, 400)


class CouponTests(ReservationBase):
    def coupon(self, **kw):
        data = dict(code="KUPON", discount_type="fixed", value=200, valid_from=day(-1), valid_to=day(30))
        data.update(kw)
        return Coupon.objects.create(**data)

    def test_validate_endpoint(self):
        self.coupon()
        self.as_(self.customer)
        ok = self.client.post("/api/v1/coupons/validate", {"code": "kupon"}, format="json")
        self.assertEqual(ok.status_code, 200)
        self.assertNotIn("used_count", ok.data)
        self.assertEqual(self.client.post("/api/v1/coupons/validate", {"code": "YOK"}, format="json").status_code, 400)

    def test_inactive_expired_future_and_limit(self):
        for kw in ({"is_active": False}, {"valid_from": day(-10), "valid_to": day(-1)},
                   {"valid_from": day(2), "valid_to": day(9)}, {"usage_limit": 1, "used_count": 1}):
            Coupon.objects.all().delete()
            self.coupon(**kw)
            self.as_(self.customer)
            r = self.client.post("/api/v1/coupons/validate", {"code": "KUPON"}, format="json")
            self.assertEqual(r.status_code, 400, kw)
            self.assertIn("code", r.data["errors"], kw)

    def test_usage_counted_and_released_on_cancel(self):
        c = self.coupon(usage_limit=2)
        r = self.book(coupon_code="KUPON")
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(D(r.data["discount_amount"]), D("200.00"))
        c.refresh_from_db()
        self.assertEqual(c.used_count, 1)
        self.client.post(f"/api/v1/reservations/{r.data['id']}/cancel")
        c.refresh_from_db()
        self.assertEqual(c.used_count, 0)

    def test_admin_only_crud(self):
        self.as_(self.customer)
        self.assertEqual(self.client.get("/api/v1/coupons").status_code, 403)
        self.as_(self.admin)
        r = self.client.post("/api/v1/coupons", {"code": "yeni", "discount_type": "percent", "value": "150",
                                                 "valid_from": day(0).isoformat(), "valid_to": day(5).isoformat()},
                             format="json")
        self.assertEqual(r.status_code, 400)
        r = self.client.post("/api/v1/coupons", {"code": "yeni", "discount_type": "percent", "value": "15",
                                                 "valid_from": day(0).isoformat(), "valid_to": day(5).isoformat()},
                             format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.data["code"], "YENI")


class AccessControlTests(ReservationBase):
    def test_customer_sees_only_own(self):
        mine = self.make(user=self.customer)
        theirs = self.make(user=self.other, s=20, e=22)
        self.as_(self.customer)
        ids = [r["id"] for r in self.client.get("/api/v1/reservations").data["results"]]
        self.assertEqual(ids, [mine.id])
        self.assertEqual(self.client.get(f"/api/v1/reservations/{mine.id}").status_code, 200)
        self.assertEqual(self.client.get(f"/api/v1/reservations/{theirs.id}").status_code, 404)
        self.assertEqual(self.client.patch(f"/api/v1/reservations/{theirs.id}", {}, format="json").status_code, 404)
        self.assertEqual(self.client.post(f"/api/v1/reservations/{theirs.id}/cancel").status_code, 404)
        self.assertEqual(self.client.post(f"/api/v1/reservations/{theirs.id}/pay",
                                          {"method": "cash"}, format="json").status_code, 404)

    def test_staff_sees_all(self):
        self.make(user=self.customer)
        self.make(user=self.other, s=20, e=22)
        self.as_(self.staff)
        self.assertEqual(self.client.get("/api/v1/reservations").data["count"], 2)

    def test_customer_cannot_use_staff_actions(self):
        r = self.make()
        self.as_(self.customer)
        for a in ("approve", "reject", "deliver", "return"):
            self.assertEqual(self.client.post(f"/api/v1/reservations/{r.id}/{a}", {}, format="json").status_code,
                             403, a)

    def test_put_and_delete_not_allowed(self):
        r = self.make()
        self.as_(self.customer)
        self.assertEqual(self.client.put(f"/api/v1/reservations/{r.id}", {}, format="json").status_code, 405)
        self.assertEqual(self.client.delete(f"/api/v1/reservations/{r.id}").status_code, 405)

    def test_list_has_no_n_plus_one(self):
        for i in range(6):
            self.make(s=20 + i * 3, e=22 + i * 3)
        self.as_(self.customer)
        with self.assertNumQueries(4):
            res = self.client.get("/api/v1/reservations")
        self.assertEqual(res.data["count"], 6)

    def test_filters(self):
        self.make("pending", 5, 8)
        self.make("approved", 20, 22)
        self.as_(self.staff)
        self.assertEqual(self.client.get("/api/v1/reservations?status=approved").data["count"], 1)
        self.assertEqual(self.client.get(f"/api/v1/reservations?start_from={day(10).isoformat()}").data["count"], 1)


@temp_media
class LifecycleTests(ReservationBase):
    def url(self, r, action):
        return f"/api/v1/reservations/{r.id}/{action}"

    def test_full_happy_path(self):
        res = self.make("pending", 0, 3)
        self.as_(self.staff)
        self.assertEqual(self.client.post(self.url(res, "approve")).data["status"], "approved")
        d = self.client.post(self.url(res, "deliver"), {"photos": [image_file("on.png"), image_file("yan.png")]},
                             format="multipart")
        self.assertEqual(d.data["status"], "delivered")
        self.assertEqual([p["stage"] for p in d.data["photos"]], ["delivery", "delivery"])
        self.car.refresh_from_db()
        self.assertEqual(self.car.status, "rented")
        r = self.client.post(self.url(res, "return"), {"return_km": 15400, "damage_note": "Ön tampon çizik",
                                                       "photos": [image_file("tampon.png")]}, format="multipart")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data["status"], "completed")
        self.assertEqual(r.data["return_km"], 15400)
        self.assertEqual(sorted(p["stage"] for p in r.data["photos"]), ["delivery", "delivery", "return"])
        self.car.refresh_from_db()
        self.assertEqual(self.car.status, "available")
        self.assertEqual(self.car.branch, self.b2)

    def test_invalid_transitions_409(self):
        res = self.make("pending", 0, 3)
        self.as_(self.staff)
        for action, body in (("deliver", {}), ("return", {"return_km": 1})):
            r = self.client.post(self.url(res, action), body, format="json")
            self.assertEqual(r.status_code, 409, action)
            self.assertEqual(r.data["code"], "invalid_transition")
        done = self.make("completed", -10, -8)
        for action in ("approve", "reject", "deliver"):
            self.assertEqual(self.client.post(self.url(done, action), {}, format="json").status_code, 409, action)
        self.as_(self.customer)
        self.assertEqual(self.client.post(self.url(done, "cancel")).status_code, 409)

    def test_cannot_cancel_after_delivery(self):
        res = self.make("delivered", -1, 2)
        self.as_(self.customer)
        self.assertEqual(self.client.post(self.url(res, "cancel")).status_code, 409)

    def test_cannot_approve_twice(self):
        res = self.make("pending", 5, 8)
        self.as_(self.staff)
        self.client.post(self.url(res, "approve"))
        self.assertEqual(self.client.post(self.url(res, "approve")).status_code, 409)

    def test_approve_rechecks_conflict(self):
        a = self.make("pending", 5, 8, user=self.customer)
        b = self.make("pending", 6, 9, user=self.other)
        self.as_(self.staff)
        self.assertEqual(self.client.post(self.url(a, "approve")).status_code, 200)
        r = self.client.post(self.url(b, "approve"))
        self.assertEqual(r.status_code, 409)
        self.assertEqual(r.data["code"], "vehicle_unavailable")
        b.refresh_from_db()
        self.assertEqual(b.status, "pending")

    def test_deliver_requires_start_date_and_available_vehicle(self):
        future = self.make("approved", 5, 8)
        self.as_(self.staff)
        self.assertEqual(self.client.post(self.url(future, "deliver")).status_code, 409)
        today_res = self.make("approved", 0, 2, vehicle=self.vehicle("06 ZZZ 999", status="maintenance"))
        self.assertEqual(self.client.post(self.url(today_res, "deliver")).status_code, 409)

    def test_reject_sets_reason_and_cancels(self):
        res = self.make("pending", 5, 8)
        self.as_(self.staff)
        r = self.client.post(self.url(res, "reject"), {"reason": "Belgeler eksik"}, format="json")
        self.assertEqual(r.data["status"], "cancelled")
        self.assertEqual(r.data["reject_reason"], "Belgeler eksik")

    def test_return_updates_vehicle_mileage(self):
        self.car.mileage = 20000
        self.car.save()
        res = self.make("delivered", -1, 2)
        self.as_(self.staff)
        r = self.client.post(self.url(res, "return"), {"return_km": 20640, "photos": [image_file()]},
                             format="multipart")
        self.assertEqual(r.status_code, 200, r.data)
        self.car.refresh_from_db()
        self.assertEqual(self.car.mileage, 20640)

    def test_return_km_cannot_be_below_recorded_mileage(self):
        self.car.mileage = 20000
        self.car.save()
        res = self.make("delivered", -1, 2)
        self.as_(self.staff)
        r = self.client.post(self.url(res, "return"), {"return_km": 1500, "photos": [image_file()]},
                             format="multipart")
        self.assertEqual(r.status_code, 400)
        self.assertIn("return_km", r.data["errors"])
        self.assertIn("20.000 km", r.data["errors"]["return_km"][0])
        res.refresh_from_db()
        self.car.refresh_from_db()
        self.assertEqual((res.status, self.car.mileage), ("delivered", 20000))

    def test_return_validation(self):
        res = self.make("delivered", -1, 2)
        self.as_(self.staff)
        r = self.client.post(self.url(res, "return"), {}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("return_km", r.data["errors"])

    def test_deliver_and_return_require_photos(self):
        res = self.make("approved", 0, 3)
        self.as_(self.staff)
        r = self.client.post(self.url(res, "deliver"), {}, format="multipart")
        self.assertEqual(r.status_code, 400)
        self.assertIn("photos", r.data["errors"])
        res.refresh_from_db()
        self.assertEqual(res.status, "approved")
        self.client.post(self.url(res, "deliver"), {"photos": [image_file()]}, format="multipart")
        r = self.client.post(self.url(res, "return"), {"return_km": 99999}, format="multipart")
        self.assertEqual(r.status_code, 400)
        self.assertIn("photos", r.data["errors"])
        res.refresh_from_db()
        self.assertEqual(res.status, "delivered")

    def test_photo_must_be_a_real_image(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        res = self.make("approved", 0, 3)
        self.as_(self.staff)
        fake = SimpleUploadedFile("arac.png", b"bu bir resim degil", content_type="image/png")
        r = self.client.post(self.url(res, "deliver"), {"photos": [fake]}, format="multipart")
        self.assertEqual(r.status_code, 400)
        self.assertIn("photos", r.data["errors"])

    def test_at_most_eight_photos(self):
        res = self.make("approved", 0, 3)
        self.as_(self.staff)
        r = self.client.post(self.url(res, "deliver"), {"photos": [image_file(f"{i}.png") for i in range(9)]},
                             format="multipart")
        self.assertEqual(r.status_code, 400)
        self.assertIn("photos", r.data["errors"])

    def test_customer_sees_photos_of_own_reservation(self):
        res = self.make("approved", 0, 3)
        self.as_(self.staff)
        self.client.post(self.url(res, "deliver"), {"photos": [image_file()]}, format="multipart")
        self.as_(self.customer)
        photos = self.client.get(f"/api/v1/reservations/{res.id}").data["photos"]
        self.assertEqual(len(photos), 1)
        self.assertEqual(photos[0]["stage_display"], "Teslim")
        self.assertTrue(photos[0]["image"].startswith("http://testserver/media/reservations/"))

    def test_customer_cancel_own(self):
        res = self.make("approved", 5, 8)
        self.as_(self.customer)
        self.assertEqual(self.client.post(self.url(res, "cancel")).data["status"], "cancelled")

    def test_patch_pending_recomputes_price(self):
        res = self.make("pending", 5, 8)
        self.as_(self.customer)
        r = self.client.patch(f"/api/v1/reservations/{res.id}",
                              {"end_date": day(12).isoformat(), "total_price": "1"}, format="json")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data["days"], 7)
        self.assertEqual(D(r.data["total_price"]), D("6000.00"))

    def test_patch_not_pending_conflict_and_self_overlap_ok(self):
        res = self.make("approved", 5, 8)
        self.as_(self.customer)
        r = self.client.patch(f"/api/v1/reservations/{res.id}", {"end_date": day(9).isoformat()}, format="json")
        self.assertEqual(r.status_code, 409)
        pend = self.make("pending", 20, 23)
        r = self.client.patch(f"/api/v1/reservations/{pend.id}", {"end_date": day(24).isoformat()}, format="json")
        self.assertEqual(r.status_code, 200)


class PaymentTests(ReservationBase):
    CARD = {"method": "card", "card_number": "4242 4242 4242 4242", "card_expiry": "12/99", "card_cvv": "123"}

    def pay(self, res, **over):
        return self.client.post(f"/api/v1/reservations/{res.id}/pay", {**self.CARD, **over}, format="json")

    def test_success_amount_from_server_and_no_card_stored(self):
        res = self.make()
        self.as_(self.customer)
        r = self.pay(res, amount="1.00")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(D(r.data["amount"]), D("3000.00"))
        self.assertEqual(r.data["card_last4"], "4242")
        self.assertNotIn("card_number", r.data)
        self.assertTrue(r.data["transaction_ref"].startswith("RG-"))
        self.assertTrue(self.client.get(f"/api/v1/reservations/{res.id}").data["is_paid"])

    def test_double_payment_conflict(self):
        res = self.make()
        self.as_(self.customer)
        self.pay(res)
        r = self.pay(res)
        self.assertEqual(r.status_code, 409)
        self.assertEqual(r.data["code"], "already_paid")

    def test_declined_card_recorded_as_failed(self):
        res = self.make()
        self.as_(self.customer)
        r = self.pay(res, card_number="4000000000000002")
        self.assertEqual(r.status_code, 400)
        self.assertEqual(r.data["code"], "payment_failed")
        self.assertEqual(Payment.objects.get().status, "failed")
        self.assertEqual(self.pay(res).status_code, 200)

    def test_card_validation(self):
        res = self.make()
        self.as_(self.customer)
        for over, field in (({"card_number": "1234567890123456"}, "card_number"),
                            ({"card_expiry": "01/20"}, "card_expiry"), ({"card_expiry": "13/30"}, "card_expiry"),
                            ({"card_cvv": "12"}, "card_cvv")):
            r = self.pay(res, **over)
            self.assertEqual(r.status_code, 400, field)
            self.assertIn(field, r.data["errors"])

    def test_cash_and_cancelled_and_staff_cannot_pay_for_others(self):
        res = self.make()
        self.as_(self.staff)
        self.assertEqual(self.client.post(f"/api/v1/reservations/{res.id}/pay", {"method": "cash"},
                                          format="json").status_code, 403)
        self.as_(self.customer)
        self.assertEqual(self.client.post(f"/api/v1/reservations/{res.id}/pay", {"method": "cash"},
                                          format="json").status_code, 200)
        cancelled = self.make("cancelled", 30, 32)
        self.assertEqual(self.client.post(f"/api/v1/reservations/{cancelled.id}/pay", {"method": "cash"},
                                          format="json").status_code, 409)


class ReviewTests(ReservationBase):
    def url(self, v=None):
        return f"/api/v1/vehicles/{(v or self.car).id}/reviews"

    def test_public_list(self):
        self.assertEqual(self.client.get(self.url()).status_code, 200)
        self.assertEqual(self.client.get("/api/v1/vehicles/99999/reviews").status_code, 404)

    def test_requires_completed_rental_of_that_vehicle(self):
        self.as_(self.customer)
        self.assertEqual(self.client.post(self.url(), {"rating": 5}, format="json").status_code, 403)
        self.make("delivered", -3, -1)
        self.assertEqual(self.client.post(self.url(), {"rating": 5}, format="json").status_code, 403)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.post(self.url(), {"rating": 5}, format="json").status_code, 401)
        self.as_(self.staff)
        self.assertEqual(self.client.post(self.url(), {"rating": 5}, format="json").status_code, 403)

    def test_one_review_per_rental_and_rating_average(self):
        self.make("completed", -10, -8)
        self.as_(self.customer)
        r = self.client.post(self.url(), {"rating": 4, "comment": "Güzel"}, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data["author"], "Cem M.")
        self.assertNotIn("email", r.data)
        again = self.client.post(self.url(), {"rating": 5}, format="json")
        self.assertEqual(again.status_code, 409)
        self.assertEqual(again.data["code"], "already_reviewed")
        self.make("completed", -6, -4)
        self.assertEqual(self.client.post(self.url(), {"rating": 2}, format="json").status_code, 201)
        v = self.client.get(f"/api/v1/vehicles/{self.car.id}").data
        self.assertEqual(v["review_count"], 2)
        self.assertEqual(v["avg_rating"], 3.0)

    def test_rating_validation_and_other_vehicle(self):
        self.make("completed", -10, -8)
        self.as_(self.customer)
        self.assertEqual(self.client.post(self.url(), {"rating": 6}, format="json").status_code, 400)
        self.assertEqual(self.client.post(self.url(), {"rating": 0}, format="json").status_code, 400)
        other_car = self.vehicle("06 OTH 123")
        self.assertEqual(self.client.post(self.url(other_car), {"rating": 5}, format="json").status_code, 403)

    def test_only_admin_can_delete(self):
        res = self.make("completed", -10, -8)
        from apps.reviews.models import Review
        rev = Review.objects.create(user=self.customer, vehicle=self.car, reservation=res, rating=5)
        self.as_(self.customer)
        self.assertEqual(self.client.delete(f"/api/v1/reviews/{rev.id}").status_code, 403)
        self.as_(self.admin)
        self.assertEqual(self.client.delete(f"/api/v1/reviews/{rev.id}").status_code, 204)


class ContactTests(ReservationBase):
    def test_public_post_validation_and_throttle(self):
        data = {"name": "Ali", "email": "ali@x.com", "subject": "Soru", "message": "Merhaba, bir sorum var."}
        self.assertEqual(self.client.post("/api/v1/contact", data, format="json").status_code, 201)
        r = self.client.post("/api/v1/contact", {**data, "email": "bozuk", "message": "kısa"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("email", r.data["errors"])
        self.assertIn("message", r.data["errors"])
        cache.clear()
        codes = [self.client.post("/api/v1/contact", data, format="json").status_code for _ in range(6)]
        self.assertEqual(codes[-1], 429)


class AdminTests(ReservationBase):
    def test_dashboard(self):
        res = self.make("completed", -10, -8)
        Payment.objects.create(reservation=res, amount=D("3000"), status="success", transaction_ref="T1")
        Payment.objects.create(reservation=res, amount=D("500"), status="failed", transaction_ref="T2")
        self.make("pending", 5, 8)
        self.as_(self.admin)
        r = self.client.get("/api/v1/admin/dashboard")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["total_vehicles"], 1)
        self.assertEqual(r.data["active_reservations"], 1)
        self.assertEqual(D(r.data["monthly_revenue"]), D("3000.00"))
        self.assertEqual(r.data["top_rented_vehicles"][0]["rental_count"], 2)
        self.assertEqual(len(r.data["revenue_last_6_months"]), 6)
        for u in (self.staff, self.customer):
            self.as_(u)
            self.assertEqual(self.client.get("/api/v1/admin/dashboard").status_code, 403)

    def test_admin_users(self):
        self.as_(self.staff)
        self.assertEqual(self.client.get("/api/v1/admin/users").status_code, 403)
        self.as_(self.admin)
        self.assertEqual(self.client.get("/api/v1/admin/users?role=staff").data["count"], 1)
        r = self.client.patch(f"/api/v1/admin/users/{self.customer.id}", {"role": "staff", "email": "x@x.com"},
                              format="json")
        self.assertEqual(r.status_code, 200)
        self.customer.refresh_from_db()
        self.assertEqual(self.customer.role, "staff")
        self.assertEqual(self.customer.email, "cust@x.com")
        self.assertEqual(self.client.patch(f"/api/v1/admin/users/{self.other.id}", {"role": "king"},
                                           format="json").status_code, 400)

    def test_admin_cannot_demote_self_and_deactivation_blocks_login(self):
        self.as_(self.admin)
        r = self.client.patch(f"/api/v1/admin/users/{self.admin.id}", {"role": "customer"}, format="json")
        self.assertEqual(r.status_code, 409)
        self.assertEqual(r.data["code"], "self_demotion")
        self.assertEqual(self.client.patch(f"/api/v1/admin/users/{self.admin.id}", {"is_active": False},
                                           format="json").status_code, 409)
        self.assertEqual(self.client.patch(f"/api/v1/admin/users/{self.other.id}", {"is_active": False},
                                           format="json").status_code, 200)
        self.client.force_authenticate(None)
        login = self.client.post("/api/v1/auth/login", {"email": "other@x.com", "password": PWD}, format="json")
        self.assertEqual(login.status_code, 401)

    def test_admin_reservations_filters_and_access(self):
        self.make("pending", 5, 8)
        self.make("approved", 20, 22, user=self.other)
        self.as_(self.customer)
        self.assertEqual(self.client.get("/api/v1/admin/reservations").status_code, 403)
        self.as_(self.staff)
        self.assertEqual(self.client.get("/api/v1/admin/reservations").data["count"], 2)
        self.assertEqual(self.client.get("/api/v1/admin/reservations?status=approved").data["count"], 1)
        self.assertEqual(self.client.get(f"/api/v1/admin/reservations?start_to={day(10).isoformat()}").data["count"], 1)
