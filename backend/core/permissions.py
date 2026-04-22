from rest_framework.permissions import BasePermission

from .models import UserProfile


def get_user_role(user):
    if not user or not user.is_authenticated:
        return None
    if user.is_superuser:
        return UserProfile.Role.SUPER_ADMIN
    try:
        return user.profile.role
    except UserProfile.DoesNotExist:
        return UserProfile.Role.MANAGER if user.is_staff else UserProfile.Role.USER


class IsSuperAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_superuser)


class IsManagerOrSuperAdmin(BasePermission):
    def has_permission(self, request, view):
        role = get_user_role(request.user)
        return role in (UserProfile.Role.SUPER_ADMIN, UserProfile.Role.MANAGER)
