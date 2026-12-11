import datetime
import jwt
from django.conf import settings
from django.contrib.auth.hashers import check_password
from rest_framework import authentication, exceptions

from core.models import User

PLACEHOLDER_HASHES = {"", "DJANGO_ACCOUNT_REQUIRED", "PLACEHOLDER", "NONE"}


def is_usable_password_hash(password_hash: str) -> bool:
    """Reject placeholder or empty password hashes from SQL seed scripts."""
    if not password_hash or password_hash.strip() in PLACEHOLDER_HASHES:
        return False
    return "$" in password_hash


def authenticate_user_credentials(identifier: str, password: str):
    """Validate username/email and password against the users table."""
    if not identifier or not password:
        return None
    ident = identifier.strip()
    user = (
        User.objects.select_related("student", "faculty")
        .filter(username__iexact=ident)
        .first()
        or User.objects.select_related("student", "faculty")
        .filter(email__iexact=ident)
        .first()
    )
    if not user or not is_usable_password_hash(user.password_hash):
        return None
    if not check_password(password, user.password_hash):
        return None
    return user


def create_tokens_for_user(user: User) -> dict:
    """Issue signed access and refresh JWT tokens for an authenticated user."""
    now = datetime.datetime.now(datetime.timezone.utc)
    access_exp = now + datetime.timedelta(minutes=settings.JWT_ACCESS_MINUTES)
    refresh_exp = now + datetime.timedelta(days=settings.JWT_REFRESH_DAYS)

    access_payload = {
        "sub": str(user.user_id),
        "username": user.username,
        "role": user.role,
        "type": "access",
        "iat": now,
        "exp": access_exp,
    }
    refresh_payload = {
        "sub": str(user.user_id),
        "type": "refresh",
        "iat": now,
        "exp": refresh_exp,
    }
    return {
        "access": jwt.encode(access_payload, settings.JWT_SECRET, algorithm="HS256"),
        "refresh": jwt.encode(refresh_payload, settings.JWT_SECRET, algorithm="HS256"),
        "expires_in": settings.JWT_ACCESS_MINUTES * 60,
    }


def decode_token(token: str, expected_type: str = "access") -> dict:
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        raise exceptions.AuthenticationFailed("Session expired. Please sign in again.")
    except jwt.InvalidTokenError:
        raise exceptions.AuthenticationFailed("Invalid authentication token.")

    if payload.get("type") != expected_type:
        raise exceptions.AuthenticationFailed("Invalid token type.")
    return payload


class JWTAuthentication(authentication.BaseAuthentication):
    keyword = "Bearer"

    def authenticate(self, request):
        auth_header = authentication.get_authorization_header(request).decode("utf-8")
        if not auth_header:
            return None

        parts = auth_header.split()
        if len(parts) != 2 or parts[0] != self.keyword:
            raise exceptions.AuthenticationFailed("Invalid Authorization header format.")

        payload = decode_token(parts[1], expected_type="access")
        try:
            user_id = int(payload["sub"])
        except (KeyError, ValueError, TypeError):
            raise exceptions.AuthenticationFailed("Malformed token subject.")

        user = User.objects.select_related("student", "faculty").filter(user_id=user_id).first()
        if not user or not is_usable_password_hash(user.password_hash):
            raise exceptions.AuthenticationFailed("User account is unavailable.")

        return (user, payload)

    def authenticate_header(self, request):
        return self.keyword
