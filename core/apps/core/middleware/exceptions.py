import logging
from django.http import JsonResponse
from django.shortcuts import render
from django.utils.deprecation import MiddlewareMixin
from rest_framework.views import exception_handler as drf_exception_handler
from rest_framework import exceptions as drf_exceptions
from django.core.exceptions import ValidationError as DjangoValidationError
from django.conf import settings
from rest_framework.response import Response
from rest_framework import status

logger = logging.getLogger('indra_os.core')

def custom_exception_handler(exc, context):
    """
    Unified REST API custom exception handler.
    Reformats validation, auth, permission, database, and system errors
    into the standard error response structure.
    """
    response = drf_exception_handler(exc, context)
    
    # Log the exception details
    logger.error(f"API Error caught: {str(exc)}", exc_info=exc)

    if response is not None:
        # Standard DRF exceptions
        error_code = "API_ERROR"
        if isinstance(exc, drf_exceptions.ValidationError):
            error_code = "VALIDATION_ERROR"
        elif isinstance(exc, (drf_exceptions.AuthenticationFailed, drf_exceptions.NotAuthenticated)):
            error_code = "AUTHENTICATION_ERROR"
        elif isinstance(exc, drf_exceptions.PermissionDenied):
            error_code = "AUTHORIZATION_ERROR"
        elif isinstance(exc, drf_exceptions.NotFound):
            error_code = "NOT_FOUND"

        details = response.data
        message = "A validation or request error occurred."
        
        # Extract friendly message
        if isinstance(details, dict) and "detail" in details:
            message = details.pop("detail")
        elif isinstance(details, list) and len(details) > 0:
            message = str(details[0])

        response.data = {
            "status": False,
            "message": message,
            "error_code": error_code,
            "details": details
        }
    else:
        # Non-DRF raw exceptions (database errors, KeyError, division by zero, etc.)
        error_code = "SYSTEM_ERROR"
        message = "A system or database runtime error occurred."
        details = {}
        
        if isinstance(exc, DjangoValidationError):
            error_code = "VALIDATION_ERROR"
            message = "Validation failed."
            details = exc.message_dict if hasattr(exc, "message_dict") else exc.messages
            response = Response({
                "status": False,
                "message": message,
                "error_code": error_code,
                "details": details
            }, status=status.HTTP_400_BAD_REQUEST)
        else:
            response = Response({
                "status": False,
                "message": str(exc) if settings.DEBUG else message,
                "error_code": error_code,
                "details": {}
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    return response


class GlobalExceptionMiddleware(MiddlewareMixin):
    """
    Centralized middleware catching uncaught exceptions for HTML page requests.
    Returns JSON formatted responses for API endpoints and renders user-friendly
    error pages for regular views when DEBUG=False.
    """
    def process_exception(self, request, exception):
        # Log the critical unhandled exception
        logger.critical(f"Unhandled Exception on {request.path}: {str(exception)}", exc_info=exception)

        # For API requests, return JSON
        if request.path.startswith('/api/') or request.headers.get('accept') == 'application/json':
            message = str(exception) if settings.DEBUG else "An internal server error occurred."
            return JsonResponse({
                "status": False,
                "message": message,
                "error_code": "INTERNAL_SERVER_ERROR",
                "details": {}
            }, status=500)

        # For HTML pages (when not in debug mode), render a polite error template
        if not settings.DEBUG:
            try:
                return render(request, 'errors/500.html', status=500)
            except Exception:
                from django.http import HttpResponse
                return HttpResponse(
                    "<h1>500 Internal Server Error</h1><p>INDRA OS encountered an unexpected error.</p>", 
                    status=500
                )
        
        # In debug mode, let standard Django traceback run
        return None
