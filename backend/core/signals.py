from django.db.models.signals import post_save
from django.dispatch import receiver
from django.contrib.auth.models import User

from .models import CustomerDemand, Notification, StoreInventory, UserProfile


@receiver(post_save, sender=StoreInventory)
def notify_waiting_customers(sender, instance, **kwargs):
    if instance.stock <= 0:
        return

    pending_demands = CustomerDemand.objects.filter(
        product=instance.product, requested_store=instance.store, is_fulfilled=False
    ).select_related("customer")

    for demand in pending_demands:
        Notification.objects.create(
            customer=demand.customer,
            type=Notification.Type.OTHER_STORE_AVAILABLE,
            message=f"{instance.product.name} is now available at {instance.store.name}.",
        )
        demand.is_fulfilled = True
        demand.save(update_fields=["is_fulfilled", "updated_at"])


@receiver(post_save, sender=User)
def create_or_update_profile(sender, instance, created, **kwargs):
    if created:
        default_role = UserProfile.Role.SUPER_ADMIN if instance.is_superuser else (
            UserProfile.Role.MANAGER if instance.is_staff else UserProfile.Role.USER
        )
        UserProfile.objects.create(user=instance, role=default_role)
        return

    UserProfile.objects.get_or_create(
        user=instance,
        defaults={
            "role": UserProfile.Role.SUPER_ADMIN if instance.is_superuser else (
                UserProfile.Role.MANAGER if instance.is_staff else UserProfile.Role.USER
            )
        },
    )
