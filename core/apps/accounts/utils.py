from functools import wraps
from django.core.exceptions import PermissionDenied
from rest_framework import exceptions as drf_exceptions

def role_required(allowed_roles):
    """
    Decorator for views that checks whether the user has one of the allowed roles.
    Supports both standard Django HTML views (raises Django PermissionDenied)
    and Django REST Framework API views (raises DRF PermissionDenied).
    """
    if isinstance(allowed_roles, str):
        allowed_roles = [allowed_roles]

    def decorator(view_func):
        @wraps(view_func)
        def _wrapped_view(request, *args, **kwargs):
            # Resolve request object (handles standard views and CBV methods)
            req = request
            # If standard Django class-based view or DRF ViewSet: first arg is 'self', second is 'request'
            if not hasattr(req, 'user') and len(args) > 0 and hasattr(args[0], 'user'):
                req = args[0]
            elif not hasattr(req, 'user') and hasattr(view_func, '__self__'):
                # In some instances (bound methods) self is already in view_func
                pass

            if not req.user or not req.user.is_authenticated:
                if hasattr(req, 'path') and req.path.startswith('/api/'):
                    raise drf_exceptions.NotAuthenticated("Authentication required.")
                raise PermissionDenied("Authentication required.")

            # Superusers bypass role checks
            if req.user.is_superuser:
                return view_func(request, *args, **kwargs)

            user_role = req.user.role.name if req.user.role else None

            if user_role not in allowed_roles:
                if hasattr(req, 'path') and req.path.startswith('/api/'):
                    raise drf_exceptions.PermissionDenied("You do not have permission to access this resource.")
                raise PermissionDenied("You do not have permission to access this resource.")

            return view_func(request, *args, **kwargs)
        return _wrapped_view
    return decorator
