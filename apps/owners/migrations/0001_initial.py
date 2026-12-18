import apps.vehicles.validators
import django.core.validators
import django.db.models.deletion
from decimal import Decimal
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ('vehicles', '0002_vehicle_mileage'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='VehicleApplication',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('brand', models.CharField(max_length=50, verbose_name='marka')),
                ('model', models.CharField(max_length=50, verbose_name='model')),
                ('year', models.PositiveSmallIntegerField(validators=[apps.vehicles.validators.validate_year], verbose_name='yıl')),
                ('plate', models.CharField(db_index=True, max_length=15, validators=[apps.vehicles.validators.validate_plate], verbose_name='plaka')),
                ('transmission', models.CharField(choices=[('manual', 'Manuel'), ('automatic', 'Otomatik')], max_length=10, verbose_name='vites')),
                ('fuel', models.CharField(choices=[('petrol', 'Benzin'), ('diesel', 'Dizel'), ('hybrid', 'Hibrit'), ('electric', 'Elektrik'), ('lpg', 'LPG')], max_length=10, verbose_name='yakıt')),
                ('seats', models.PositiveSmallIntegerField(validators=[django.core.validators.MinValueValidator(2), django.core.validators.MaxValueValidator(9)], verbose_name='koltuk sayısı')),
                ('body_type', models.CharField(choices=[('sedan', 'Sedan'), ('hatchback', 'Hatchback'), ('suv', 'SUV'), ('station', 'Station Wagon'), ('van', 'Minivan'), ('coupe', 'Coupe')], max_length=10, verbose_name='kasa tipi')),
                ('mileage', models.PositiveIntegerField(validators=[django.core.validators.MaxValueValidator(1000000)], verbose_name='kilometre')),
                ('daily_price', models.DecimalField(decimal_places=2, max_digits=10, validators=[django.core.validators.MinValueValidator(Decimal('500')), django.core.validators.MaxValueValidator(Decimal('50000'))], verbose_name='günlük kiralama bedeli')),
                ('commission_rate', models.DecimalField(decimal_places=2, help_text='Başvuru anındaki oran; sonradan değişse de bu araç için sabit kalır', max_digits=5, verbose_name='komisyon oranı (%)')),
                ('photo', models.ImageField(upload_to='applications/%Y/%m/', validators=[apps.vehicles.validators.validate_image], verbose_name='araç fotoğrafı')),
                ('note', models.TextField(blank=True, max_length=1000, verbose_name='araç sahibinin notu')),
                ('status', models.CharField(choices=[('pending', 'İncelemede'), ('approved', 'Onaylandı'), ('rejected', 'Reddedildi'), ('withdrawn', 'Geri çekildi')], db_index=True, default='pending', max_length=10, verbose_name='durum')),
                ('review_note', models.CharField(blank=True, max_length=500, verbose_name='şube değerlendirmesi')),
                ('reviewed_at', models.DateTimeField(blank=True, null=True, verbose_name='inceleme zamanı')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('branch', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='vehicle_applications', to='vehicles.branch', verbose_name='şube')),
                ('category', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='vehicle_applications', to='vehicles.category', verbose_name='kategori')),
                ('owner', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='vehicle_applications', to=settings.AUTH_USER_MODEL)),
                ('reviewed_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='reviewed_vehicle_applications', to=settings.AUTH_USER_MODEL, verbose_name='inceleyen')),
                ('vehicle', models.OneToOneField(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='owner_application', to='vehicles.vehicle', verbose_name='filo aracı')),
            ],
            options={
                'verbose_name': 'araç kiralama başvurusu',
                'verbose_name_plural': 'araç kiralama başvuruları',
                'ordering': ['-created_at', '-id'],
                'indexes': [models.Index(fields=['branch', 'status'], name='owners_vehi_branch__984dc5_idx')],
                'constraints': [models.UniqueConstraint(condition=models.Q(('status__in', ['pending', 'approved'])), fields=('plate',), name='uniq_open_application_per_plate'), models.CheckConstraint(condition=models.Q(('daily_price__gt', 0)), name='application_daily_price_gt_0'), models.CheckConstraint(condition=models.Q(('commission_rate__gte', 0), ('commission_rate__lte', 100)), name='application_commission_0_100')],
            },
        ),
    ]
