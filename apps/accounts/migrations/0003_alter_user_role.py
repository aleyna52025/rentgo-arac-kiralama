from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('accounts', '0002_user_branch_alter_user_role'),
    ]

    operations = [
        migrations.AlterField(
            model_name='user',
            name='role',
            field=models.CharField(choices=[('customer', 'Müşteri'), ('owner', 'Araç Sahibi'), ('staff', 'Personel'), ('manager', 'Şube Yöneticisi'), ('admin', 'Yönetici')], db_index=True, default='customer', max_length=10, verbose_name='rol'),
        ),
    ]
