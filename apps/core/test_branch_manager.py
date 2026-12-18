from datetime import date, timedelta
from decimal import Decimal

from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.core.models import ContactMessage
from apps.core.test_files import image_file, temp_media
from apps.reservations.models import Reservation
from apps.reviews.models import Review
from apps.vehicles.models import Branch, Category, Vehicle

PWD = "Sup3r-Gizli-Parola!"
TODAY = timezone.localdate()


def day(n):
    return TODAY + timedelta(days=n)


class BranchManagerBase(APITestCase):
    def setUp(self):
        cache.clear()
        self.b1 = Branch.objects.create(name="Kadıköy", city="İstanbul", address="x")
        self.b2 = Branch.objects.create(name="Esenboğa", city="Ankara", address="y")
        mk = User.objects.create_user
        self.customer = mk("cust@x.com", PWD, first_name="Cem", last_name="Müşteri",
                           birth_date=date(1990, 1, 1), license_date=date(2012, 1, 1))
        self.other = mk("other@x.com", PWD, birth_date=date(1990, 1, 1), license_date=date(2012, 1, 1))
        self.m1 = mk("m1@x.com", PWD, role="manager", branch=self.b1, first_name="Deniz", last_name="Kara")
        self.m2 = mk("m2@x.com", PWD, role="manager", branch=self.b2)
        self.admin = mk("admin@x.com", PWD, role="admin")
        self.staff = mk("staff@x.com", PWD, role="staff")
        cat = Category.objects.create(name="Eko", min_age=18, min_license_years=0)
        self.car1 = Vehicle.objects.create(brand="Fiat", model="Egea", year=2023, plate="34 A 1", transmission="manual",
                                           fuel="diesel", seats=5, body_type="sedan", daily_price=Decimal("1000"),
                                           weekly_price=Decimal("6000"), monthly_price=Decimal("20000"),
                                           category=cat, branch=self.b1, mileage=1000)
        self.car2 = Vehicle.objects.create(brand="Renault", model="Clio", year=2023, plate="06 B 2",
                                           transmission="manual", fuel="petrol", seats=5, body_type="hatchback",
                                           daily_price=Decimal("900"), weekly_price=Decimal("5000"),
                                           monthly_price=Decimal("18000"), category=cat, branch=self.b2, mileage=500)
        self.r1 = self.reservation(self.car1, self.b1, self.b1)
        self.r_cross = self.reservation(self.car1, self.b1, self.b2, start=10)
        self.r2 = self.reservation(self.car2, self.b2, self.b2)

    def reservation(self, car, pickup, ret, start=2, user=None, status=Reservation.Status.PENDING):
        return Reservation.objects.create(user=user or self.customer, vehicle=car, pickup_branch=pickup,
                                          return_branch=ret, start_date=day(start), end_date=day(start + 3),
                                          status=status, base_price=Decimal("3000"), total_price=Decimal("3000"))

    def login(self, user):
        self.client.force_authenticate(user)

    def ids(self, resp):
        return {row["id"] for row in resp.json()["results"]}


@temp_media
class ManagerReservationTests(BranchManagerBase):
    def test_manager_sees_only_own_branch_pickups_and_returns(self):
        self.login(self.m1)
        self.assertEqual(self.ids(self.client.get("/api/v1/manager/reservations")), {self.r1.pk, self.r_cross.pk})
        self.login(self.m2)
        self.assertEqual(self.ids(self.client.get("/api/v1/manager/reservations")), {self.r2.pk, self.r_cross.pk})

    def test_other_branch_reservation_is_404(self):
        self.login(self.m1)
        self.assertEqual(self.client.get(f"/api/v1/manager/reservations/{self.r2.pk}").status_code, 404)
        self.assertEqual(self.client.post(f"/api/v1/manager/reservations/{self.r2.pk}/approve").status_code, 404)

    def test_general_reservations_endpoint_is_also_scoped_for_manager(self):
        self.login(self.m1)
        self.assertEqual(self.ids(self.client.get("/api/v1/reservations")), {self.r1.pk, self.r_cross.pk})

    def test_status_filter(self):
        Reservation.objects.filter(pk=self.r1.pk).update(status="approved")
        self.login(self.m1)
        self.assertEqual(self.ids(self.client.get("/api/v1/manager/reservations?status=approved")), {self.r1.pk})

    def test_multi_status_filter(self):
        Reservation.objects.filter(pk=self.r1.pk).update(status="completed")
        self.login(self.m1)
        self.assertEqual(self.ids(self.client.get("/api/v1/manager/reservations?statuses=completed,cancelled")),
                         {self.r1.pk})
        self.assertEqual(self.ids(self.client.get("/api/v1/manager/reservations?statuses=pending,approved")),
                         {self.r_cross.pk})

    def test_full_lifecycle_by_branch_manager(self):
        Reservation.objects.filter(pk=self.r1.pk).update(start_date=TODAY, end_date=day(3))
        self.login(self.m1)
        base = f"/api/v1/manager/reservations/{self.r1.pk}"
        self.assertEqual(self.client.post(f"{base}/approve").json()["status"], "approved")
        self.assertEqual(self.client.post(f"{base}/deliver", {"photos": [image_file()]}, format="multipart")
                         .json()["status"], "delivered")
        resp = self.client.post(f"{base}/return", {"return_km": 1400, "damage_note": "", "photos": [image_file()]},
                                format="multipart")
        self.assertEqual(resp.json()["status"], "completed")
        self.car1.refresh_from_db()
        self.assertEqual(self.car1.mileage, 1400)

    def test_reject_with_reason(self):
        self.login(self.m1)
        resp = self.client.post(f"/api/v1/manager/reservations/{self.r1.pk}/reject", {"reason": "Araç bakımda"},
                                format="json")
        self.assertEqual(resp.json()["status"], "cancelled")
        self.assertEqual(resp.json()["reject_reason"], "Araç bakımda")

    def test_manager_cannot_use_staff_or_admin_endpoints(self):
        self.login(self.m1)
        self.assertEqual(self.client.post(f"/api/v1/reservations/{self.r1.pk}/approve").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/admin/dashboard").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/admin/contact-messages").status_code, 403)

    def test_customer_and_staff_cannot_use_manager_endpoints(self):
        for user in (self.customer, self.staff):
            self.login(user)
            self.assertEqual(self.client.get("/api/v1/manager/reservations").status_code, 403)
            self.assertEqual(self.client.get("/api/v1/manager/messages").status_code, 403)

    def test_manager_without_branch_is_denied(self):
        orphan = User.objects.create_user("orphan@x.com", PWD, role="manager")
        self.login(orphan)
        self.assertEqual(self.client.get("/api/v1/manager/reservations").status_code, 403)

    def test_admin_sees_all_branches(self):
        self.login(self.admin)
        self.assertEqual(len(self.ids(self.client.get("/api/v1/manager/reservations"))), 3)

    def test_dashboard_counts_are_branch_scoped(self):
        Reservation.objects.filter(pk=self.r1.pk).update(status="approved", start_date=TODAY, end_date=day(3))
        ContactMessage.objects.create(name="a", email="a@x.com", subject="s", message="m" * 12, branch=self.b1)
        ContactMessage.objects.create(name="b", email="b@x.com", subject="s", message="m" * 12, branch=self.b2)
        self.login(self.m1)
        data = self.client.get("/api/v1/manager/dashboard").json()
        self.assertEqual(data["branch"]["name"], "Kadıköy")
        self.assertEqual(data["reservations_by_status"]["approved"], 1)
        self.assertEqual(data["reservations_by_status"]["pending"], 1)
        self.assertEqual(data["pickups_today"], 1)
        self.assertEqual(data["unanswered_messages"], 1)

    def test_me_returns_branch_for_manager(self):
        self.login(self.m1)
        me = self.client.get("/api/v1/auth/me").json()
        self.assertEqual(me["role"], "manager")
        self.assertEqual(me["branch"], {"id": self.b1.pk, "name": "Kadıköy", "city": "İstanbul"})
        self.login(self.customer)
        self.assertIsNone(self.client.get("/api/v1/auth/me").json()["branch"])


class MessageTests(BranchManagerBase):
    def send(self, **body):
        self.login(self.customer)
        payload = {"subject": "Teslim saati", "message": "Aracı sabah erken alabilir miyim?", **body}
        return self.client.post("/api/v1/messages", payload, format="json")

    def test_customer_message_goes_to_reservation_pickup_branch(self):
        resp = self.send(reservation=self.r_cross.pk)
        self.assertEqual(resp.status_code, 201, resp.content)
        self.assertEqual(resp.json()["branch"]["id"], self.b1.pk)
        msg = ContactMessage.objects.get(pk=resp.json()["id"])
        self.assertEqual((msg.user, msg.email, msg.name), (self.customer, "cust@x.com", "Cem Müşteri"))

    def test_customer_cannot_attach_someone_elses_reservation(self):
        foreign = self.reservation(self.car1, self.b1, self.b1, start=20, user=self.other)
        resp = self.send(reservation=foreign.pk)
        self.assertEqual(resp.status_code, 400)
        self.assertIn("reservation", resp.json()["errors"])

    def test_message_validation(self):
        self.assertEqual(self.send(message="kısa").status_code, 400)

    def test_manager_sees_only_own_branch_messages_and_replies(self):
        mine = self.send(reservation=self.r1.pk).json()["id"]
        theirs = self.send(reservation=self.r2.pk).json()["id"]
        ContactMessage.objects.create(name="Anon", email="a@x.com", subject="Genel", message="m" * 12)
        self.login(self.m1)
        rows = self.client.get("/api/v1/manager/messages").json()["results"]
        self.assertEqual([r["id"] for r in rows], [mine])
        self.assertEqual(rows[0]["reservation"]["vehicle"], "Fiat Egea")
        self.assertEqual(self.client.get(f"/api/v1/manager/messages/{theirs}").status_code, 404)
        self.assertEqual(self.client.post(f"/api/v1/manager/messages/{theirs}/reply", {"reply": "x y"},
                                          format="json").status_code, 404)

        resp = self.client.post(f"/api/v1/manager/messages/{mine}/reply", {"reply": "Evet, 07.00'de hazır olur."},
                                format="json")
        self.assertEqual(resp.status_code, 200, resp.content)
        self.assertTrue(resp.json()["is_answered"])
        self.assertEqual(resp.json()["replied_by_name"], "Deniz Kara")
        again = self.client.post(f"/api/v1/manager/messages/{mine}/reply", {"reply": "başka"}, format="json")
        self.assertEqual(again.status_code, 409)

        self.login(self.customer)
        own = self.client.get(f"/api/v1/messages?reservation={self.r1.pk}").json()["results"]
        self.assertEqual(own[0]["reply"], "Evet, 07.00'de hazır olur.")
        self.login(self.other)
        self.assertEqual(self.client.get("/api/v1/messages").status_code, 200)
        self.assertEqual(self.client.get("/api/v1/messages").json()["count"], 0)

    def test_answered_filter(self):
        ContactMessage.objects.create(name="a", email="a@x.com", subject="s", message="m" * 12, branch=self.b1,
                                      reply="tamam")
        ContactMessage.objects.create(name="b", email="b@x.com", subject="s", message="m" * 12, branch=self.b1)
        self.login(self.m1)
        self.assertEqual(self.client.get("/api/v1/manager/messages?answered=false").json()["count"], 1)
        self.assertEqual(self.client.get("/api/v1/manager/messages?answered=true").json()["count"], 1)

    def test_public_contact_form_unchanged_and_lands_in_general_inbox(self):
        self.client.force_authenticate(None)
        resp = self.client.post("/api/v1/contact", {"name": "Ali", "email": "ali@x.com", "subject": "Soru",
                                                    "message": "Kurumsal kiralama yapıyor musunuz?"}, format="json")
        self.assertEqual(resp.status_code, 201)
        self.assertIsNone(ContactMessage.objects.get(pk=resp.json()["id"]).branch)
        self.login(self.admin)
        rows = self.client.get("/api/v1/admin/contact-messages?answered=false").json()["results"]
        self.assertIn(resp.json()["id"], [r["id"] for r in rows])
        reply = self.client.post(f"/api/v1/admin/contact-messages/{resp.json()['id']}/reply", {"reply": "Evet."},
                                 format="json")
        self.assertEqual(reply.status_code, 200)

    def test_staff_and_managers_cannot_post_customer_messages(self):
        self.login(self.m1)
        self.assertEqual(self.client.post("/api/v1/messages", {"subject": "abc", "message": "x" * 20},
                                          format="json").status_code, 403)


class AdminUserBranchTests(BranchManagerBase):
    def test_making_a_manager_requires_branch_and_other_roles_clear_it(self):
        self.login(self.admin)
        url = f"/api/v1/admin/users/{self.other.pk}"
        self.assertEqual(self.client.patch(url, {"role": "manager"}, format="json").status_code, 400)
        resp = self.client.patch(url, {"role": "manager", "branch": self.b2.pk}, format="json")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["branch"]["id"], self.b2.pk)
        resp = self.client.patch(url, {"role": "customer"}, format="json")
        self.assertIsNone(resp.json()["branch"])


class HasReviewFlagTests(BranchManagerBase):
    def test_reservation_reports_whether_customer_reviewed(self):
        Reservation.objects.filter(pk=self.r1.pk).update(status="completed")
        self.login(self.customer)
        row = self.client.get(f"/api/v1/reservations/{self.r1.pk}").json()
        self.assertFalse(row["has_review"])
        Review.objects.create(user=self.customer, vehicle=self.car1, reservation=self.r1, rating=5, comment="iyi")
        self.assertTrue(self.client.get(f"/api/v1/reservations/{self.r1.pk}").json()["has_review"])
