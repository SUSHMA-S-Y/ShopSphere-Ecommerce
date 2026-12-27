from rest_framework import permissions


def _is_admin(user):
    if not (user and user.is_authenticated):
        return False
    return bool(user.is_staff or user.is_superuser or getattr(user, 'role', None) == 'admin')


class IsAdminRole(permissions.BasePermission):
    """Restrict access strictly to administrator accounts."""

    def has_permission(self, request, view):
        return _is_admin(request.user)


class IsAdminOrReadOnly(permissions.BasePermission):
    """Allow public read access, restricting write operations to admin users."""

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return _is_admin(request.user)


class IsOwnerOrAdmin(permissions.BasePermission):
    """Allow access only to the owning user or an administrator."""

    def has_object_permission(self, request, view, obj):
        if not (request.user and request.user.is_authenticated):
            return False
        if _is_admin(request.user):
            return True
        owner = getattr(obj, 'user', None)
        if owner is None and hasattr(obj, 'cart'):
            owner = obj.cart.user
        return owner == request.user
