from decimal import Decimal

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q

from apps.vehicles.models import Vehicle
from apps.vehicles.validators import validate_image, validate_plate, validate_year


class VehicleApplication(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "İncelemede"
        APPROVED = "approved", "Onaylandı"
        REJECTED = "rejected", "Reddedildi"
        WITHDRAWN = "withdrawn", "Geri çekildi"

    OPEN_STATUSES = ("pending", "approved")

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="vehicle_applications")
    branch = models.ForeignKey("vehicles.Branch", verbose_name="şube", on_delete=models.PROTECT,
                               related_name="vehicle_applications")
    category = models.ForeignKey("vehicles.Category", verbose_name="kategori", on_delete=models.PROTECT,
                                 related_name="vehicle_applications")

    brand = models.CharField("marka", max_length=50)
    model = models.CharField("model", max_length=50)
    year = models.PositiveSmallIntegerField("yıl", validators=[validate_year])
    plate = models.CharField("plaka", max_length=15, validators=[validate_plate], db_index=True)
    transmission = models.CharField("vites", max_length=10, choices=Vehicle.Transmission.choices)
    fuel = models.CharField("yakıt", max_length=10, choices=Vehicle.Fuel.choices)
    seats = models.PositiveSmallIntegerField("koltuk sayısı", validators=[MinValueValidator(2), MaxValueValidator(9)])
    body_type = models.CharField("kasa tipi", max_length=10, choices=Vehicle.BodyType.choices)
    mileage = models.PositiveIntegerField("kilometre", validators=[MaxValueValidator(1_000_000)])
    daily_price = models.DecimalField("günlük kiralama bedeli", max_digits=10, decimal_places=2,
                                      validators=[MinValueValidator(Decimal("500")), MaxValueValidator(Decimal("50000"))])
    commission_rate = models.DecimalField("komisyon oranı (%)", max_digits=5, decimal_places=2,
                                          help_text="Başvuru anındaki oran; sonradan değişse de bu araç için sabit kalır")
    photo = models.ImageField("araç fotoğrafı", upload_to="applications/%Y/%m/", validators=[validate_image])
    note = models.TextField("araç sahibinin notu", blank=True, max_length=1000)

    status = models.CharField("durum", max_length=10, choices=Status.choices, default=Status.PENDING, db_index=True)
    review_note = models.CharField("şube değerlendirmesi", max_length=500, blank=True)
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, verbose_name="inceleyen", null=True, blank=True,
                                    on_delete=models.SET_NULL, related_name="reviewed_vehicle_applications")
    reviewed_at = models.DateTimeField("inceleme zamanı", null=True, blank=True)
    vehicle = models.OneToOneField(Vehicle, verbose_name="filo aracı", null=True, blank=True,
                                   on_delete=models.SET_NULL, related_name="owner_application")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        verbose_name = "araç kiralama başvurusu"
        verbose_name_plural = "araç kiralama başvuruları"
        constraints = [
            models.UniqueConstraint(fields=["plate"], condition=Q(status__in=["pending", "approved"]),
                                    name="uniq_open_application_per_plate"),
            models.CheckConstraint(condition=Q(daily_price__gt=0), name="application_daily_price_gt_0"),
            models.CheckConstraint(condition=Q(commission_rate__gte=0) & Q(commission_rate__lte=100),
                                   name="application_commission_0_100"),
        ]
        indexes = [models.Index(fields=["branch", "status"])]

    def save(self, *args, **kwargs):
        self.plate = " ".join(self.plate.upper().split())
        super().save(*args, **kwargs)

    def __str__(self):
        return f"#{self.pk} {self.brand} {self.model} ({self.plate}) - {self.get_status_display()}"
