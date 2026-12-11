from django.db import IntegrityError
from django.db.models import ProtectedError
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    """Return consistent JSON error payloads without leaking internal stack traces."""
    if isinstance(exc, ProtectedError):
        return Response(
            {
                "detail": "This record is referenced by other records and cannot be deleted.",
                "code": "protected_reference",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )
    if isinstance(exc, IntegrityError):
        return Response(
            {
                "detail": "Database constraint violation: duplicate or invalid reference.",
                "code": "integrity_error",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    response = exception_handler(exc, context)
    if response is not None and isinstance(response.data, dict) and "detail" not in response.data:
        response.data = {"detail": "Validation failed.", "errors": response.data}
    return response
