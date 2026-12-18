import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('accounts', '0001_initial'),
        ('vehicles', '0002_vehicle_mileage'),
    ]

    operations = [
        migrations.AddField(
            model_name='user',
            name='branch',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.PROTECT, related_name='managers', to='vehicles.branch', verbose_name='şube'),
        ),
        migrations.AlterField(
            model_name='user',
            name='role',
            field=models.CharField(choices=[('customer', 'Müşteri'), ('staff', 'Personel'), ('manager', 'Şube Yöneticisi'), ('admin', 'Yönetici')], db_index=True, default='customer', max_length=10, verbose_name='rol'),
        ),
    ]
