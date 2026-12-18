import logging
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import update_last_login
from django.core import signing
from django.core.mail import EmailMultiAlternatives
from django.db import transaction
from django.template.loader import render_to_string
from django.utils import timezone
from django.utils.crypto import constant_time_compare, salted_hmac
from rest_framework import exceptions, status
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken

from apps.core.i18n import is_english, translate


class InvalidRefreshToken(Exception):
    pass


def blacklist_refresh_token(raw_token: str) -> None:
    try:
        RefreshToken(raw_token).blacklist()
    except TokenError as exc:
        raise InvalidRefreshToken(str(exc))


def revoke_all_tokens(user) -> None:
    for token in OutstandingToken.objects.filter(user=user):
        try:
            RefreshToken(token.token).blacklist()
        except TokenError:
            pass


def change_password(user, new_password: str) -> None:
    user.set_password(new_password)
    user.save(update_fields=["password"])
    revoke_all_tokens(user)


logger = logging.getLogger(__name__)

CODE_TTL = timedelta(minutes=15)
MAX_ATTEMPTS = 5
RESEND_COOLDOWN = timedelta(seconds=60)


class VerificationError(exceptions.APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_code = "invalid_code"


class ResendTooSoon(exceptions.APIException):
    status_code = status.HTTP_429_TOO_MANY_REQUESTS
    default_code = "resend_too_soon"


class EmailNotVerified(exceptions.APIException):
    status_code = status.HTTP_403_FORBIDDEN
    default_code = "email_not_verified"
    default_detail = "E-posta adresinizi doğrulamadan giriş yapamazsınız. E-postanıza gönderilen kodu girin."


CODE_SALTS = {"verify": "rentgo.email-verification", "reset": "rentgo.password-reset"}


def _hash(user, code, purpose="verify"):
    return salted_hmac(CODE_SALTS[purpose], f"{user.pk}:{code}").hexdigest()


MAIL_KINDS = {
    "verify": ("RentGo doğrulama kodunuz: {code}", "accounts/email/verify"),
    "login": ("RentGo giriş kodunuz: {code}", "accounts/email/login"),
    "reset": ("RentGo parola sıfırlama kodunuz: {code}", "accounts/email/reset"),
}


def _send(user, code, kind="verify"):
    subject, template = MAIL_KINDS[kind]
    if is_english():
        subject, template = translate(subject), f"{template}_en"
    context = {"name": user.first_name or user.email, "code": code, "minutes": int(CODE_TTL.total_seconds() // 60)}
    mail = EmailMultiAlternatives(
        subject=subject.format(code=code),
        body=render_to_string(f"{template}.txt", context),
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[user.email],
    )
    mail.attach_alternative(render_to_string(f"{template}.html", context), "text/html")
    mail.send()


def send_verification_code(user, *, respect_cooldown=True, kind="verify"):
    from .models import EmailVerificationCode

    now = timezone.now()
    purpose = "reset" if kind == "reset" else "verify"
    existing = EmailVerificationCode.objects.filter(user=user).first()
    if respect_cooldown and existing and existing.purpose == purpose and now - existing.sent_at < RESEND_COOLDOWN:
        wait = int((RESEND_COOLDOWN - (now - existing.sent_at)).total_seconds()) + 1
        raise ResendTooSoon(f"Yeni kod istemek için {wait} saniye bekleyin.")
    code = f"{secrets.randbelow(1_000_000):06d}"
    EmailVerificationCode.objects.update_or_create(
        user=user, defaults={"purpose": purpose, "code_hash": _hash(user, code, purpose), "expires_at": now + CODE_TTL, "attempts": 0, "sent_at": now})
    try:
        _send(user, code, kind)
    except Exception:
        logger.exception("Doğrulama e-postası gönderilemedi: %s", user.email)
        return False
    return True


def resend_verification_code(email):
    from .models import User

    user = User.objects.filter(email__iexact=email.strip(), email_verified=False, is_active=True).first()
    if user is None:
        return True
    return send_verification_code(user)


def verify_email(email, code):
    from .models import User

    user = User.objects.filter(email__iexact=email.strip(), is_active=True).first()
    if user is None:
        raise VerificationError("Kod hatalı veya süresi dolmuş.")
    if user.email_verified:
        raise VerificationError("Bu e-posta adresi zaten doğrulanmış. Giriş yapabilirsiniz.", code="already_verified")

    _check_code(user, code, on_success=lambda: _mark_verified(user))
    return user


def _mark_verified(user):
    user.email_verified = True
    user.save(update_fields=["email_verified"])


def _check_code(user, code, on_success, purpose="verify"):
    from .models import EmailVerificationCode

    error = None
    with transaction.atomic():
        record = EmailVerificationCode.objects.select_for_update().filter(user=user).first()
        if record is None or record.purpose != purpose or record.expires_at < timezone.now():
            error = VerificationError("Kodun süresi dolmuş. Yeni kod isteyin.", code="code_expired")
        elif record.attempts >= MAX_ATTEMPTS:
            error = VerificationError("Çok fazla hatalı deneme yapıldı. Yeni kod isteyin.", code="too_many_attempts")
        elif not constant_time_compare(record.code_hash, _hash(user, code.strip(), purpose)):
            record.attempts += 1
            record.save(update_fields=["attempts"])
            left = MAX_ATTEMPTS - record.attempts
            error = VerificationError(f"Kod hatalı. {left} deneme hakkınız kaldı." if left else "Kod hatalı. Yeni kod isteyin.")
        else:
            on_success()
            record.delete()
    if error:
        raise error


def tokens_for(user):
    refresh = RefreshToken.for_user(user)
    return {"refresh": str(refresh), "access": str(refresh.access_token)}


LOGIN_CHALLENGE_SALT = "rentgo.login-challenge"
UNDELIVERABLE_EMAIL_DOMAINS = frozenset({"example.com", "example.org", "example.net"})


def login_code_required(user):
    if not getattr(settings, "LOGIN_CODE_REQUIRED", True):
        return False
    return user.email.rsplit("@", 1)[-1].lower() not in UNDELIVERABLE_EMAIL_DOMAINS


def _password_fingerprint(user):
    return salted_hmac(LOGIN_CHALLENGE_SALT, user.password).hexdigest()[:20]


def start_login(user):
    try:
        sent = send_verification_code(user, kind="login")
    except ResendTooSoon:
        sent = True
    challenge = signing.dumps({"u": user.pk, "p": _password_fingerprint(user)}, salt=LOGIN_CHALLENGE_SALT)
    return challenge, sent


def _user_from_challenge(challenge):
    from .models import User

    expired = VerificationError("Giriş oturumunun süresi doldu. Lütfen tekrar giriş yapın.", code="login_expired")
    try:
        data = signing.loads(challenge, salt=LOGIN_CHALLENGE_SALT, max_age=CODE_TTL)
    except signing.BadSignature:
        raise expired
    user = User.objects.filter(pk=data.get("u"), is_active=True).first()
    if user is None or not constant_time_compare(data.get("p", ""), _password_fingerprint(user)):
        raise expired
    return user


def verify_login(challenge, code):
    user = _user_from_challenge(challenge)
    _check_code(user, code, on_success=lambda: update_last_login(None, user))
    return user


def resend_login_code(challenge):
    return send_verification_code(_user_from_challenge(challenge), kind="login")


def request_password_reset(email):
    from .models import User

    user = User.objects.filter(email__iexact=email.strip(), is_active=True).first()
    if user is None:
        return True
    try:
        return send_verification_code(user, kind="reset")
    except ResendTooSoon:
        return True


def reset_password(email, code, new_password):
    from django.contrib.auth.password_validation import validate_password
    from django.core.exceptions import ValidationError as DjangoValidationError
    from rest_framework.exceptions import ValidationError

    from .models import User

    user = User.objects.filter(email__iexact=email.strip(), is_active=True).first()
    if user is None:
        raise VerificationError("Kodun süresi dolmuş. Yeni kod isteyin.", code="code_expired")

    def apply():
        try:
            validate_password(new_password, user)
        except DjangoValidationError as exc:
            raise ValidationError({"new_password": list(exc.messages)})
        user.set_password(new_password)
        user.email_verified = True
        user.save(update_fields=["password", "email_verified"])

    _check_code(user, code, on_success=apply, purpose="reset")
    revoke_all_tokens(user)
    return user
