from rest_framework import serializers
from django.contrib.auth.models import User

from .models import (
    Category,
    Customer,
    CustomerDemand,
    Notification,
    Product,
    ProductType,
    Prescription,
    Reservation,
    StockTransfer,
    Store,
    StoreInventory,
    UserProfile,
)


class StoreSerializer(serializers.ModelSerializer):
    def validate_name(self, value):
        cleaned = (value or "").strip()
        if not cleaned:
            raise serializers.ValidationError("Store name is required.")
        return cleaned

    def validate_code(self, value):
        cleaned = (value or "").strip().upper()
        if not cleaned:
            raise serializers.ValidationError("Store code is required.")
        return cleaned

    def validate_city(self, value):
        return (value or "").strip()

    class Meta:
        model = Store
        fields = "__all__"


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = "__all__"

    def validate_name(self, value):
        cleaned = (value or "").strip()
        if not cleaned:
            raise serializers.ValidationError("Name is required.")
        qs = Category.objects.filter(name__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A category with this name already exists.")
        return cleaned


class ProductTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductType
        fields = "__all__"

    def validate_name(self, value):
        cleaned = (value or "").strip()
        if not cleaned:
            raise serializers.ValidationError("Name is required.")
        qs = ProductType.objects.filter(name__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A product type with this name already exists.")
        return cleaned


class StoreInventorySerializer(serializers.ModelSerializer):
    store_name = serializers.CharField(source="store.name", read_only=True)
    store_code = serializers.CharField(source="store.code", read_only=True)

    class Meta:
        model = StoreInventory
        fields = "__all__"

    def validate_stock(self, value):
        if value < 0:
            raise serializers.ValidationError("Stock cannot be negative.")
        return value


class ProductSerializer(serializers.ModelSerializer):
    total_stock = serializers.IntegerField(read_only=True)
    store_inventories = StoreInventorySerializer(many=True, read_only=True)
    CATEGORY_OPTIONS = {"men", "women", "unisex", "children"}
    TYPE_OPTIONS = {
        "lenses",
        "glasses",
        "sunglasses",
        "contact lenses",
        "reading glasses",
        "blue cut lenses",
        "progressive lenses",
        "bifocal lenses",
        "frame",
        "computer glasses",
    }

    class Meta:
        model = Product
        fields = "__all__"

    def validate_category(self, value):
        cleaned = (value or "").strip().lower()
        if not cleaned:
            return ""
        if cleaned not in self.CATEGORY_OPTIONS:
            allowed = ", ".join(sorted(self.CATEGORY_OPTIONS))
            raise serializers.ValidationError(f"Category must be one of: {allowed}.")
        return cleaned.title() if cleaned != "unisex" else "Unisex"

    def validate_product_type(self, value):
        cleaned = (value or "").strip().lower()
        if not cleaned:
            return ""
        if cleaned not in self.TYPE_OPTIONS:
            allowed = ", ".join(sorted(self.TYPE_OPTIONS))
            raise serializers.ValidationError(f"Type must be one of: {allowed}.")
        return " ".join(part.capitalize() for part in cleaned.split())


class ProductAvailabilitySerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    product_name = serializers.CharField()
    requested_store = serializers.CharField()
    requested_store_stock = serializers.IntegerField()
    available_in_other_stores = serializers.BooleanField()
    stores = serializers.ListField(child=serializers.DictField())


class StockTransferSerializer(serializers.ModelSerializer):
    def validate(self, attrs):
        from_store = attrs.get("from_store") or getattr(self.instance, "from_store", None)
        to_store = attrs.get("to_store") or getattr(self.instance, "to_store", None)
        quantity = attrs.get("quantity") or getattr(self.instance, "quantity", None)
        product = attrs.get("product") or getattr(self.instance, "product", None)
        if from_store and to_store and from_store.id == to_store.id:
            raise serializers.ValidationError({"to_store": "Destination store must be different from source store."})
        if quantity is not None and quantity <= 0:
            raise serializers.ValidationError({"quantity": "Quantity must be greater than zero."})
        if from_store and product and quantity:
            source_inventory = StoreInventory.objects.filter(store=from_store, product=product).first()
            if not source_inventory:
                raise serializers.ValidationError(
                    {"from_store": "Source store does not have this product in inventory."}
                )
            if source_inventory.stock < quantity:
                raise serializers.ValidationError(
                    {"quantity": "Insufficient stock in source store for this transfer."}
                )
        return attrs

    class Meta:
        model = StockTransfer
        fields = "__all__"


class ReservationSerializer(serializers.ModelSerializer):
    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError("Quantity must be greater than zero.")
        return value

    def validate(self, attrs):
        if self.instance and attrs.get("status") == Reservation.Status.CANCELLED:
            return attrs
        source_store = attrs.get("source_store") or getattr(self.instance, "source_store", None)
        product = attrs.get("product") or getattr(self.instance, "product", None)
        quantity = attrs.get("quantity") or getattr(self.instance, "quantity", None)
        if source_store and product and quantity:
            source_inventory = StoreInventory.objects.filter(store=source_store, product=product).first()
            if not source_inventory:
                raise serializers.ValidationError(
                    {"source_store": "Source store does not have this product in inventory."}
                )
            if source_inventory.stock < quantity:
                raise serializers.ValidationError(
                    {"quantity": "Insufficient stock in source store for this reservation."}
                )
        return attrs

    class Meta:
        model = Reservation
        fields = "__all__"


class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = "__all__"

    def validate_phone(self, value):
        cleaned = (value or "").strip()
        if not cleaned:
            raise serializers.ValidationError("Phone is required.")
        qs = Customer.objects.filter(phone__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A customer with this phone number already exists.")
        return cleaned


class PrescriptionSerializer(serializers.ModelSerializer):
    customer_name = serializers.SerializerMethodField(read_only=True)

    def get_customer_name(self, obj):
        return str(obj.customer)

    def validate(self, attrs):
        axis_fields = ("od_axis", "os_axis")
        for axis in axis_fields:
            axis_value = attrs.get(axis)
            if axis_value is not None and not (0 <= axis_value <= 180):
                raise serializers.ValidationError({axis: "Axis must be between 0 and 180."})
        return attrs

    class Meta:
        model = Prescription
        fields = "__all__"


class CustomerDemandSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomerDemand
        fields = "__all__"


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = "__all__"


class BillingItemSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1)


class BillingCheckoutSerializer(serializers.Serializer):
    store_id = serializers.IntegerField()
    customer_name = serializers.CharField(required=False, allow_blank=True)
    customer_phone = serializers.CharField(required=False, allow_blank=True)
    payment_method = serializers.CharField(required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True)
    items = BillingItemSerializer(many=True)

    def validate(self, attrs):
        items = attrs.get("items") or []
        if not items:
            raise serializers.ValidationError({"items": "At least one line item is required to deduct stock."})
        return attrs


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)


class UserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    role_label = serializers.SerializerMethodField()
    store_id = serializers.SerializerMethodField()
    store_name = serializers.SerializerMethodField()

    @staticmethod
    def _profile(obj):
        try:
            return obj.profile
        except UserProfile.DoesNotExist:
            return None

    def get_role(self, obj):
        profile = self._profile(obj)
        return getattr(profile, "role", UserProfile.Role.SUPER_ADMIN if obj.is_superuser else (UserProfile.Role.MANAGER if obj.is_staff else UserProfile.Role.USER))

    def get_role_label(self, obj):
        profile = self._profile(obj)
        if profile:
            return profile.get_role_display()
        return "Super Admin" if obj.is_superuser else ("Manager" if obj.is_staff else "User")

    def get_store_id(self, obj):
        profile = self._profile(obj)
        return getattr(profile, "store_id", None)

    def get_store_name(self, obj):
        profile = self._profile(obj)
        if not profile or not profile.store:
            return None
        return profile.store.name

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "first_name",
            "last_name",
            "email",
            "is_staff",
            "is_superuser",
            "role",
            "role_label",
            "store_id",
            "store_name",
        )


class UserCreateSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(min_length=6, write_only=True)
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    role = serializers.ChoiceField(choices=UserProfile.Role.choices)
    store_id = serializers.IntegerField(required=False, allow_null=True)

    def validate(self, attrs):
        role = attrs.get("role")
        store_id = attrs.get("store_id")

        if role in (UserProfile.Role.MANAGER, UserProfile.Role.STAFF) and not store_id:
            raise serializers.ValidationError({"store_id": "Store is required for Manager or Staff."})
        if role in (UserProfile.Role.SUPER_ADMIN, UserProfile.Role.USER) and store_id:
            raise serializers.ValidationError({"store_id": "Store is only allowed for Manager or Staff."})
        return attrs
