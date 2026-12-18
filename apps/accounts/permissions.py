from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import User


def _role(request):
    user = request.user
    return user.role if user and user.is_authenticated else None


class IsAdmin(BasePermission):
    message = "Bu işlem için yönetici yetkisi gerekir."

    def has_permission(self, request, view):
        return _role(request) == User.Role.ADMIN


class IsStaff(BasePermission):
    message = "Bu işlem için personel yetkisi gerekir."

    def has_permission(self, request, view):
        return _role(request) in (User.Role.STAFF, User.Role.ADMIN)


class IsBranchManager(BasePermission):
    message = "Bu işlem için şube yöneticisi yetkisi gerekir."

    def has_permission(self, request, view):
        role = _role(request)
        if role == User.Role.MANAGER:
            return request.user.branch_id is not None
        return role == User.Role.ADMIN


def managed_branch_id(user):
    return user.branch_id if user.role == User.Role.MANAGER else None


class IsCustomer(BasePermission):
    message = "Bu işlem yalnızca müşteri hesaplarıyla yapılabilir."

    def has_permission(self, request, view):
        return _role(request) == User.Role.CUSTOMER


class IsVehicleOwner(BasePermission):
    message = "Bu işlem yalnızca araç sahibi hesaplarıyla yapılabilir."

    def has_permission(self, request, view):
        return _role(request) == User.Role.OWNER


class IsOwnerOrStaff(BasePermission):
    message = "Bu kayda erişim yetkiniz yok."

    def has_object_permission(self, request, view, obj):
        if _role(request) in (User.Role.STAFF, User.Role.ADMIN):
            return True
        owner = getattr(obj, "user", obj)
        return owner == request.user


class IsAdminOrReadOnly(BasePermission):
    message = "Bu işlem için yönetici yetkisi gerekir."

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return _role(request) == User.Role.ADMIN
