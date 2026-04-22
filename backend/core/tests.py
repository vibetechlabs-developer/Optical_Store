from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from .models import Product, StockTransfer, Store, StoreInventory, UserProfile


class AuthAndPermissionTests(APITestCase):
    def setUp(self):
        self.store = Store.objects.create(name="Store T", code="STT")
        self.superuser = User.objects.create_superuser(username="admin", password="adminpass")
        self.manager = User.objects.create_user(username="manager1", password="managerpass", is_staff=True)
        manager_profile, _ = UserProfile.objects.get_or_create(user=self.manager)
        manager_profile.role = UserProfile.Role.MANAGER
        manager_profile.store = self.store
        manager_profile.save()

    def test_login_returns_token(self):
        response = self.client.post(
            reverse("auth-login"),
            {"username": "manager1", "password": "managerpass"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("token", response.data)
        self.assertIn("user", response.data)

    def test_only_super_admin_can_create_users(self):
        token = Token.objects.create(user=self.manager)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
        response = self.client.post(
            "/api/users/",
            {"username": "newu", "password": "newupass", "role": UserProfile.Role.USER},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class TransferFlowTests(APITestCase):
    def setUp(self):
        self.store_a = Store.objects.create(name="Store A", code="STA")
        self.store_b = Store.objects.create(name="Store B", code="STB")
        self.manager = User.objects.create_user(username="manager2", password="managerpass", is_staff=True)
        manager_profile, _ = UserProfile.objects.get_or_create(user=self.manager)
        manager_profile.role = UserProfile.Role.MANAGER
        manager_profile.store = self.store_a
        manager_profile.save()

        token = Token.objects.create(user=self.manager)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")

        self.product = Product.objects.create(sku="SKU-1", name="Lens")
        StoreInventory.objects.create(store=self.store_a, product=self.product, stock=10)
        StoreInventory.objects.create(store=self.store_b, product=self.product, stock=0)

    def test_complete_transfer_moves_stock(self):
        transfer = StockTransfer.objects.create(
            from_store=self.store_a,
            to_store=self.store_b,
            product=self.product,
            quantity=4,
            status=StockTransfer.Status.PENDING,
        )
        approve = self.client.post(f"/api/transfers/{transfer.id}/approve/", format="json")
        self.assertEqual(approve.status_code, status.HTTP_200_OK)

        complete = self.client.post(f"/api/transfers/{transfer.id}/complete/", format="json")
        self.assertEqual(complete.status_code, status.HTTP_200_OK)
        self.assertEqual(StockTransfer.objects.get(id=transfer.id).status, StockTransfer.Status.COMPLETED)
        self.assertEqual(StoreInventory.objects.get(store=self.store_a, product=self.product).stock, 6)
        self.assertEqual(StoreInventory.objects.get(store=self.store_b, product=self.product).stock, 4)

    def test_approve_uses_authenticated_user_for_approved_by(self):
        transfer = StockTransfer.objects.create(
            from_store=self.store_a,
            to_store=self.store_b,
            product=self.product,
            quantity=1,
            status=StockTransfer.Status.PENDING,
        )
        response = self.client.post(
            f"/api/transfers/{transfer.id}/approve/",
            {"approved_by": "spoofed"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        transfer.refresh_from_db()
        self.assertEqual(transfer.approved_by, self.manager.username)

    def test_transfer_validation_rejects_same_store(self):
        response = self.client.post(
            "/api/transfers/",
            {
                "from_store": self.store_a.id,
                "to_store": self.store_a.id,
                "product": self.product.id,
                "quantity": 1,
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_manager_cannot_create_transfer_from_other_store(self):
        response = self.client.post(
            "/api/transfers/",
            {
                "from_store": self.store_b.id,
                "to_store": self.store_a.id,
                "product": self.product.id,
                "quantity": 1,
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class BillingCheckoutTests(APITestCase):
    def setUp(self):
        self.store_a = Store.objects.create(name="Store A", code="STA")
        self.store_b = Store.objects.create(name="Store B", code="STB")
        self.manager = User.objects.create_user(username="manager3", password="managerpass", is_staff=True)
        manager_profile, _ = UserProfile.objects.get_or_create(user=self.manager)
        manager_profile.role = UserProfile.Role.MANAGER
        manager_profile.store = self.store_a
        manager_profile.save()

        token = Token.objects.create(user=self.manager)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")

        self.product = Product.objects.create(sku="SKU-2", name="Frame")
        StoreInventory.objects.create(store=self.store_a, product=self.product, stock=10)

    def test_billing_checkout_deducts_stock(self):
        response = self.client.post(
            "/api/billing/checkout/",
            {
                "store_id": self.store_a.id,
                "items": [{"product_id": self.product.id, "quantity": 3}],
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(StoreInventory.objects.get(store=self.store_a, product=self.product).stock, 7)

    def test_billing_checkout_rejects_other_store_for_manager(self):
        response = self.client.post(
            "/api/billing/checkout/",
            {
                "store_id": self.store_b.id,
                "items": [{"product_id": self.product.id, "quantity": 1}],
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class ReservationFlowTests(APITestCase):
    def setUp(self):
        self.store_a = Store.objects.create(name="Store RA", code="SRA")
        self.store_b = Store.objects.create(name="Store RB", code="SRB")
        self.manager = User.objects.create_user(username="manager4", password="managerpass", is_staff=True)
        manager_profile, _ = UserProfile.objects.get_or_create(user=self.manager)
        manager_profile.role = UserProfile.Role.MANAGER
        manager_profile.store = self.store_a
        manager_profile.save()
        token = Token.objects.create(user=self.manager)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")

        self.customer = self.client.post(
            "/api/customers/",
            {"first_name": "A", "last_name": "B", "phone": "9999999991", "email": ""},
            format="json",
        ).data
        self.product = Product.objects.create(sku="SKU-3", name="Contact Lens")
        StoreInventory.objects.create(store=self.store_a, product=self.product, stock=5)

    def test_create_reservation_deducts_source_stock(self):
        response = self.client.post(
            "/api/reservations/",
            {
                "customer": self.customer["id"],
                "product": self.product.id,
                "source_store": self.store_a.id,
                "pickup_store": self.store_b.id,
                "quantity": 2,
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(StoreInventory.objects.get(store=self.store_a, product=self.product).stock, 3)

    def test_cancel_reservation_restores_stock(self):
        reservation = self.client.post(
            "/api/reservations/",
            {
                "customer": self.customer["id"],
                "product": self.product.id,
                "source_store": self.store_a.id,
                "pickup_store": self.store_b.id,
                "quantity": 2,
            },
            format="json",
        ).data
        response = self.client.patch(
            f"/api/reservations/{reservation['id']}/",
            {"status": "cancelled"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(StoreInventory.objects.get(store=self.store_a, product=self.product).stock, 5)
