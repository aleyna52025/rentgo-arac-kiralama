import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ('vehicles', '0001_initial'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='Coupon',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('code', models.CharField(max_length=30, unique=True)),
                ('discount_type', models.CharField(choices=[('percent', 'Yüzde'), ('fixed', 'Sabit tutar')], max_length=10)),
                ('value', models.DecimalField(decimal_places=2, max_digits=8)),
                ('valid_from', models.DateField()),
                ('valid_to', models.DateField()),
                ('is_active', models.BooleanField(default=True)),
                ('usage_limit', models.PositiveIntegerField(blank=True, help_text='Boş = sınırsız', null=True)),
                ('used_count', models.PositiveIntegerField(default=0)),
            ],
            options={
                'constraints': [models.CheckConstraint(condition=models.Q(('value__gt', 0)), name='coupon_value_gt_0'), models.CheckConstraint(condition=models.Q(('valid_to__gte', models.F('valid_from'))), name='coupon_dates_valid')],
            },
        ),
        migrations.CreateModel(
            name='ExtraService',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=80, unique=True, verbose_name='ad')),
                ('description', models.CharField(blank=True, max_length=255)),
                ('price_per_day', models.DecimalField(decimal_places=2, max_digits=8, verbose_name='günlük ücret')),
                ('is_active', models.BooleanField(default=True)),
            ],
            options={
                'ordering': ['name'],
                'constraints': [models.CheckConstraint(condition=models.Q(('price_per_day__gt', 0)), name='extra_price_gt_0')],
            },
        ),
        migrations.CreateModel(
            name='Reservation',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('start_date', models.DateField(verbose_name='başlangıç')),
                ('end_date', models.DateField(verbose_name='bitiş')),
                ('status', models.CharField(choices=[('pending', 'Beklemede'), ('approved', 'Onaylandı'), ('delivered', 'Teslim Edildi'), ('completed', 'Tamamlandı'), ('cancelled', 'İptal')], db_index=True, default='pending', max_length=10)),
                ('base_price', models.DecimalField(decimal_places=2, default=0, max_digits=10)),
                ('extras_price', models.DecimalField(decimal_places=2, default=0, max_digits=10)),
                ('discount_amount', models.DecimalField(decimal_places=2, default=0, max_digits=10)),
                ('total_price', models.DecimalField(decimal_places=2, max_digits=10, verbose_name='toplam ücret')),
                ('return_km', models.PositiveIntegerField(blank=True, null=True)),
                ('damage_note', models.TextField(blank=True)),
                ('reject_reason', models.CharField(blank=True, max_length=255)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('coupon', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.PROTECT, related_name='reservations', to='reservations.coupon')),
                ('pickup_branch', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='pickups', to='vehicles.branch')),
                ('return_branch', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='returns', to='vehicles.branch')),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='reservations', to=settings.AUTH_USER_MODEL)),
                ('vehicle', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='reservations', to='vehicles.vehicle')),
            ],
            options={
                'ordering': ['-created_at'],
            },
        ),
        migrations.CreateModel(
            name='ReservationExtra',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('quantity', models.PositiveSmallIntegerField(default=1)),
                ('unit_price', models.DecimalField(decimal_places=2, help_text='Rezervasyon anındaki günlük fiyat', max_digits=8)),
                ('extra_service', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to='reservations.extraservice')),
                ('reservation', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='reservation_extras', to='reservations.reservation')),
            ],
        ),
        migrations.AddField(
            model_name='reservation',
            name='extras',
            field=models.ManyToManyField(related_name='reservations', through='reservations.ReservationExtra', to='reservations.extraservice'),
        ),
        migrations.CreateModel(
            name='Payment',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('amount', models.DecimalField(decimal_places=2, max_digits=10)),
                ('method', models.CharField(choices=[('card', 'Kredi/Banka Kartı'), ('cash', 'Şubede Nakit')], default='card', max_length=10)),
                ('status', models.CharField(choices=[('success', 'Başarılı'), ('failed', 'Başarısız')], max_length=10)),
                ('card_last4', models.CharField(blank=True, max_length=4)),
                ('transaction_ref', models.CharField(max_length=40, unique=True)),
                ('paid_at', models.DateTimeField(auto_now_add=True)),
                ('reservation', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='payments', to='reservations.reservation')),
            ],
            options={
                'ordering': ['-paid_at'],
                'constraints': [models.CheckConstraint(condition=models.Q(('amount__gt', 0)), name='payment_amount_gt_0')],
            },
        ),
        migrations.AddConstraint(
            model_name='reservationextra',
            constraint=models.UniqueConstraint(fields=('reservation', 'extra_service'), name='uniq_reservation_extra'),
        ),
        migrations.AddConstraint(
            model_name='reservationextra',
            constraint=models.CheckConstraint(condition=models.Q(('quantity__gte', 1)), name='reservation_extra_qty_gte_1'),
        ),
        migrations.AddIndex(
            model_name='reservation',
            index=models.Index(fields=['vehicle', 'start_date', 'end_date'], name='reservation_vehicle_ceca36_idx'),
        ),
        migrations.AddIndex(
            model_name='reservation',
            index=models.Index(fields=['status', 'start_date'], name='reservation_status_9a725c_idx'),
        ),
        migrations.AddConstraint(
            model_name='reservation',
            constraint=models.CheckConstraint(condition=models.Q(('end_date__gt', models.F('start_date'))), name='reservation_end_after_start'),
        ),
        migrations.AddConstraint(
            model_name='reservation',
            constraint=models.CheckConstraint(condition=models.Q(('total_price__gte', 0)), name='reservation_total_gte_0'),
        ),
    ]
