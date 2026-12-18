from datetime import timedelta
from pathlib import Path

import environ

BASE_DIR = Path(__file__).resolve().parent.parent.parent

env = environ.Env()
environ.Env.read_env(BASE_DIR / ".env")

SECRET_KEY = env("SECRET_KEY")
DEBUG = env.bool("DEBUG", default=False)
ALLOWED_HOSTS = env.list("ALLOWED_HOSTS", default=[])

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "rest_framework_simplejwt.token_blacklist",
    "django_filters",
    "corsheaders",
    "drf_spectacular",
    "apps.accounts",
    "apps.vehicles",
    "apps.reservations",
    "apps.reviews",
    "apps.owners",
    "apps.core",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "apps.core.middleware.ApiSecurityHeadersMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.locale.LocaleMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

DATABASES = {"default": env.db("DATABASE_URL")}
DATABASES["default"]["CONN_MAX_AGE"] = 60

AUTH_USER_MODEL = "accounts.User"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 8}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "tr"
LANGUAGES = [("tr", "Türkçe"), ("en", "English")]
TIME_ZONE = "Europe/Istanbul"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework_simplejwt.authentication.JWTAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": [
        "rest_framework.parsers.JSONParser",
        "rest_framework.parsers.MultiPartParser",
        "rest_framework.parsers.FormParser",
    ],
    "DEFAULT_PAGINATION_CLASS": "apps.core.pagination.StandardPagination",
    "PAGE_SIZE": 12,
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.OrderingFilter",
        "rest_framework.filters.SearchFilter",
    ],
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "apps.core.exceptions.api_exception_handler",
    "NUM_PROXIES": env.int("NUM_PROXIES", default=0),
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "2000/hour",
        "user": "5000/hour",
        "login": "5/minute",
        "refresh": "60/minute",
        "register": "10/hour",
        "contact": "5/hour",
        "messages": "30/hour",
        "email_verify": "10/minute",
        "email_resend": "10/hour",
    },
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=env.int("ACCESS_TOKEN_MINUTES", default=15)),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=env.int("REFRESH_TOKEN_DAYS", default=7)),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
}

ENABLE_DOCS = env.bool("ENABLE_DOCS", default=True)

API_DESCRIPTION = """
Online Araç Kiralama ve Rezervasyon Sistemi - backend API (`/api/v1`).

**Kimlik doğrulama:** `POST /auth/login` ile alınan `access` token her istekte
`Authorization: Bearer <access>` başlığıyla gönderilir. Access 15 dk geçerlidir; süresi dolunca
`POST /auth/refresh` ile yenilenir. Swagger'da sağ üstteki **Authorize** düğmesine yalnızca access token'ı yapıştırın.

**Roller:** `customer` (müşteri), `staff` (personel), `admin` (yönetici; personelin tüm yetkilerine sahiptir).
Her uç noktanın açıklamasında gereken yetki belirtilmiştir. Herkese açık uçlar: araç/kategori/şube/ek hizmet
listeleri, araç arama, yorum listesi, kayıt, giriş, iletişim.

**Hata biçimi (tüm hatalarda aynı):**
```json
{"detail": "Girilen bilgilerde hata var.", "code": "validation_error", "errors": {"email": ["Bu alan zorunlu."]}}
```
`400` doğrulama, `401` giriş gerekli/token geçersiz, `403` yetki yok, `404` bulunamadı, `409` iş kuralı çakışması
(araç dolu, geçersiz durum geçişi, silinemez kayıt), `429` çok fazla istek, `500` beklenmeyen sunucu hatası.

**Sayfalama:** liste uçları `{"count", "next", "previous", "results"}` döner (`?page=`, `?page_size=`).
"""

SPECTACULAR_SETTINGS = {
    "TITLE": "Online Araç Kiralama ve Rezervasyon API",
    "DESCRIPTION": API_DESCRIPTION,
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
    "SERVE_PERMISSIONS": ["rest_framework.permissions.AllowAny"],
    "SERVE_AUTHENTICATION": [],
    "SWAGGER_UI_SETTINGS": {"persistAuthorization": True, "displayRequestDuration": True, "docExpansion": "none"},
    "TAGS": [
        {"name": "Auth", "description": "Kayıt, giriş, token yenileme, profil"},
        {"name": "Vehicles", "description": "Araçlar ve müsaitlik araması"},
        {"name": "Categories"}, {"name": "Branches"}, {"name": "Extra services"},
        {"name": "Reservations", "description": "Fiyat önizleme, rezervasyon, durum geçişleri, ödeme"},
        {"name": "Coupons"}, {"name": "Reviews"}, {"name": "Contact"},
        {"name": "Admin", "description": "Yönetim paneli uçları"},
        {"name": "Branch manager", "description": "Şube yöneticisi: şubenin rezervasyonları, mesajları, araç başvuruları"},
        {"name": "Vehicle owner", "description": "Araç sahibi: aracını kiraya verme başvurusu, kiralamalar ve kazanç"},
    ],
    "ENUM_NAME_OVERRIDES": {
        "ApplicationStatusEnum": "apps.owners.models.VehicleApplication.Status",
        "ReservationStatusEnum": "apps.reservations.models.Reservation.Status",
        "VehicleStatusEnum": "apps.vehicles.models.Vehicle.Status",
    },
}

CORS_ALLOWED_ORIGINS = env.list("CORS_ALLOWED_ORIGINS", default=["http://localhost:3000", "http://localhost:5173", "http://localhost:5180"])
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOW_CREDENTIALS = False
CORS_URLS_REGEX = r"^/api/.*$"

SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "same-origin"
SECURE_CROSS_ORIGIN_OPENER_POLICY = "same-origin"
X_FRAME_OPTIONS = "DENY"

DATA_UPLOAD_MAX_MEMORY_SIZE = 2 * 1024 * 1024
FILE_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024
DATA_UPLOAD_MAX_NUMBER_FIELDS = 200

ADMIN_URL = env("ADMIN_URL", default="django-admin/")

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {"std": {"format": "{asctime} {levelname} {name} {message}", "style": "{"}},
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "std"}},
    "root": {"handlers": ["console"], "level": "INFO"},
}

OWNER_COMMISSION_RATE = env.float("OWNER_COMMISSION_RATE", default=20.0)

EMAIL_HOST_USER = env("EMAIL_HOST_USER", default="").strip()
EMAIL_HOST_PASSWORD = "".join(env("EMAIL_HOST_PASSWORD", default="").split())
EMAIL_BACKEND = env("EMAIL_BACKEND", default=(
    "django.core.mail.backends.smtp.EmailBackend" if EMAIL_HOST_USER else "django.core.mail.backends.console.EmailBackend"))
EMAIL_HOST = env("EMAIL_HOST", default="smtp.gmail.com")
EMAIL_PORT = env.int("EMAIL_PORT", default=587)
EMAIL_USE_TLS = env.bool("EMAIL_USE_TLS", default=True)
EMAIL_TIMEOUT = 15
LOGIN_CODE_REQUIRED = env.bool("LOGIN_CODE_REQUIRED", default=True)
DEFAULT_FROM_EMAIL = env("DEFAULT_FROM_EMAIL", default=f"RentGo <{EMAIL_HOST_USER or 'no-reply@rentgo.example'}>")
