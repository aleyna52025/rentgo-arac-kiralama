from django.core.exceptions import ImproperlyConfigured

from .base import *

DEBUG = False

if len(SECRET_KEY) < 40 or SECRET_KEY.startswith("change-me"):
    raise ImproperlyConfigured("Prod için en az 40 karakterlik, rastgele bir SECRET_KEY gerekir.")
if not ALLOWED_HOSTS or "*" in ALLOWED_HOSTS:
    raise ImproperlyConfigured("Prod'da ALLOWED_HOSTS açıkça verilmeli ('*' olamaz).")
if any(o.startswith("http://") and "localhost" not in o for o in CORS_ALLOWED_ORIGINS):
    raise ImproperlyConfigured("Prod'da CORS_ALLOWED_ORIGINS yalnızca https olmalıdır.")

CSRF_TRUSTED_ORIGINS = env.list("CSRF_TRUSTED_ORIGINS", default=[])
SECURE_SSL_REDIRECT = env.bool("SECURE_SSL_REDIRECT", default=True)
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
