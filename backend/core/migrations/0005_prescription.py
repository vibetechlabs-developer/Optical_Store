from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0004_category_producttype"),
    ]

    operations = [
        migrations.CreateModel(
            name="Prescription",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("od_sph", models.DecimalField(blank=True, decimal_places=2, max_digits=4, null=True)),
                ("od_cyl", models.DecimalField(blank=True, decimal_places=2, max_digits=4, null=True)),
                ("od_axis", models.PositiveSmallIntegerField(blank=True, null=True)),
                ("od_add", models.DecimalField(blank=True, decimal_places=2, max_digits=4, null=True)),
                ("os_sph", models.DecimalField(blank=True, decimal_places=2, max_digits=4, null=True)),
                ("os_cyl", models.DecimalField(blank=True, decimal_places=2, max_digits=4, null=True)),
                ("os_axis", models.PositiveSmallIntegerField(blank=True, null=True)),
                ("os_add", models.DecimalField(blank=True, decimal_places=2, max_digits=4, null=True)),
                ("notes", models.TextField(blank=True)),
                ("customer", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="prescriptions", to="core.customer")),
            ],
            options={"abstract": False},
        ),
    ]
