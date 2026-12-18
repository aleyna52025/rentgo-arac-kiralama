import os
from datetime import date, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.core.models import ContactMessage
from apps.reservations.models import Coupon, ExtraService, Reservation
from apps.reviews.models import Review
from apps.vehicles.models import Branch, Category, Vehicle

User = get_user_model()

USERS = [
    ("admin@example.com", "admin", "Ada", "Yönetici", date(1985, 5, 1), date(2005, 6, 1)),
    ("staff@example.com", "staff", "Sena", "Personel", date(1992, 3, 12), date(2013, 4, 1)),
    ("customer@example.com", "customer", "Cem", "Müşteri", date(1995, 8, 20), date(2016, 9, 1)),
]

CATEGORIES = [
    ("Ekonomi", "Şehir içi uygun fiyatlı araçlar", 18, 0),
    ("Konfor", "Uzun yol için geniş araçlar", 21, 2),
    ("SUV", "Yüksek ve geniş araçlar", 23, 3),
    ("Premium", "Lüks segment araçlar", 25, 5),
]

BRANCHES = [
    ("İstanbul Havalimanı", "İstanbul", "İstanbul Havalimanı Dış Hatlar Gelen", "02120000001"),
    ("Kadıköy", "İstanbul", "Caferağa Mah. Moda Cd. 10", "02160000002"),
    ("Ankara Esenboğa", "Ankara", "Esenboğa Havalimanı", "03120000003"),
    ("İzmir Adnan Menderes", "İzmir", "Adnan Menderes Havalimanı", "02320000004"),
]

VEHICLES = [
    ("Fiat", "Egea", 2023, "34 ABC 101", "manual", "diesel", 5, "sedan", 1800, "Ekonomi", 0),
    ("Renault", "Clio", 2022, "34 ABC 102", "manual", "petrol", 5, "hatchback", 1750, "Ekonomi", 1),
    ("Hyundai", "i20", 2023, "06 DEF 201", "automatic", "petrol", 5, "hatchback", 2000, "Ekonomi", 2),
    ("Toyota", "Corolla", 2023, "34 ABC 103", "automatic", "hybrid", 5, "sedan", 2600, "Konfor", 0),
    ("Volkswagen", "Passat", 2022, "06 DEF 202", "automatic", "diesel", 5, "sedan", 3400, "Konfor", 2),
    ("Skoda", "Octavia", 2023, "35 GHI 301", "automatic", "diesel", 5, "station", 2900, "Konfor", 3),
    ("Dacia", "Duster", 2022, "34 ABC 104", "manual", "diesel", 5, "suv", 2400, "SUV", 1),
    ("Nissan", "Qashqai", 2023, "35 GHI 302", "automatic", "petrol", 5, "suv", 3200, "SUV", 3),
    ("Peugeot", "3008", 2024, "06 DEF 203", "automatic", "diesel", 5, "suv", 3700, "SUV", 2),
    ("BMW", "320i", 2023, "34 ABC 105", "automatic", "petrol", 5, "sedan", 6000, "Premium", 0),
    ("Mercedes", "C200", 2024, "34 ABC 106", "automatic", "petrol", 5, "sedan", 6500, "Premium", 1),
    ("Tesla", "Model Y", 2024, "35 GHI 303", "automatic", "electric", 5, "suv", 5500, "Premium", 3),
]

MILEAGE = {
    "34 ABC 101": 18400, "34 ABC 102": 31250, "06 DEF 201": 12900, "34 ABC 103": 9800, "06 DEF 202": 44300,
    "35 GHI 301": 27600, "34 ABC 104": 38150, "35 GHI 302": 15700, "06 DEF 203": 8300, "34 ABC 105": 21500,
    "34 ABC 106": 11200, "35 GHI 303": 6400,
}

BRANCH_MANAGERS = [
    ("sube.havalimani@example.com", "İstanbul Havalimanı", "Burak", "Aydın"),
    ("sube.kadikoy@example.com", "Kadıköy", "Deniz", "Kara"),
    ("sube.ankara@example.com", "Ankara Esenboğa", "Selin", "Öztürk"),
    ("sube.izmir@example.com", "İzmir Adnan Menderes", "Emre", "Çelik"),
]

OWNER = ("arac.sahibi@example.com", "Murat", "Yılmaz", "05321234567")
OWNER_APPLICATIONS = [
    ("Renault", "Clio", 2021, "34 KLM 482", "manual", "petrol", "hatchback", 38500, 1650, "Ekonomi", "Kadıköy",
     "renault-clio.webp", "Bakımları yetkili serviste yapıldı, kış lastikleri takılı.",
     "Ekspertiz temiz, araç filoya eklendi."),
    ("Hyundai", "i20", 2022, "34 NRS 215", "automatic", "petrol", "hatchback", 21400, 1900, "Ekonomi", "Kadıköy",
     "hyundai-i20.webp", "İşe toplu taşımayla gidiyorum, araç hafta içi boşta duruyor.", None),
]

DEMO_MESSAGES = [
    ("ayse.k@example.com", "İstanbul Havalimanı", "Fatura talebi",
     "Merhaba, geçen ayki kiralamam için kurumsal fatura kesilebilir mi? Vergi bilgilerimi iletebilirim.",
     "Merhaba Ayşe Hanım, elbette. Vergi bilgilerinizi bu mesaja yanıt olarak ya da şubemize iletebilirsiniz."),
    ("mehmet.d@example.com", "İstanbul Havalimanı", "Unutulan eşya",
     "Aracı iade ederken arka koltukta bir şarj kablosu unuttum. Şubede bulundu mu?", None),
    ("elif.s@example.com", "İzmir Adnan Menderes", "Teşekkür",
     "Teslimatta yardımcı olan arkadaşa teşekkür etmek istiyorum, çok ilgiliydi.",
     "Güzel geri bildiriminiz için teşekkür ederiz, ekip arkadaşımıza ilettik."),
    ("can.y@example.com", "Ankara Esenboğa", "Erken teslim alma",
     "Bir sonraki kiralamamda aracı sabah 07.00'de teslim alabilir miyim?", None),
    ("zeynep.a@example.com", "Kadıköy", "Uzun dönem kiralama",
     "Kadıköy şubesinden 2 aylık kiralama düşünüyorum. Aylık paket için ek indirim var mı?", None),
]

EXTRAS = [
    ("Bebek koltuğu", "0-4 yaş koltuk", 200),
    ("Ek sürücü", "İkinci sürücü tanımlaması", 300),
    ("Navigasyon", "GPS cihazı", 150),
    ("Tam kasko", "Muafiyetsiz tam koruma", 600),
]


DEMO_REVIEWS = [
    ("ayse.k@example.com", "Ayşe", "Kaya", "34 ABC 101", 5, "Araç tertemizdi, teslimat çok hızlıydı. Yakıt tüketimi de çok iyi."),
    ("mehmet.d@example.com", "Mehmet", "Demir", "34 ABC 103", 5, "Hibrit gerçekten ekonomik. Uzun yolda çok rahat ettik, kesinlikle tavsiye ederim."),
    ("elif.s@example.com", "Elif", "Sönmez", "35 GHI 302", 4, "SUV geniş ve konforluydu. Şube çalışanları çok ilgiliydi, fiyat da şeffaftı."),
    ("can.y@example.com", "Can", "Yıldız", "06 DEF 202", 4, "Ankara'da iş seyahati için ideal. Otomatik vites ve geniş bagaj çok işe yaradı."),
    ("zeynep.a@example.com", "Zeynep", "Arslan", "34 ABC 101", 4, "Fiyat/performans olarak çok başarılı. İade işlemi de saniyeler sürdü."),
]


class Command(BaseCommand):
    help = "Örnek verileri yükler."

    @transaction.atomic
    def handle(self, *args, **options):
        self.password = os.environ.get("SEED_PASSWORD", "")
        if not self.password:
            raise CommandError("Örnek hesapların parolası için .env dosyasında SEED_PASSWORD değerini belirleyin.")
        for email, role, first, last, birth, lic in USERS:
            user, created = User.objects.get_or_create(
                email=email,
                defaults=dict(role=role, first_name=first, last_name=last, birth_date=birth, license_date=lic,
                              is_staff=role == "admin", is_superuser=role == "admin"),
            )
            if created:
                user.set_password(self.password)
                user.save()

        cats = {}
        for name, desc, age, years in CATEGORIES:
            cats[name], _ = Category.objects.get_or_create(
                name=name, defaults=dict(description=desc, min_age=age, min_license_years=years))

        branches = []
        for name, city, address, phone in BRANCHES:
            b, _ = Branch.objects.get_or_create(name=name, defaults=dict(city=city, address=address, phone=phone))
            branches.append(b)

        for brand, model, year, plate, trans, fuel, seats, body, daily, cat, bi in VEHICLES:
            daily = Decimal(daily)
            Vehicle.objects.get_or_create(
                plate=plate,
                defaults=dict(brand=brand, model=model, year=year, transmission=trans, fuel=fuel, seats=seats,
                              body_type=body, daily_price=daily,
                              weekly_price=(daily * 6).quantize(Decimal("0.01")),
                              monthly_price=(daily * 22).quantize(Decimal("0.01")),
                              category=cats[cat], branch=branches[bi], mileage=MILEAGE.get(plate, 0)),
            )
            Vehicle.objects.filter(plate=plate, mileage=0).update(mileage=MILEAGE.get(plate, 0))

        for name, desc, price in EXTRAS:
            ExtraService.objects.get_or_create(name=name, defaults=dict(description=desc, price_per_day=price))

        today = date.today()
        Coupon.objects.get_or_create(
            code="HOSGELDIN10",
            defaults=dict(discount_type="percent", value=10, valid_from=today, valid_to=today + timedelta(days=365)),
        )
        Coupon.objects.get_or_create(
            code="INDIRIM200",
            defaults=dict(discount_type="fixed", value=200, valid_from=today, valid_to=today + timedelta(days=365)),
        )
        winter_end = date(today.year + (1 if today.month > 2 else 0), 2, 28)
        for code, kind, value, valid_to in (("KIS15", "percent", 15, winter_end),
                                            ("YOLA500", "fixed", 500, today + timedelta(days=365)),
                                            ("KURUMSAL20", "percent", 20, today + timedelta(days=365))):
            Coupon.objects.get_or_create(code=code, defaults=dict(discount_type=kind, value=value, valid_from=today,
                                                                  valid_to=valid_to))

        self._seed_reviews(today)
        for r in Reservation.objects.filter(status=Reservation.Status.COMPLETED, return_km__isnull=True,
                                            user__email__in=[e for e, *_ in DEMO_REVIEWS]).select_related("vehicle"):
            r.return_km = r.vehicle.mileage
            r.save(update_fields=["return_km"])
        self._seed_branch_managers()
        self._seed_messages()
        self._seed_owner(today)

        self.stdout.write(self.style.SUCCESS("Seed tamam."))
        for email, role, *_ in USERS:
            self.stdout.write(f"  {role:9} {email}")
        for email, branch, *_ in BRANCH_MANAGERS:
            self.stdout.write(f"  manager   {email}  ({branch})")
        self.stdout.write(f"  owner     {OWNER[0]}")

    def _seed_owner(self, today):
        from django.conf import settings
        from django.core.files.base import ContentFile

        from apps.owners import services as owner_services
        from apps.owners.models import VehicleApplication
        from apps.reservations.models import ReservationPhoto

        photo_dir = settings.BASE_DIR / "frontend" / "public" / "images" / "vehicles"
        email, first, last, phone = OWNER
        owner, created = User.objects.get_or_create(
            email=email, defaults=dict(role="owner", first_name=first, last_name=last, phone=phone))
        if created:
            owner.set_password(self.password)
            owner.save()

        for (brand, model, year, plate, trans, fuel, body, km, daily, cat, branch_name, photo, note,
             approval) in OWNER_APPLICATIONS:
            branch = Branch.objects.filter(name=branch_name).first()
            category = Category.objects.filter(name=cat).first()
            photo_path = photo_dir / photo
            if (VehicleApplication.objects.filter(plate=plate).exists() or Vehicle.objects.filter(plate=plate).exists()
                    or branch is None or category is None or not photo_path.exists()):
                continue
            app = VehicleApplication(
                owner=owner, branch=branch, category=category, brand=brand, model=model, year=year, plate=plate,
                transmission=trans, fuel=fuel, seats=5, body_type=body, mileage=km, daily_price=Decimal(daily),
                commission_rate=owner_services.current_commission_rate(), note=note)
            app.photo.save(photo, ContentFile(photo_path.read_bytes()), save=False)
            app.save()
            if approval is None:
                continue
            manager = User.objects.filter(role="manager", branch=branch).first()
            app = owner_services.approve(app.pk, manager, approval)
            self._seed_owner_rentals(app.vehicle, photo_path, today, ReservationPhoto, ContentFile)

    def _seed_owner_rentals(self, vehicle, photo_path, today, ReservationPhoto, ContentFile):
        renter = User.objects.filter(email="elif.s@example.com").first()
        upcoming = User.objects.filter(email="can.y@example.com").first()
        if renter is None or upcoming is None:
            return
        daily, start = vehicle.daily_price, today - timedelta(days=21)
        done = Reservation.objects.create(
            user=renter, vehicle=vehicle, pickup_branch=vehicle.branch, return_branch=vehicle.branch,
            start_date=start, end_date=start + timedelta(days=3), status=Reservation.Status.COMPLETED,
            base_price=daily * 3, total_price=daily * 3, return_km=vehicle.mileage + 620,
            damage_note="Hasar yok.")
        for stage in (ReservationPhoto.Stage.DELIVERY, ReservationPhoto.Stage.RETURN):
            p = ReservationPhoto(reservation=done, stage=stage)
            p.image.save(f"{stage}-{photo_path.name}", ContentFile(photo_path.read_bytes()), save=False)
            p.save()
        vehicle.mileage = done.return_km
        vehicle.save(update_fields=["mileage"])
        start = today + timedelta(days=6)
        Reservation.objects.create(
            user=upcoming, vehicle=vehicle, pickup_branch=vehicle.branch, return_branch=vehicle.branch,
            start_date=start, end_date=start + timedelta(days=4), status=Reservation.Status.APPROVED,
            base_price=daily * 4, total_price=daily * 4)

    def _seed_branch_managers(self):
        for email, branch_name, first, last in BRANCH_MANAGERS:
            branch = Branch.objects.filter(name=branch_name).first()
            if branch is None:
                continue
            user, created = User.objects.get_or_create(
                email=email, defaults=dict(role="manager", branch=branch, first_name=first, last_name=last))
            if created:
                user.set_password(self.password)
                user.save()

    def _seed_messages(self):
        from django.utils import timezone
        for email, branch_name, subject, body, reply in DEMO_MESSAGES:
            user = User.objects.filter(email=email).first()
            branch = Branch.objects.filter(name=branch_name).first()
            if user is None or branch is None or ContactMessage.objects.filter(user=user, subject=subject).exists():
                continue
            reservation = (Reservation.objects.filter(user=user, pickup_branch=branch)
                           .order_by("-start_date").first())
            manager = User.objects.filter(role="manager", branch=branch).first()
            ContactMessage.objects.create(
                user=user, name=f"{user.first_name} {user.last_name}".strip(), email=user.email, subject=subject,
                message=body, branch=branch, reservation=reservation, reply=reply or "",
                replied_at=timezone.now() if reply else None, replied_by=manager if reply else None,
            )

    def _seed_reviews(self, today):
        for i, (email, first, last, plate, rating, comment) in enumerate(DEMO_REVIEWS):
            vehicle = Vehicle.objects.filter(plate=plate).first()
            if vehicle is None:
                continue
            user, created = User.objects.get_or_create(
                email=email,
                defaults=dict(first_name=first, last_name=last, role="customer",
                              birth_date=date(1990, 1, 1), license_date=date(2012, 1, 1)),
            )
            if created:
                user.set_unusable_password()
                user.save()
            if Review.objects.filter(user=user, vehicle=vehicle).exists():
                continue
            start = today - timedelta(days=40 + i * 9)
            reservation, _ = Reservation.objects.get_or_create(
                user=user, vehicle=vehicle, start_date=start, end_date=start + timedelta(days=4),
                defaults=dict(pickup_branch=vehicle.branch, return_branch=vehicle.branch,
                              status=Reservation.Status.COMPLETED, total_price=vehicle.daily_price * 4,
                              base_price=vehicle.daily_price * 4, return_km=vehicle.mileage),
            )
            Review.objects.get_or_create(
                reservation=reservation,
                defaults=dict(user=user, vehicle=vehicle, rating=rating, comment=comment),
            )
