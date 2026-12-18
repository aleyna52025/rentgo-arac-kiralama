import re
import time
from datetime import date, timedelta
from types import SimpleNamespace

from django.core import mail
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from .models import EmailVerificationCode, User
from .permissions import IsAdmin, IsCustomer, IsOwnerOrStaff, IsStaff

PASSWORD = "Sup3r-Gizli-Parola!"


def make_user(email="u@example.com", role=User.Role.CUSTOMER, **kw):
    return User.objects.create_user(email, PASSWORD, role=role, **kw)


def reg_payload(**over):
    data = {
        "email": "yeni@example.com", "password": PASSWORD, "password2": PASSWORD,
        "first_name": "Yeni", "last_name": "Kullanıcı", "phone": "05550000000",
        "birth_date": "1998-04-10", "license_date": "2018-05-01",
    }
    data.update(over)
    return data


class AuthTestBase(APITestCase):
    def setUp(self):
        cache.clear()

    def login(self, email="u@example.com", password=PASSWORD):
        return self.client.post(reverse("auth-login"), {"email": email, "password": password}, format="json")

    def auth(self, user):
        res = self.login(user.email)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        return res.data


class RegisterTests(AuthTestBase):
    url = "/api/v1/auth/register"

    def test_register_success_and_password_hashed(self):
        res = self.client.post(self.url, reg_payload(), format="json")
        self.assertEqual(res.status_code, 201)
        self.assertNotIn("password", res.data)
        user = User.objects.get(email="yeni@example.com")
        self.assertNotEqual(user.password, PASSWORD)
        self.assertTrue(user.check_password(PASSWORD))

    def test_role_cannot_be_set_by_client(self):
        res = self.client.post(self.url, reg_payload(role="admin", is_staff=True, is_superuser=True), format="json")
        self.assertEqual(res.status_code, 201)
        user = User.objects.get(email="yeni@example.com")
        self.assertEqual(user.role, "customer")
        self.assertFalse(user.is_staff or user.is_superuser)

    def test_duplicate_email_case_insensitive(self):
        make_user("yeni@example.com")
        res = self.client.post(self.url, reg_payload(email="YENI@example.com"), format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("email", res.data["errors"])
        self.assertEqual(res.data["code"], "validation_error")

    def test_underage_rejected(self):
        young = (date.today() - timedelta(days=365 * 17)).isoformat()
        res = self.client.post(self.url, reg_payload(birth_date=young, license_date=date.today().isoformat()),
                               format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("birth_date", res.data["errors"])

    def test_license_before_age_18_rejected(self):
        res = self.client.post(self.url, reg_payload(license_date="2012-01-01"), format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("license_date", res.data["errors"])

    def test_future_license_rejected(self):
        future = (date.today() + timedelta(days=30)).isoformat()
        res = self.client.post(self.url, reg_payload(license_date=future), format="json")
        self.assertEqual(res.status_code, 400)

    def test_weak_password_rejected(self):
        res = self.client.post(self.url, reg_payload(password="12345678", password2="12345678"), format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("password", res.data["errors"])

    def test_password_mismatch(self):
        res = self.client.post(self.url, reg_payload(password2="baska-Parola-1"), format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("password2", res.data["errors"])

    def test_missing_fields_reported_per_field(self):
        res = self.client.post(self.url, {}, format="json")
        self.assertEqual(res.status_code, 400)
        for field in ("email", "password", "birth_date", "license_date"):
            self.assertIn(field, res.data["errors"])


class LoginTests(AuthTestBase):
    def test_login_returns_tokens_and_user(self):
        make_user()
        res = self.login()
        self.assertEqual(res.status_code, 200)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)
        self.assertEqual(res.data["user"]["email"], "u@example.com")

    def test_wrong_password_and_unknown_email_same_message(self):
        make_user()
        a = self.login(password="yanlis")
        b = self.login(email="yok@example.com")
        self.assertEqual(a.status_code, 401)
        self.assertEqual(b.status_code, 401)
        self.assertEqual(a.data["detail"], b.data["detail"])
        self.assertEqual(a.data["detail"], "E-posta veya parola hatalı.")

    def test_inactive_user_cannot_login(self):
        make_user(is_active=False)
        self.assertEqual(self.login().status_code, 401)

    def test_login_throttled_after_5_attempts(self):
        make_user()
        codes = [self.login(password="yanlis").status_code for _ in range(6)]
        self.assertEqual(codes[:5], [401] * 5)
        self.assertEqual(codes[5], 429)


class TokenFlowTests(AuthTestBase):
    def test_refresh_does_not_share_login_throttle(self):
        tokens = self.auth(make_user())
        for _ in range(5):
            self.client.post(reverse("auth-login"), {"email": "u@example.com", "password": "yanlis"}, format="json")
        self.assertEqual(self.client.post(reverse("auth-login"), {"email": "u@example.com", "password": "x"}, format="json").status_code, 429)
        refresh = tokens["refresh"]
        for _ in range(8):
            res = self.client.post("/api/v1/auth/refresh", {"refresh": refresh}, format="json")
            self.assertEqual(res.status_code, 200)
            refresh = res.data["refresh"]

    def test_refresh_and_logout_blacklists(self):
        user = make_user()
        tokens = self.auth(user)
        res = self.client.post("/api/v1/auth/refresh", {"refresh": tokens["refresh"]}, format="json")
        self.assertEqual(res.status_code, 200)
        new_refresh = res.data["refresh"]

        out = self.client.post("/api/v1/auth/logout", {"refresh": new_refresh}, format="json")
        self.assertEqual(out.status_code, 204)
        again = self.client.post("/api/v1/auth/refresh", {"refresh": new_refresh}, format="json")
        self.assertEqual(again.status_code, 401)

    def test_logout_requires_auth_and_valid_token(self):
        self.assertEqual(self.client.post("/api/v1/auth/logout", {"refresh": "x"}, format="json").status_code, 401)
        self.auth(make_user())
        res = self.client.post("/api/v1/auth/logout", {"refresh": "gecersiz"}, format="json")
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.data["code"], "invalid_token")


class MeTests(AuthTestBase):
    def test_me_requires_auth_with_unified_error(self):
        res = self.client.get("/api/v1/auth/me")
        self.assertEqual(res.status_code, 401)
        self.assertEqual(set(res.data), {"detail", "code", "errors"})

    def test_get_and_patch_me(self):
        user = make_user(birth_date=date(1990, 1, 1), license_date=date(2012, 1, 1))
        self.auth(user)
        self.assertEqual(self.client.get("/api/v1/auth/me").data["email"], user.email)
        res = self.client.patch("/api/v1/auth/me", {"phone": "05551112233", "email": "hack@x.com", "role": "admin"},
                                format="json")
        self.assertEqual(res.status_code, 200)
        user.refresh_from_db()
        self.assertEqual(user.phone, "05551112233")
        self.assertEqual(user.email, "u@example.com")
        self.assertEqual(user.role, "customer")

    def test_patch_me_validates_age(self):
        self.auth(make_user())
        young = (date.today() - timedelta(days=365 * 10)).isoformat()
        res = self.client.patch("/api/v1/auth/me", {"birth_date": young}, format="json")
        self.assertEqual(res.status_code, 400)


class ChangePasswordTests(AuthTestBase):
    url = "/api/v1/auth/change-password"

    def test_change_password_success_invalidates_refresh(self):
        user = make_user()
        tokens = self.auth(user)
        res = self.client.post(self.url, {"old_password": PASSWORD, "new_password": "Yepyeni-Parola-9!"},
                               format="json")
        self.assertEqual(res.status_code, 200)
        self.assertIn("access", res.data)
        new_refresh = self.client.post("/api/v1/auth/refresh", {"refresh": res.data["refresh"]}, format="json")
        self.assertEqual(new_refresh.status_code, 200)
        self.assertEqual(self.login(password="Yepyeni-Parola-9!").status_code, 200)
        r = self.client.post("/api/v1/auth/refresh", {"refresh": tokens["refresh"]}, format="json")
        self.assertEqual(r.status_code, 401)

    def test_wrong_old_password(self):
        self.auth(make_user())
        res = self.client.post(self.url, {"old_password": "yanlis", "new_password": "Yepyeni-Parola-9!"},
                               format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("old_password", res.data["errors"])

    def test_weak_new_password(self):
        self.auth(make_user())
        res = self.client.post(self.url, {"old_password": PASSWORD, "new_password": "123"}, format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("new_password", res.data["errors"])


class PermissionClassTests(AuthTestBase):
    def req(self, user):
        return SimpleNamespace(user=user, method="GET")

    def test_role_permissions(self):
        c, s, a = make_user("c@x.com"), make_user("s@x.com", User.Role.STAFF), make_user("a@x.com", User.Role.ADMIN)
        self.assertTrue(IsCustomer().has_permission(self.req(c), None))
        self.assertFalse(IsCustomer().has_permission(self.req(s), None))
        self.assertTrue(IsStaff().has_permission(self.req(s), None))
        self.assertTrue(IsStaff().has_permission(self.req(a), None))
        self.assertFalse(IsStaff().has_permission(self.req(c), None))
        self.assertTrue(IsAdmin().has_permission(self.req(a), None))
        self.assertFalse(IsAdmin().has_permission(self.req(s), None))

    def test_owner_or_staff_object_permission(self):
        owner, other = make_user("o@x.com"), make_user("t@x.com")
        staff = make_user("s@x.com", User.Role.STAFF)
        obj = SimpleNamespace(user=owner)
        perm = IsOwnerOrStaff()
        self.assertTrue(perm.has_object_permission(self.req(owner), None, obj))
        self.assertTrue(perm.has_object_permission(self.req(staff), None, obj))
        self.assertFalse(perm.has_object_permission(self.req(other), None, obj))


class EmailVerificationTests(AuthTestBase):
    def register(self, **over):
        res = self.client.post("/api/v1/auth/register", reg_payload(**over), format="json")
        self.assertEqual(res.status_code, 201, res.data)
        return res

    def last_code(self):
        return re.search(r"\b(\d{6})\b", mail.outbox[-1].subject).group(1)

    def verify(self, code, email="yeni@example.com"):
        return self.client.post("/api/v1/auth/verify-email", {"email": email, "code": code}, format="json")

    def wrong(self, code):
        return f"{(int(code) + 1) % 1_000_000:06d}"

    def test_register_sends_code_and_blocks_login(self):
        res = self.register()
        self.assertTrue(res.data["email_sent"])
        self.assertFalse(res.data["email_verified"])
        self.assertNotIn("access", res.data)
        self.assertEqual(len(mail.outbox), 1)
        msg = mail.outbox[0]
        self.assertEqual(msg.to, ["yeni@example.com"])
        self.assertIn(self.last_code(), msg.body)
        self.assertTrue(msg.alternatives)
        code = EmailVerificationCode.objects.get(user__email="yeni@example.com").code_hash
        self.assertNotIn(self.last_code(), code)

        res = self.login("yeni@example.com")
        self.assertEqual((res.status_code, res.data["code"]), (403, "email_not_verified"))
        self.assertNotIn("access", res.data)

    def test_wrong_password_still_401_for_unverified(self):
        self.register()
        res = self.login("yeni@example.com", "yanlis-parola")
        self.assertEqual(res.status_code, 401)

    def test_verify_returns_tokens_and_allows_login(self):
        self.register()
        res = self.verify(f" {self.last_code()} ")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertIn("access", res.data)
        self.assertTrue(res.data["user"]["email_verified"])
        self.assertFalse(EmailVerificationCode.objects.exists())
        self.assertEqual(self.login("yeni@example.com").status_code, 200)
        again = self.verify("123456")
        self.assertEqual((again.status_code, again.data["code"]), (400, "already_verified"))

    def test_wrong_code_counts_attempts_then_locks(self):
        self.register()
        code = self.last_code()
        for left in (4, 3, 2, 1):
            res = self.verify(self.wrong(code))
            self.assertEqual((res.status_code, res.data["code"]), (400, "invalid_code"))
            self.assertIn(f"{left} deneme", res.data["detail"])
        self.verify(self.wrong(code))
        res = self.verify(code)
        self.assertEqual((res.status_code, res.data["code"]), (400, "too_many_attempts"))
        self.assertFalse(User.objects.get(email="yeni@example.com").email_verified)

    def test_expired_code(self):
        self.register()
        EmailVerificationCode.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
        res = self.verify(self.last_code())
        self.assertEqual((res.status_code, res.data["code"]), (400, "code_expired"))

    def test_resend_cooldown_and_new_code_replaces_old(self):
        self.register()
        old = self.last_code()
        url = "/api/v1/auth/resend-verification"
        res = self.client.post(url, {"email": "yeni@example.com"}, format="json")
        self.assertEqual((res.status_code, res.data["code"]), (429, "resend_too_soon"))
        EmailVerificationCode.objects.update(sent_at=timezone.now() - timedelta(minutes=2))
        res = self.client.post(url, {"email": "yeni@example.com"}, format="json")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(mail.outbox), 2)
        new = self.last_code()
        if new != old:
            self.assertEqual(self.verify(old).data["code"], "invalid_code")
        self.assertEqual(self.verify(new).status_code, 200)

    def test_resend_does_not_reveal_accounts(self):
        make_user("var@example.com")
        url = "/api/v1/auth/resend-verification"
        a = self.client.post(url, {"email": "yok@example.com"}, format="json")
        b = self.client.post(url, {"email": "var@example.com"}, format="json")
        self.assertEqual((a.status_code, a.data), (b.status_code, b.data))
        self.assertEqual(len(mail.outbox), 0)

    def test_unknown_email_and_bad_format(self):
        self.assertEqual(self.verify("123456", "yok@example.com").data["code"], "invalid_code")
        res = self.verify("12ab")
        self.assertEqual(res.status_code, 400)
        self.assertIn("code", res.data["errors"])

    def test_admin_created_users_are_verified(self):
        self.assertTrue(make_user("p@example.com", role=User.Role.STAFF).email_verified)


class TwoStepLoginTests(AuthTestBase):
    EMAIL = "ali@gmail.com"

    def setUp(self):
        super().setUp()
        self.user = make_user(self.EMAIL, first_name="Ali")

    def start(self, password=PASSWORD):
        return self.client.post(reverse("auth-login"), {"email": self.EMAIL, "password": password}, format="json")

    def last_code(self):
        return re.search(r"\b(\d{6})\b", mail.outbox[-1].subject).group(1)

    def verify(self, challenge, code):
        return self.client.post("/api/v1/auth/login/verify", {"challenge": challenge, "code": code}, format="json")

    def test_login_sends_code_instead_of_tokens(self):
        res = self.start()
        self.assertEqual(res.status_code, 202)
        self.assertEqual((res.data["code_required"], res.data["email"], res.data["email_sent"]), (True, self.EMAIL, True))
        self.assertNotIn("access", res.data)
        self.assertNotIn("refresh", res.data)
        msg = mail.outbox[-1]
        self.assertEqual(msg.to, [self.EMAIL])
        self.assertIn("giriş kodunuz", msg.subject)
        self.assertIn(self.last_code(), msg.body)

    def test_code_with_challenge_logs_in_once(self):
        challenge = self.start().data["challenge"]
        code = self.last_code()
        res = self.verify(challenge, code)
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data["user"]["email"], self.EMAIL)
        me = self.client.get("/api/v1/auth/me", HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        self.assertEqual(me.status_code, 200)
        self.user.refresh_from_db()
        self.assertIsNotNone(self.user.last_login)
        again = self.verify(challenge, code)
        self.assertEqual((again.status_code, again.data["code"]), (400, "code_expired"))

    def test_wrong_password_sends_nothing(self):
        res = self.start("yanlis-parola")
        self.assertEqual(res.status_code, 401)
        self.assertEqual(len(mail.outbox), 0)

    def test_code_alone_or_forged_challenge_rejected(self):
        self.start()
        code = self.last_code()
        res = self.verify("sahte.bilet", code)
        self.assertEqual((res.status_code, res.data["code"]), (400, "login_expired"))
        res = self.client.post("/api/v1/auth/verify-email", {"email": self.EMAIL, "code": code}, format="json")
        self.assertEqual(res.data["code"], "already_verified")
        self.assertNotIn("access", res.data)

    def test_challenge_invalid_after_password_change_or_expiry(self):
        challenge = self.start().data["challenge"]
        code = self.last_code()
        self.user.set_password("Baska-Parola-77!")
        self.user.save()
        self.assertEqual(self.verify(challenge, code).data["code"], "login_expired")

    def test_expired_challenge(self):
        from unittest import mock

        challenge = self.start().data["challenge"]
        later = time.time() + 16 * 60
        with mock.patch("django.core.signing.time.time", return_value=later):
            res = self.verify(challenge, self.last_code())
        self.assertEqual(res.data["code"], "login_expired")

    def test_attempt_limit(self):
        challenge = self.start().data["challenge"]
        code = self.last_code()
        wrong = f"{(int(code) + 1) % 1_000_000:06d}"
        for _ in range(5):
            self.assertEqual(self.verify(challenge, wrong).data["code"], "invalid_code")
        self.assertEqual(self.verify(challenge, code).data["code"], "too_many_attempts")

    def test_resend_with_challenge(self):
        challenge = self.start().data["challenge"]
        old = self.last_code()
        url = "/api/v1/auth/login/resend"
        self.assertEqual(self.client.post(url, {"challenge": challenge}, format="json").status_code, 429)
        EmailVerificationCode.objects.update(sent_at=timezone.now() - timedelta(minutes=2))
        self.assertEqual(self.client.post(url, {"challenge": challenge}, format="json").status_code, 200)
        new = self.last_code()
        if new != old:
            self.assertEqual(self.verify(challenge, old).data["code"], "invalid_code")
        self.assertEqual(self.verify(challenge, new).status_code, 200)

    def test_quick_second_login_reuses_valid_code(self):
        self.start()
        code = self.last_code()
        second = self.start()
        self.assertEqual(second.status_code, 202)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(self.verify(second.data["challenge"], code).status_code, 200)

    def test_reserved_domain_accounts_skip_second_step(self):
        make_user("personel@example.com", role=User.Role.STAFF)
        res = self.login("personel@example.com")
        self.assertEqual(res.status_code, 200)
        self.assertIn("access", res.data)
        self.assertEqual(len(mail.outbox), 0)

    @override_settings(LOGIN_CODE_REQUIRED=False)
    def test_can_be_disabled_by_setting(self):
        self.assertEqual(self.start().status_code, 200)

    def test_new_registration_then_every_login_needs_code(self):
        self.client.post("/api/v1/auth/register", reg_payload(email="yeni@gmail.com"), format="json")
        verified = self.client.post("/api/v1/auth/verify-email",
                                    {"email": "yeni@gmail.com", "code": self.last_code()}, format="json")
        self.assertEqual(verified.status_code, 200)
        res = self.client.post(reverse("auth-login"), {"email": "yeni@gmail.com", "password": PASSWORD}, format="json")
        self.assertEqual(res.status_code, 202)


class PasswordResetTests(AuthTestBase):
    EMAIL = "unutkan@example.com"
    NEW = "Yepyeni-Parola-42!"

    def setUp(self):
        super().setUp()
        self.user = make_user(self.EMAIL)

    def request_reset(self, email=EMAIL):
        return self.client.post("/api/v1/auth/password-reset", {"email": email}, format="json")

    def confirm(self, code, password=NEW, email=EMAIL):
        return self.client.post("/api/v1/auth/password-reset/confirm",
                                {"email": email, "code": code, "new_password": password}, format="json")

    def last_code(self):
        return re.search(r"\b(\d{6})\b", mail.outbox[-1].subject).group(1)

    def test_request_sends_code(self):
        res = self.request_reset()
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        msg = mail.outbox[0]
        self.assertEqual(msg.to, [self.EMAIL])
        self.assertIn("parola sıfırlama", msg.subject)
        self.assertIn(self.last_code(), msg.body)

    def test_unknown_email_gets_same_answer_and_no_mail(self):
        known = self.request_reset()
        unknown = self.request_reset("yok@example.com")
        self.assertEqual((unknown.status_code, unknown.data), (known.status_code, known.data))
        self.assertEqual(len(mail.outbox), 1)

    def test_reset_changes_password_and_revokes_sessions(self):
        old_refresh = self.login(self.EMAIL).data["refresh"]
        self.request_reset()
        code = self.last_code()
        res = self.confirm(code)
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(self.login(self.EMAIL).status_code, 401)
        self.assertEqual(self.login(self.EMAIL, self.NEW).status_code, 200)
        refreshed = self.client.post(reverse("auth-refresh"), {"refresh": old_refresh}, format="json")
        self.assertEqual(refreshed.status_code, 401)
        again = self.confirm(code, "Baska-Parola-99!")
        self.assertEqual((again.status_code, again.data["code"]), (400, "code_expired"))

    def test_wrong_code_counts_attempts_and_keeps_password(self):
        self.request_reset()
        code = self.last_code()
        wrong = f"{(int(code) + 1) % 1_000_000:06d}"
        res = self.confirm(wrong)
        self.assertEqual((res.status_code, res.data["code"]), (400, "invalid_code"))
        self.assertIn("4 deneme", res.data["detail"])
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(PASSWORD))

    def test_weak_password_rejected_without_burning_code(self):
        self.request_reset()
        code = self.last_code()
        res = self.confirm(code, "12345678")
        self.assertEqual((res.status_code, res.data["code"]), (400, "validation_error"))
        self.assertIn("new_password", res.data["errors"])
        self.assertEqual(self.confirm(code).status_code, 200)

    def test_unknown_email_confirm_fails_like_expired_code(self):
        res = self.confirm("123456", email="yok@example.com")
        self.assertEqual((res.status_code, res.data["code"]), (400, "code_expired"))

    def test_reset_code_is_not_an_email_verification_code(self):
        self.client.post("/api/v1/auth/register", reg_payload(), format="json")
        self.request_reset("yeni@example.com")
        res = self.client.post("/api/v1/auth/verify-email", {"email": "yeni@example.com", "code": self.last_code()},
                               format="json")
        self.assertEqual((res.status_code, res.data["code"]), (400, "code_expired"))
        self.assertFalse(User.objects.get(email="yeni@example.com").email_verified)

    def test_reset_verifies_unconfirmed_email(self):
        self.client.post("/api/v1/auth/register", reg_payload(), format="json")
        self.request_reset("yeni@example.com")
        self.assertEqual(self.confirm(self.last_code(), email="yeni@example.com").status_code, 200)
        self.assertTrue(User.objects.get(email="yeni@example.com").email_verified)
        self.assertEqual(self.login("yeni@example.com", self.NEW).status_code, 200)

    def test_repeated_request_within_cooldown_sends_one_mail(self):
        self.assertEqual(self.request_reset().status_code, 200)
        self.assertEqual(self.request_reset().status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
