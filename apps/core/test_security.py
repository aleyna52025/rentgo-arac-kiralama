import os
import subprocess
import sys
from datetime import timedelta
from unittest import mock

from django.core.cache import cache
from django.db import IntegrityError
from django.test import SimpleTestCase
from django.utils import timezone
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.core.exceptions import json_404, json_500
from apps.reservations.models import Reservation
from apps.vehicles.models import Branch, Category, Vehicle

PWD = "Sup3r-Gizli-Parola!"


def assert_unified(test, res, status_code, code=None):
    test.assertEqual(res.status_code, status_code, res.content[:300])
    body = res.json()
    test.assertEqual(set(body), {"detail", "code", "errors"}, body)
    test.assertIsInstance(body["detail"], str)
    test.assertIsInstance(body["errors"], dict)
    if code:
        test.assertEqual(body["code"], code)
    return body


class SecurityBase(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user("u@x.com", PWD)
        self.admin = User.objects.create_user("a@x.com", PWD, role="admin")
        cat = Category.objects.create(name="Eko")
        br = Branch.objects.create(name="A", city="Ankara", address="x")
        self.car = Vehicle.objects.create(
            brand="Fiat", model="Egea", year=2022, plate="34 AAA 111", transmission="manual", fuel="petrol",
            seats=5, body_type="sedan", daily_price=1000, weekly_price=6000, monthly_price=20000,
            category=cat, branch=br)


class ErrorFormatTests(SecurityBase):
    def test_malformed_json_is_400_unified(self):
        res = self.client.post("/api/v1/auth/login", data="{bozuk json", content_type="application/json")
        assert_unified(self, res, 400, "parse_error")

    def test_unsupported_media_type_415(self):
        res = self.client.post("/api/v1/auth/login", data="x", content_type="text/plain")
        assert_unified(self, res, 415, "unsupported_media_type")

    def test_method_not_allowed_405(self):
        self.client.force_authenticate(self.user)
        assert_unified(self, self.client.delete("/api/v1/auth/me"), 405, "method_not_allowed")

    def test_401_403_404_formats(self):
        assert_unified(self, self.client.get("/api/v1/auth/me"), 401, "not_authenticated")
        self.client.force_authenticate(self.user)
        assert_unified(self, self.client.get("/api/v1/admin/dashboard"), 403, "permission_denied")
        assert_unified(self, self.client.get("/api/v1/vehicles/999999"), 404, "not_found")
        assert_unified(self, self.client.get("/yok/boyle/bir/adres"), 404, "not_found")

    def test_invalid_page_is_404_unified(self):
        assert_unified(self, self.client.get("/api/v1/vehicles?page=99"), 404, "not_found")

    def test_throttled_429_unified(self):
        for _ in range(5):
            self.client.post("/api/v1/auth/login", {"email": "u@x.com", "password": "yanlis"}, format="json")
        assert_unified(self, self.client.post("/api/v1/auth/login", {"email": "u@x.com", "password": "yanlis"},
                                              format="json"), 429, "throttled")

    def test_validation_messages_are_turkish_and_per_field(self):
        res = self.client.post("/api/v1/auth/register", {}, format="json")
        body = assert_unified(self, res, 400, "validation_error")
        self.assertIn("Bu alan zorunlu", body["errors"]["email"][0])
        res = self.client.post("/api/v1/auth/register", {"email": "gecersiz"}, format="json")
        self.assertIn("geçerli bir e-posta", res.json()["errors"]["email"][0].lower())

    def test_unexpected_error_hides_details_and_logs(self):
        with mock.patch("apps.vehicles.selectors.vehicle_list", side_effect=RuntimeError("SECRET-DB-PASSWORD")):
            with self.assertLogs("apps.core.exceptions", level="ERROR") as logs:
                res = self.client.get("/api/v1/vehicles")
        body = assert_unified(self, res, 500, "server_error")
        self.assertNotIn("SECRET-DB-PASSWORD", res.content.decode())
        self.assertEqual(body["detail"], "Sunucuda beklenmeyen bir hata oluştu.")
        self.assertIn("SECRET-DB-PASSWORD", "\n".join(logs.output))

    def test_integrity_error_maps_to_409(self):
        self.client.force_authenticate(self.admin)
        with mock.patch("apps.vehicles.views.services.delete_category", side_effect=IntegrityError("dup")):
            res = self.client.delete(f"/api/v1/categories/{self.car.category_id}")
        assert_unified(self, res, 409, "integrity_error")

    def test_django_level_json_handlers(self):
        self.assertEqual(json_404(None).status_code, 404)
        self.assertEqual(json_500(None).status_code, 500)
        self.assertIn(b"server_error", json_500(None).content)


class InjectionAndInputTests(SecurityBase):
    PAYLOADS = ["' OR '1'='1", "'; DROP TABLE vehicles_vehicle;--", "1 UNION SELECT password FROM accounts_user",
                "<script>alert(1)</script>", "%00", "\\x00"]

    def test_sql_injection_strings_are_inert(self):
        for p in self.PAYLOADS:
            for url in ("/api/v1/vehicles", "/api/v1/vehicles/available"):
                res = self.client.get(url, {"search": p, "brand": p, "ordering": p, "fuel": p,
                                            "start": "2099-01-01", "end": "2099-01-05"})
                self.assertIn(res.status_code, (200, 400), (p, url, res.status_code))
                self.assertLess(res.status_code, 500)
        self.assertEqual(Vehicle.objects.count(), 1)
        self.assertEqual(self.client.get("/api/v1/vehicles", {"search": "' OR '1'='1"}).data["count"], 0)

    def test_login_with_injection_fails_cleanly(self):
        res = self.client.post("/api/v1/auth/login", {"email": "' OR 1=1 --", "password": "x"}, format="json")
        self.assertEqual(res.status_code, 401)

    def test_huge_and_weird_ids_never_500(self):
        for url in ("/api/v1/vehicles/99999999999999999999999", "/api/v1/vehicles/abc",
                    "/api/v1/vehicles/-1", "/api/v1/vehicles?category=99999999999999999999999",
                    "/api/v1/vehicles?page_size=99999999999999999999", "/api/v1/vehicles/0/reviews"):
            self.assertLess(self.client.get(url).status_code, 500, url)

    def test_page_size_capped(self):
        res = self.client.get("/api/v1/vehicles?page_size=100000")
        self.assertEqual(res.status_code, 200)

    def test_throttle_cannot_be_bypassed_with_spoofed_forwarded_for(self):
        codes = [self.client.post("/api/v1/auth/login", {"email": "u@x.com", "password": "yanlis"}, format="json",
                                  HTTP_X_FORWARDED_FOR=f"10.0.0.{i}").status_code for i in range(7)]
        self.assertEqual(codes[-1], 429, codes)


class OverpostingTests(SecurityBase):
    def test_registration_ignores_privileged_fields(self):
        res = self.client.post("/api/v1/auth/register", {
            "email": "n@x.com", "password": PWD, "password2": PWD, "first_name": "A", "last_name": "B",
            "birth_date": "1995-01-01", "license_date": "2015-01-01",
            "role": "admin", "is_staff": True, "is_superuser": True, "is_active": False, "id": 999}, format="json")
        self.assertEqual(res.status_code, 201)
        u = User.objects.get(email="n@x.com")
        self.assertEqual((u.role, u.is_staff, u.is_superuser, u.is_active), ("customer", False, False, True))
        self.assertNotEqual(u.pk, 999)

    def test_profile_update_cannot_change_role(self):
        self.client.force_authenticate(self.user)
        self.client.patch("/api/v1/auth/me", {"role": "admin", "is_superuser": True, "email": "h@x.com"},
                          format="json")
        self.user.refresh_from_db()
        self.assertEqual((self.user.role, self.user.is_superuser, self.user.email), ("customer", False, "u@x.com"))

    def test_reservation_ignores_status_price_owner(self):
        from datetime import date
        self.user.birth_date, self.user.license_date = date(1990, 1, 1), date(2012, 1, 1)
        self.user.save()
        self.client.force_authenticate(self.user)
        d = timezone.localdate()
        res = self.client.post("/api/v1/reservations", {
            "vehicle": self.car.id, "pickup_branch": self.car.branch_id,
            "start_date": (d + timedelta(days=3)).isoformat(), "end_date": (d + timedelta(days=5)).isoformat(),
            "status": "completed", "total_price": "0.01", "base_price": "0.01", "user": self.admin.id,
            "discount_amount": "999999", "return_km": 5}, format="json")
        self.assertEqual(res.status_code, 201, res.content)
        r = Reservation.objects.get()
        self.assertEqual((r.status, r.user, r.return_km), ("pending", self.user, None))
        self.assertEqual(str(r.total_price), "2000.00")

    def test_customer_cannot_modify_vehicle_fields_via_patch(self):
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.patch(f"/api/v1/vehicles/{self.car.id}", {"daily_price": "1"},
                                           format="json").status_code, 403)
        self.car.refresh_from_db()
        self.assertEqual(self.car.daily_price, 1000)


class TokenSecurityTests(SecurityBase):
    def test_tampered_and_garbage_tokens_rejected(self):
        token = str(AccessToken.for_user(self.user))
        for bad in (token[:-3] + "abc", "garbage", token + "x", ""):
            self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {bad}")
            assert_unified(self, self.client.get("/api/v1/auth/me"), 401)

    def test_invalid_token_message_is_clean_turkish_not_dict_repr(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer bozuk")
        body = assert_unified(self, self.client.get("/api/v1/auth/me"), 401, "token_not_valid")
        self.assertEqual(body["detail"], "Oturumunuz geçersiz veya süresi dolmuş. Lütfen yeniden giriş yapın.")
        self.assertNotIn("ErrorDetail", body["detail"])
        self.client.credentials()
        body = assert_unified(self, self.client.post("/api/v1/auth/refresh", {"refresh": "bozuk"}, format="json"),
                              401, "token_not_valid")
        self.assertNotIn("ErrorDetail", body["detail"])

    def test_login_failure_code_and_message(self):
        res = self.client.post("/api/v1/auth/login", {"email": "u@x.com", "password": "yanlis"}, format="json")
        body = assert_unified(self, res, 401, "no_active_account")
        self.assertEqual(body["detail"], "E-posta veya parola hatalı.")

    def test_refresh_token_cannot_be_used_as_access(self):
        from rest_framework_simplejwt.tokens import RefreshToken
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(self.user)}")
        self.assertEqual(self.client.get("/api/v1/auth/me").status_code, 401)

    def test_deactivated_user_token_stops_working(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {AccessToken.for_user(self.user)}")
        self.assertEqual(self.client.get("/api/v1/auth/me").status_code, 200)
        self.user.is_active = False
        self.user.save()
        self.assertEqual(self.client.get("/api/v1/auth/me").status_code, 401)

    def test_password_never_in_any_response(self):
        self.client.force_authenticate(self.admin)
        for url in ("/api/v1/auth/me", "/api/v1/admin/users", f"/api/v1/admin/users/{self.user.id}"):
            body = self.client.get(url).content.decode()
            self.assertNotIn("password", body, url)
            self.assertNotIn("pbkdf2", body, url)


class HeadersAndCorsTests(SecurityBase):
    def test_security_headers(self):
        res = self.client.get("/api/v1/vehicles")
        self.assertEqual(res["X-Content-Type-Options"], "nosniff")
        self.assertEqual(res["X-Frame-Options"], "DENY")
        self.assertEqual(res["Referrer-Policy"], "same-origin")
        self.assertIn("camera=()", res["Permissions-Policy"])

    def test_auth_and_private_responses_not_cacheable(self):
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.get("/api/v1/auth/me")["Cache-Control"], "no-store")
        self.assertEqual(self.client.get("/api/v1/reservations")["Cache-Control"], "no-store")

    def test_cors_only_allowed_origins(self):
        ok = self.client.get("/api/v1/vehicles", HTTP_ORIGIN="http://localhost:5173")
        self.assertEqual(ok["Access-Control-Allow-Origin"], "http://localhost:5173")
        evil = self.client.get("/api/v1/vehicles", HTTP_ORIGIN="https://evil.example.com")
        self.assertNotIn("Access-Control-Allow-Origin", evil)
        self.assertNotIn("Access-Control-Allow-Credentials", ok)

    def test_only_json_renderer_no_browsable_api(self):
        res = self.client.get("/api/v1/vehicles", HTTP_ACCEPT="text/html")
        self.assertIn("application/json", res["Content-Type"])


class ProdSettingsTests(SimpleTestCase):
    def run_prod(self, **env):
        base = {k: v for k, v in os.environ.items()}
        base.update({"DJANGO_SETTINGS_MODULE": "config.settings.prod", "DATABASE_URL": "sqlite:///x.sqlite3"})
        base.update(env)
        return subprocess.run([sys.executable, "-c", "import django;django.setup()"], env=base,
                              capture_output=True, text=True, cwd=os.getcwd())

    def test_rejects_weak_secret_and_wildcard_hosts(self):
        good = dict(SECRET_KEY="x" * 60, ALLOWED_HOSTS="api.example.com", CORS_ALLOWED_ORIGINS="https://app.example.com")
        self.assertEqual(self.run_prod(**good).returncode, 0)
        self.assertIn("SECRET_KEY", self.run_prod(**{**good, "SECRET_KEY": "change-me-" + "x" * 50}).stderr)
        self.assertIn("SECRET_KEY", self.run_prod(**{**good, "SECRET_KEY": "kisa"}).stderr)
        self.assertIn("ALLOWED_HOSTS", self.run_prod(**{**good, "ALLOWED_HOSTS": "*"}).stderr)
        self.assertIn("https", self.run_prod(**{**good, "CORS_ALLOWED_ORIGINS": "http://app.example.com"}).stderr)
