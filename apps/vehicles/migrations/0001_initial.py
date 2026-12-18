import apps.vehicles.validators
import django.core.validators
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
    ]

    operations = [
        migrations.CreateModel(
            name='Branch',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=80, unique=True, verbose_name='ad')),
                ('city', models.CharField(db_index=True, max_length=60, verbose_name='şehir')),
                ('address', models.CharField(max_length=255, verbose_name='adres')),
                ('phone', models.CharField(blank=True, max_length=20, verbose_name='telefon')),
            ],
            options={
                'verbose_name_plural': 'branches',
                'ordering': ['city', 'name'],
            },
        ),
        migrations.CreateModel(
            name='Category',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=60, unique=True, verbose_name='ad')),
                ('description', models.TextField(blank=True, verbose_name='açıklama')),
                ('min_age', models.PositiveSmallIntegerField(default=18, verbose_name='min. yaş')),
                ('min_license_years', models.PositiveSmallIntegerField(default=0, verbose_name='min. ehliyet yılı')),
            ],
            options={
                'verbose_name_plural': 'categories',
                'ordering': ['name'],
            },
        ),
        migrations.CreateModel(
            name='Vehicle',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('brand', models.CharField(db_index=True, max_length=50, verbose_name='marka')),
                ('model', models.CharField(max_length=50, verbose_name='model')),
                ('year', models.PositiveSmallIntegerField(validators=[apps.vehicles.validators.validate_year], verbose_name='yıl')),
                ('plate', models.CharField(max_length=15, unique=True, validators=[apps.vehicles.validators.validate_plate], verbose_name='plaka')),
                ('transmission', models.CharField(choices=[('manual', 'Manuel'), ('automatic', 'Otomatik')], max_length=10)),
                ('fuel', models.CharField(choices=[('petrol', 'Benzin'), ('diesel', 'Dizel'), ('hybrid', 'Hibrit'), ('electric', 'Elektrik'), ('lpg', 'LPG')], max_length=10)),
                ('seats', models.PositiveSmallIntegerField(validators=[django.core.validators.MinValueValidator(1)], verbose_name='koltuk sayısı')),
                ('body_type', models.CharField(choices=[('sedan', 'Sedan'), ('hatchback', 'Hatchback'), ('suv', 'SUV'), ('station', 'Station Wagon'), ('van', 'Minivan'), ('coupe', 'Coupe')], max_length=10)),
                ('daily_price', models.DecimalField(decimal_places=2, max_digits=10, verbose_name='günlük fiyat')),
                ('weekly_price', models.DecimalField(decimal_places=2, max_digits=10, verbose_name='haftalık fiyat')),
                ('monthly_price', models.DecimalField(decimal_places=2, max_digits=10, verbose_name='aylık fiyat')),
                ('image', models.ImageField(blank=True, null=True, upload_to='vehicles/', validators=[apps.vehicles.validators.validate_image], verbose_name='görsel')),
                ('status', models.CharField(choices=[('available', 'Müsait'), ('rented', 'Kirada'), ('maintenance', 'Bakımda')], db_index=True, default='available', max_length=12)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('branch', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='vehicles', to='vehicles.branch')),
                ('category', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='vehicles', to='vehicles.category')),
            ],
            options={
                'ordering': ['brand', 'model'],
                'indexes': [models.Index(fields=['status', 'category'], name='vehicles_ve_status_85d99d_idx'), models.Index(fields=['daily_price'], name='vehicles_ve_daily_p_5fd224_idx')],
                'constraints': [models.CheckConstraint(condition=models.Q(('daily_price__gt', 0)), name='vehicle_daily_price_gt_0'), models.CheckConstraint(condition=models.Q(('weekly_price__gt', 0)), name='vehicle_weekly_price_gt_0'), models.CheckConstraint(condition=models.Q(('monthly_price__gt', 0)), name='vehicle_monthly_price_gt_0')],
            },
        ),
    ]
