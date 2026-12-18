import django.core.validators
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('vehicles', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='vehicle',
            name='mileage',
            field=models.PositiveIntegerField(default=0, help_text='Aracın güncel kilometresi; iade alınınca otomatik güncellenir', validators=[django.core.validators.MaxValueValidator(1000000)], verbose_name='kilometre'),
        ),
    ]
