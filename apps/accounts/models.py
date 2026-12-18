from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create(self, email, password, **extra):
        if not email:
            raise ValueError("E-posta zorunludur.")
        user = self.model(email=self.normalize_email(email).lower(), **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra):
        extra.setdefault("role", User.Role.CUSTOMER)
        return self._create(email, password, **extra)

    def create_superuser(self, email, password=None, **extra):
        extra.setdefault("role", User.Role.ADMIN)
        extra["is_staff"] = True
        extra["is_superuser"] = True
        return self._create(email, password, **extra)


class User(AbstractUser):
    class Role(models.TextChoices):
        CUSTOMER = "customer", "Müşteri"
        OWNER = "owner", "Araç Sahibi"
        STAFF = "staff", "Personel"
        MANAGER = "manager", "Şube Yöneticisi"
        ADMIN = "admin", "Yönetici"

    username = None
    email = models.EmailField("e-posta", unique=True)
    phone = models.CharField("telefon", max_length=20, blank=True)
    birth_date = models.DateField("doğum tarihi", null=True, blank=True)
    license_date = models.DateField("ehliyet alım tarihi", null=True, blank=True)
    role = models.CharField("rol", max_length=10, choices=Role.choices, default=Role.CUSTOMER, db_index=True)
    branch = models.ForeignKey("vehicles.Branch", verbose_name="şube", null=True, blank=True,
                               on_delete=models.PROTECT, related_name="managers")

    email_verified = models.BooleanField("e-posta doğrulandı", default=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []
    objects = UserManager()

    def __str__(self):
        return self.email


class EmailVerificationCode(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="email_code")
    purpose = models.CharField(max_length=10, default="verify")
    code_hash = models.CharField(max_length=64)
    expires_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    sent_at = models.DateTimeField()

    class Meta:
        verbose_name = "e-posta doğrulama kodu"
        verbose_name_plural = "e-posta doğrulama kodları"

    def __str__(self):
        return f"{self.user.email} ({self.expires_at:%d.%m.%Y %H:%M}'e kadar)"
