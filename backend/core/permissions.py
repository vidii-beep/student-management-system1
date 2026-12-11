from rest_framework import permissions


class IsAdminRole(permissions.BasePermission):
    """Allow access strictly to Admin users."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and getattr(request.user, "is_authenticated", False)
            and request.user.role == "Admin"
        )


class IsAdminOrReadOnly(permissions.BasePermission):
    """Allow read access to any authenticated user; write access strictly to Admin."""

    def has_permission(self, request, view):
        if not (request.user and getattr(request.user, "is_authenticated", False)):
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user.role == "Admin"


class IsAdminOrFacultyWriteReadAll(permissions.BasePermission):
    """Allow authenticated read access (scoped in view), and Admin/Faculty write access."""

    def has_permission(self, request, view):
        if not (request.user and getattr(request.user, "is_authenticated", False)):
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user.role in ("Admin", "Faculty")


class IsAdminOrReadOwn(permissions.BasePermission):
    """Admin has full access; Faculty/Student can only read (and queryset scopes to own records)."""

    def has_permission(self, request, view):
        if not (request.user and getattr(request.user, "is_authenticated", False)):
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user.role == "Admin"
