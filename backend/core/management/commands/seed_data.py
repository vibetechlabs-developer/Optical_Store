from django.core.management.base import BaseCommand
from django.contrib.auth.models import User

from core.models import Category, Customer, Product, ProductType, Store, StoreInventory, UserProfile


class Command(BaseCommand):
    help = "Seed demo data for 2-store optical ERP/CRM."

    def handle(self, *args, **options):
        store_a, _ = Store.objects.get_or_create(name="Store A", code="STA", defaults={"city": "Mumbai"})
        store_b, _ = Store.objects.get_or_create(name="Store B", code="STB", defaults={"city": "Pune"})

        products = [
            ("OPT-001", "Blue Light Glasses", 1200, "Unisex", "Computer Glasses"),
            ("OPT-002", "Premium Lens Kit", 3400, "Men", "Progressive Lenses"),
            ("OPT-003", "Contact Lens Pack", 900, "Women", "Contact Lenses"),
        ]
        for sku, name, price, category, product_type in products:
            product, _ = Product.objects.get_or_create(
                sku=sku,
                defaults={
                    "name": name,
                    "selling_price": price,
                    "brand": "VisionPro",
                    "category": category,
                    "product_type": product_type,
                },
            )
            StoreInventory.objects.get_or_create(store=store_a, product=product, defaults={"stock": 0 if sku == "OPT-002" else 10})
            StoreInventory.objects.get_or_create(store=store_b, product=product, defaults={"stock": 5 if sku == "OPT-002" else 6})

        for category_name in ["Men", "Women", "Unisex", "Children"]:
            Category.objects.get_or_create(name=category_name)
        for type_name in [
            "Lenses",
            "Glasses",
            "Sunglasses",
            "Contact Lenses",
            "Reading Glasses",
            "Blue Cut Lenses",
            "Progressive Lenses",
            "Bifocal Lenses",
            "Frame",
            "Computer Glasses",
        ]:
            ProductType.objects.get_or_create(name=type_name)

        Customer.objects.get_or_create(
            phone="9999999999",
            defaults={"first_name": "Walk-in", "last_name": "Customer", "email": "walkin@example.com"},
        )
        manager, _ = User.objects.get_or_create(
            username="manager",
            defaults={"is_staff": True, "first_name": "Store", "last_name": "Manager", "email": "manager@optical.local"},
        )
        manager.set_password("manager123")
        manager.is_staff = True
        manager.save(update_fields=["password", "is_staff"])
        manager_profile, _ = UserProfile.objects.get_or_create(user=manager)
        manager_profile.role = UserProfile.Role.MANAGER
        manager_profile.store = store_a
        manager_profile.save(update_fields=["role", "store", "updated_at"])

        super_admin, _ = User.objects.get_or_create(
            username="superadmin",
            defaults={"is_staff": True, "is_superuser": True, "first_name": "Super", "last_name": "Admin", "email": "superadmin@optical.local"},
        )
        super_admin.set_password("superadmin123")
        super_admin.is_staff = True
        super_admin.is_superuser = True
        super_admin.save(update_fields=["password", "is_staff", "is_superuser"])
        super_profile, _ = UserProfile.objects.get_or_create(user=super_admin)
        super_profile.role = UserProfile.Role.SUPER_ADMIN
        super_profile.store = None
        super_profile.save(update_fields=["role", "store", "updated_at"])

        self.stdout.write(self.style.SUCCESS("Demo data seeded successfully. Login: manager / manager123 or superadmin / superadmin123"))
