from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from .validators import validate_image, validate_plate, validate_year


class Category(models.Model):
    name = models.CharField("ad", max_length=60, unique=True)
    description = models.TextField("açıklama", blank=True)
    min_age = models.PositiveSmallIntegerField("min. yaş", default=18)
    min_license_years = models.PositiveSmallIntegerField("min. ehliyet yılı", default=0)

    class Meta:
        verbose_name_plural = "categories"
        ordering = ["name"]

    def __str__(self):
        return self.name


class Branch(models.Model):
    name = models.CharField("ad", max_length=80, unique=True)
    city = models.CharField("şehir", max_length=60, db_index=True)
    address = models.CharField("adres", max_length=255)
    phone = models.CharField("telefon", max_length=20, blank=True)

    class Meta:
        verbose_name_plural = "branches"
        ordering = ["city", "name"]

    def __str__(self):
        return f"{self.name} ({self.city})"


class Vehicle(models.Model):
    class Transmission(models.TextChoices):
        MANUAL = "manual", "Manuel"
        AUTOMATIC = "automatic", "Otomatik"

    class Fuel(models.TextChoices):
        PETROL = "petrol", "Benzin"
        DIESEL = "diesel", "Dizel"
        HYBRID = "hybrid", "Hibrit"
        ELECTRIC = "electric", "Elektrik"
        LPG = "lpg", "LPG"

    class BodyType(models.TextChoices):
        SEDAN = "sedan", "Sedan"
        HATCHBACK = "hatchback", "Hatchback"
        SUV = "suv", "SUV"
        STATION = "station", "Station Wagon"
        VAN = "van", "Minivan"
        COUPE = "coupe", "Coupe"

    class Status(models.TextChoices):
        AVAILABLE = "available", "Müsait"
        RENTED = "rented", "Kirada"
        MAINTENANCE = "maintenance", "Bakımda"

    brand = models.CharField("marka", max_length=50, db_index=True)
    model = models.CharField("model", max_length=50)
    year = models.PositiveSmallIntegerField("yıl", validators=[validate_year])
    plate = models.CharField("plaka", max_length=15, unique=True, validators=[validate_plate])
    transmission = models.CharField(max_length=10, choices=Transmission.choices)
    fuel = models.CharField(max_length=10, choices=Fuel.choices)
    seats = models.PositiveSmallIntegerField("koltuk sayısı", validators=[MinValueValidator(1)])
    body_type = models.CharField(max_length=10, choices=BodyType.choices)
    mileage = models.PositiveIntegerField("kilometre", default=0, validators=[MaxValueValidator(1_000_000)],
                                          help_text="Aracın güncel kilometresi; iade alınınca otomatik güncellenir")
    daily_price = models.DecimalField("günlük fiyat", max_digits=10, decimal_places=2)
    weekly_price = models.DecimalField("haftalık fiyat", max_digits=10, decimal_places=2)
    monthly_price = models.DecimalField("aylık fiyat", max_digits=10, decimal_places=2)
    image = models.ImageField("görsel", upload_to="vehicles/", blank=True, null=True, validators=[validate_image])
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.AVAILABLE, db_index=True)
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="vehicles")
    branch = models.ForeignKey(Branch, on_delete=models.PROTECT, related_name="vehicles")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["brand", "model"]
        constraints = [
            models.CheckConstraint(condition=models.Q(daily_price__gt=0), name="vehicle_daily_price_gt_0"),
            models.CheckConstraint(condition=models.Q(weekly_price__gt=0), name="vehicle_weekly_price_gt_0"),
            models.CheckConstraint(condition=models.Q(monthly_price__gt=0), name="vehicle_monthly_price_gt_0"),
        ]
        indexes = [models.Index(fields=["status", "category"]), models.Index(fields=["daily_price"])]

    def save(self, *args, **kwargs):
        self.plate = self.plate.upper().strip()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.brand} {self.model} ({self.plate})"
