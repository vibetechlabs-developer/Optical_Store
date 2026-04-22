from django.db import models
from django.db.models import Sum
from django.utils import timezone
from django.contrib.auth.models import User


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Store(TimeStampedModel):
    name = models.CharField(max_length=120, unique=True)
    code = models.CharField(max_length=20, unique=True)
    city = models.CharField(max_length=120, blank=True)

    def __str__(self):
        return f"{self.name} ({self.code})"


class Category(TimeStampedModel):
    name = models.CharField(max_length=120, unique=True)

    def __str__(self):
        return self.name


class ProductType(TimeStampedModel):
    name = models.CharField(max_length=120, unique=True)

    def __str__(self):
        return self.name


class Product(TimeStampedModel):
    sku = models.CharField(max_length=60, unique=True)
    name = models.CharField(max_length=200)
    brand = models.CharField(max_length=120, blank=True)
    category = models.CharField(max_length=120, blank=True)
    product_type = models.CharField(max_length=120, blank=True)
    selling_price = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    reorder_level = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"{self.sku} - {self.name}"

    @property
    def total_stock(self):
        return self.store_inventories.aggregate(total=Sum("stock"))["total"] or 0


class StoreInventory(TimeStampedModel):
    store = models.ForeignKey(Store, on_delete=models.CASCADE, related_name="inventories")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="store_inventories")
    stock = models.IntegerField(default=0)

    class Meta:
        unique_together = ("store", "product")

    def __str__(self):
        return f"{self.store.code}:{self.product.sku}={self.stock}"


class Customer(TimeStampedModel):
    first_name = models.CharField(max_length=120)
    last_name = models.CharField(max_length=120, blank=True)
    phone = models.CharField(max_length=20, unique=True)
    email = models.EmailField(blank=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name}".strip()


class Prescription(TimeStampedModel):
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="prescriptions")
    od_sph = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    od_cyl = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    od_axis = models.PositiveSmallIntegerField(null=True, blank=True)
    od_add = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    os_sph = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    os_cyl = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    os_axis = models.PositiveSmallIntegerField(null=True, blank=True)
    os_add = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"Rx #{self.id} - {self.customer}"


class StockTransfer(TimeStampedModel):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        COMPLETED = "completed", "Completed"

    from_store = models.ForeignKey(Store, on_delete=models.PROTECT, related_name="outgoing_transfers")
    to_store = models.ForeignKey(Store, on_delete=models.PROTECT, related_name="incoming_transfers")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="transfers")
    quantity = models.PositiveIntegerField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    approved_by = models.CharField(max_length=120, blank=True)

    def __str__(self):
        return f"{self.product.sku} {self.from_store.code}->{self.to_store.code} ({self.status})"


class Reservation(TimeStampedModel):
    class Status(models.TextChoices):
        RESERVED = "reserved", "Reserved"
        PICKED = "picked", "Picked"
        CANCELLED = "cancelled", "Cancelled"

    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="reservations")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="reservations")
    source_store = models.ForeignKey(Store, on_delete=models.PROTECT, related_name="reservations_source")
    pickup_store = models.ForeignKey(Store, on_delete=models.PROTECT, related_name="reservations_pickup")
    quantity = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.RESERVED)
    reserved_until = models.DateTimeField(default=timezone.now)


class CustomerDemand(TimeStampedModel):
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="demands")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="demands")
    requested_store = models.ForeignKey(Store, on_delete=models.PROTECT, related_name="customer_demands")
    quantity = models.PositiveIntegerField(default=1)
    is_fulfilled = models.BooleanField(default=False)


class Notification(TimeStampedModel):
    class Type(models.TextChoices):
        OTHER_STORE_AVAILABLE = "other_store_available", "Other Store Available"
        TRANSFER_UPDATE = "transfer_update", "Transfer Update"
        RESERVATION_REMINDER = "reservation_reminder", "Reservation Reminder"

    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="notifications", null=True, blank=True)
    message = models.TextField()
    type = models.CharField(max_length=40, choices=Type.choices)
    is_read = models.BooleanField(default=False)


class UserProfile(TimeStampedModel):
    class Role(models.TextChoices):
        SUPER_ADMIN = "super_admin", "Super Admin"
        MANAGER = "manager", "Manager"
        STAFF = "staff", "Staff"
        USER = "user", "User"

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.USER)
    store = models.ForeignKey(Store, on_delete=models.SET_NULL, null=True, blank=True, related_name="user_profiles")

    def __str__(self):
        return f"{self.user.username} ({self.get_role_display()})"
