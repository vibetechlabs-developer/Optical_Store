from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db import transaction
from django.core.exceptions import ObjectDoesNotExist
from django.db.models import Prefetch, Q
from rest_framework import permissions, status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.views import APIView
from rest_framework.decorators import action
from rest_framework.response import Response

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
from .serializers import (
    BillingCheckoutSerializer,
    CategorySerializer,
    CustomerDemandSerializer,
    CustomerSerializer,
    NotificationSerializer,
    ProductSerializer,
    ProductTypeSerializer,
    PrescriptionSerializer,
    ReservationSerializer,
    StockTransferSerializer,
    StoreInventorySerializer,
    StoreSerializer,
    LoginSerializer,
    UserSerializer,
    UserCreateSerializer,
)
from .permissions import IsManagerOrSuperAdmin, IsSuperAdmin, get_user_role


def _assigned_store_id(user):
    if user.is_superuser:
        return None
    profile = getattr(user, "profile", None)
    return getattr(profile, "store_id", None)


class StoreViewSet(viewsets.ModelViewSet):
    queryset = Store.objects.all().order_by("name")
    serializer_class = StoreSerializer
    permission_classes = [IsManagerOrSuperAdmin]


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all().order_by("name")
    serializer_class = CategorySerializer
    permission_classes = [IsManagerOrSuperAdmin]


class ProductTypeViewSet(viewsets.ModelViewSet):
    queryset = ProductType.objects.all().order_by("name")
    serializer_class = ProductTypeSerializer
    permission_classes = [IsManagerOrSuperAdmin]


class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    queryset = Product.objects.all()
    permission_classes = [IsManagerOrSuperAdmin]

    def get_queryset(self):
        search = self.request.query_params.get("search")
        queryset = Product.objects.prefetch_related(
            Prefetch("store_inventories", queryset=StoreInventory.objects.select_related("store"))
        ).order_by("name")
        if search:
            queryset = queryset.filter(Q(name__icontains=search) | Q(sku__icontains=search))
        return queryset

    @action(detail=True, methods=["get"], url_path="availability")
    def availability(self, request, pk=None):
        store_id = request.query_params.get("store_id")
        product = self.get_object()
        inventories = product.store_inventories.select_related("store").all()

        requested_stock = 0
        requested_store_name = ""
        stores_payload = []
        for item in inventories:
            stores_payload.append(
                {
                    "store_id": item.store_id,
                    "store_name": item.store.name,
                    "store_code": item.store.code,
                    "stock": item.stock,
                }
            )
            if store_id and str(item.store_id) == str(store_id):
                requested_stock = item.stock
                requested_store_name = item.store.name

        available_elsewhere = any(
            s["stock"] > 0 and str(s["store_id"]) != str(store_id) for s in stores_payload
        ) if store_id else any(s["stock"] > 0 for s in stores_payload)

        payload = {
            "product_id": product.id,
            "product_name": product.name,
            "requested_store": requested_store_name,
            "requested_store_stock": requested_stock,
            "available_in_other_stores": available_elsewhere,
            "stores": stores_payload,
        }
        return Response(payload)


class StoreInventoryViewSet(viewsets.ModelViewSet):
    queryset = StoreInventory.objects.select_related("store", "product").all()
    serializer_class = StoreInventorySerializer
    permission_classes = [IsManagerOrSuperAdmin]

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.user.is_superuser:
            return queryset
        profile = getattr(self.request.user, "profile", None)
        if profile and profile.store_id:
            return queryset.filter(store_id=profile.store_id)
        return queryset.none()

    def _validate_store_access(self, store_id):
        assigned_store_id = _assigned_store_id(self.request.user)
        if assigned_store_id and not store_id:
            return Response({"store": ["This field is required."]}, status=status.HTTP_400_BAD_REQUEST)
        if assigned_store_id and int(store_id) != int(assigned_store_id):
            return Response(
                {"detail": "You can only manage inventory for your assigned store."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return None

    def create(self, request, *args, **kwargs):
        denied = self._validate_store_access(request.data.get("store"))
        if denied:
            return denied
        return super().create(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        store_id = request.data.get("store", instance.store_id)
        denied = self._validate_store_access(store_id)
        if denied:
            return denied
        return super().update(request, *args, **kwargs)


class StockTransferViewSet(viewsets.ModelViewSet):
    queryset = StockTransfer.objects.select_related("from_store", "to_store", "product").all()
    serializer_class = StockTransferSerializer
    permission_classes = [IsManagerOrSuperAdmin]

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.user.is_superuser:
            return queryset
        profile = getattr(self.request.user, "profile", None)
        if profile and profile.store_id:
            return queryset.filter(Q(from_store_id=profile.store_id) | Q(to_store_id=profile.store_id))
        return queryset.none()

    def _validate_transfer_store_access(self, from_store_id, to_store_id):
        assigned_store_id = _assigned_store_id(self.request.user)
        if not assigned_store_id:
            return None
        if not from_store_id or not to_store_id:
            return Response(
                {"detail": "Both source and destination stores are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if int(from_store_id) != int(assigned_store_id):
            return Response(
                {"detail": "You can only initiate transfers from your assigned store."},
                status=status.HTTP_403_FORBIDDEN,
            )
        if int(to_store_id) == int(assigned_store_id):
            return Response(
                {"detail": "Destination store must be different from your assigned store."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return None

    def create(self, request, *args, **kwargs):
        denied = self._validate_transfer_store_access(request.data.get("from_store"), request.data.get("to_store"))
        if denied:
            return denied
        return super().create(request, *args, **kwargs)

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        transfer = self.get_object()
        if transfer.status != StockTransfer.Status.PENDING:
            return Response({"detail": "Only pending transfers can be approved."}, status=status.HTTP_400_BAD_REQUEST)
        transfer.status = StockTransfer.Status.APPROVED
        transfer.approved_by = request.user.get_username() or "manager"
        transfer.save(update_fields=["status", "approved_by", "updated_at"])
        Notification.objects.create(
            type=Notification.Type.TRANSFER_UPDATE,
            message=f"Transfer {transfer.id} approved for {transfer.product.name}",
        )
        return Response(self.get_serializer(transfer).data)

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        transfer = self.get_object()
        if transfer.status != StockTransfer.Status.APPROVED:
            return Response({"detail": "Transfer must be approved first."}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            to_inv, _ = StoreInventory.objects.select_for_update().get_or_create(
                store=transfer.to_store, product=transfer.product, defaults={"stock": 0}
            )
            try:
                from_inv = StoreInventory.objects.select_for_update().get(
                    store=transfer.from_store, product=transfer.product
                )
            except ObjectDoesNotExist:
                # Legacy-safe path: allow completion if destination already reflects moved stock.
                if to_inv.stock < transfer.quantity:
                    return Response(
                        {"detail": "Source store does not have this product in inventory."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                transfer.status = StockTransfer.Status.COMPLETED
                transfer.save(update_fields=["status", "updated_at"])
                Notification.objects.create(
                    type=Notification.Type.TRANSFER_UPDATE,
                    message=f"Transfer {transfer.id} completed for {transfer.product.name}",
                )
                return Response(self.get_serializer(transfer).data)

            if from_inv.stock < transfer.quantity:
                return Response({"detail": "Insufficient stock in source store."}, status=status.HTTP_400_BAD_REQUEST)

            from_inv.stock = from_inv.stock - transfer.quantity
            to_inv.stock = to_inv.stock + transfer.quantity
            from_inv.save(update_fields=["stock"])
            to_inv.save(update_fields=["stock"])
            transfer.status = StockTransfer.Status.COMPLETED
            transfer.save(update_fields=["status", "updated_at"])

        Notification.objects.create(
            type=Notification.Type.TRANSFER_UPDATE,
            message=f"Transfer {transfer.id} completed for {transfer.product.name}",
        )
        return Response(self.get_serializer(transfer).data)


class ReservationViewSet(viewsets.ModelViewSet):
    queryset = Reservation.objects.select_related("customer", "product", "source_store", "pickup_store").all()
    serializer_class = ReservationSerializer
    permission_classes = [IsManagerOrSuperAdmin]

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.user.is_superuser:
            return queryset
        profile = getattr(self.request.user, "profile", None)
        if profile and profile.store_id:
            return queryset.filter(Q(source_store_id=profile.store_id) | Q(pickup_store_id=profile.store_id))
        return queryset.none()

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        assigned_store_id = _assigned_store_id(request.user)
        source_store_id = serializer.validated_data["source_store"].id
        if assigned_store_id and source_store_id != assigned_store_id:
            return Response(
                {"detail": "You can only create reservations from your assigned store."},
                status=status.HTTP_403_FORBIDDEN,
            )
        with transaction.atomic():
            source_inventory = StoreInventory.objects.select_for_update().get(
                store=serializer.validated_data["source_store"],
                product=serializer.validated_data["product"],
            )
            source_inventory.stock -= serializer.validated_data["quantity"]
            source_inventory.save(update_fields=["stock", "updated_at"])
            reservation = serializer.save()
        return Response(self.get_serializer(reservation).data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        previous_status = instance.status
        next_status = serializer.validated_data.get("status", previous_status)
        if previous_status == Reservation.Status.RESERVED and next_status == Reservation.Status.CANCELLED:
            with transaction.atomic():
                source_inventory = StoreInventory.objects.select_for_update().get(
                    store=instance.source_store,
                    product=instance.product,
                )
                source_inventory.stock += instance.quantity
                source_inventory.save(update_fields=["stock", "updated_at"])
                reservation = serializer.save()
            return Response(self.get_serializer(reservation).data)
        reservation = serializer.save()
        return Response(self.get_serializer(reservation).data)


class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all().order_by("-created_at")
    serializer_class = CustomerSerializer
    permission_classes = [IsManagerOrSuperAdmin]


class PrescriptionViewSet(viewsets.ModelViewSet):
    queryset = Prescription.objects.select_related("customer").all().order_by("-created_at")
    serializer_class = PrescriptionSerializer
    permission_classes = [IsManagerOrSuperAdmin]


class CustomerDemandViewSet(viewsets.ModelViewSet):
    queryset = CustomerDemand.objects.select_related("customer", "product", "requested_store").all()
    serializer_class = CustomerDemandSerializer
    permission_classes = [IsManagerOrSuperAdmin]

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.user.is_superuser:
            return queryset
        profile = getattr(self.request.user, "profile", None)
        if profile and profile.store_id:
            return queryset.filter(requested_store_id=profile.store_id)
        return queryset.none()

    def create(self, request, *args, **kwargs):
        assigned_store_id = _assigned_store_id(request.user)
        requested_store_id = request.data.get("requested_store")
        if assigned_store_id and not requested_store_id:
            return Response({"requested_store": ["This field is required."]}, status=status.HTTP_400_BAD_REQUEST)
        if assigned_store_id and int(requested_store_id) != int(assigned_store_id):
            return Response(
                {"detail": "You can only create demand for your assigned store."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().create(request, *args, **kwargs)


class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.select_related("customer").all().order_by("-created_at")
    serializer_class = NotificationSerializer
    permission_classes = [IsManagerOrSuperAdmin]


class BillingCheckoutAPIView(APIView):
    permission_classes = [IsManagerOrSuperAdmin]

    def post(self, request):
        serializer = BillingCheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        store = Store.objects.filter(id=data["store_id"]).first()
        if not store:
            return Response({"store_id": ["Store not found."]}, status=status.HTTP_400_BAD_REQUEST)

        if not request.user.is_superuser:
            profile = getattr(request.user, "profile", None)
            if not profile or profile.store_id != store.id:
                return Response(
                    {"detail": "You can only create bills for your assigned store."},
                    status=status.HTTP_403_FORBIDDEN,
                )

        items = data["items"]
        product_ids = [item["product_id"] for item in items]
        quantities_by_product = {}
        for item in items:
            quantities_by_product[item["product_id"]] = quantities_by_product.get(item["product_id"], 0) + item["quantity"]

        with transaction.atomic():
            locked_inventory = StoreInventory.objects.select_for_update().select_related("product").filter(
                store_id=store.id,
                product_id__in=product_ids,
            )
            inventory_by_product = {row.product_id: row for row in locked_inventory}

            missing_products = [pid for pid in quantities_by_product.keys() if pid not in inventory_by_product]
            if missing_products:
                return Response(
                    {"detail": "Some items are not available in selected store inventory."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            insufficient = []
            for product_id, required_qty in quantities_by_product.items():
                inv = inventory_by_product[product_id]
                if inv.stock < required_qty:
                    insufficient.append(
                        {
                            "product_id": product_id,
                            "product_name": inv.product.name,
                            "available": inv.stock,
                            "required": required_qty,
                        }
                    )
            if insufficient:
                return Response(
                    {"detail": "Insufficient stock for one or more items.", "items": insufficient},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            for product_id, required_qty in quantities_by_product.items():
                inv = inventory_by_product[product_id]
                inv.stock = inv.stock - required_qty
                inv.save(update_fields=["stock", "updated_at"])

        return Response(
            {
                "detail": "Bill checkout completed and stock updated.",
                "store_id": store.id,
                "items_count": len(items),
            },
            status=status.HTTP_200_OK,
        )


class LoginAPIView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate(
            username=serializer.validated_data["username"],
            password=serializer.validated_data["password"],
        )
        if not user:
            return Response({"detail": "Invalid username or password."}, status=status.HTTP_401_UNAUTHORIZED)

        token, _ = Token.objects.get_or_create(user=user)
        return Response({"token": token.key, "user": UserSerializer(user).data})


class MeAPIView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)


class UserViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request):
        queryset = User.objects.select_related("profile", "profile__store").order_by("username")
        if not request.user.is_superuser:
            role = get_user_role(request.user)
            queryset = queryset.exclude(is_superuser=True)
            if role == UserProfile.Role.MANAGER:
                profile = getattr(request.user, "profile", None)
                queryset = queryset.filter(profile__store_id=getattr(profile, "store_id", None))
        return Response(UserSerializer(queryset, many=True).data)

    def create(self, request):
        if not IsSuperAdmin().has_permission(request, self):
            return Response({"detail": "Only Super Admin can create users."}, status=status.HTTP_403_FORBIDDEN)

        serializer = UserCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if User.objects.filter(username=data["username"]).exists():
            return Response({"username": ["A user with this username already exists."]}, status=status.HTTP_400_BAD_REQUEST)

        store = None
        if data.get("store_id"):
            store = Store.objects.filter(id=data["store_id"]).first()
            if not store:
                return Response({"store_id": ["Store not found."]}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            user = User.objects.create_user(
                username=data["username"],
                password=data["password"],
                first_name=data.get("first_name", ""),
                last_name=data.get("last_name", ""),
                email=data.get("email", ""),
                is_staff=data["role"] in (UserProfile.Role.SUPER_ADMIN, UserProfile.Role.MANAGER),
                is_superuser=data["role"] == UserProfile.Role.SUPER_ADMIN,
            )
            profile, _ = UserProfile.objects.get_or_create(user=user)
            profile.role = data["role"]
            profile.store = store
            profile.save(update_fields=["role", "store", "updated_at"])

        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)
