from django.contrib.auth import authenticate
from django.utils import timezone
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework.throttling import UserRateThrottle
from .auth import TOKEN_MAX_AGE


class LoginThrottle(AnonRateThrottle):
    scope = "login"


def user_data(user):
    return {
        "id": user.id,
        "username": user.username,
        "first_name": user.first_name,
        "email": user.email,
        "is_staff": user.is_staff,
    }


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([LoginThrottle])
def login(request):
    data = request.data if isinstance(request.data, dict) else {}
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))
    user = authenticate(username=username, password=password)
    if user is None:
        return Response(
            {"detail": "Wrong username or password."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    token, created = Token.objects.get_or_create(user=user)
    if not created and timezone.now() - token.created > TOKEN_MAX_AGE:
        token.delete()
        token = Token.objects.create(user=user)
    return Response({"token": token.key, "user": user_data(user)})


@api_view(["POST"])
def logout(request):
    Token.objects.filter(user=request.user).delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET"])
def me(request):
    return Response(user_data(request.user))


class PasswordThrottle(UserRateThrottle):
    scope = "password"
    rate = "5/min"


@api_view(["POST"])
@throttle_classes([PasswordThrottle])
def change_password(request):
    data = request.data if isinstance(request.data, dict) else {}
    current, new = str(data.get("current", "")), str(data.get("new", ""))
    if not request.user.check_password(current):
        return Response({"detail": "Your current password is wrong."},
                        status=status.HTTP_400_BAD_REQUEST)
    try:
        validate_password(new, request.user)
    except DjangoValidationError as e:
        return Response({"detail": " ".join(e.messages)}, status=status.HTTP_400_BAD_REQUEST)
    request.user.set_password(new)
    request.user.save(update_fields=["password"])
    Token.objects.filter(user=request.user).delete()   # signs out other devices
    token = Token.objects.create(user=request.user)
    return Response({"token": token.key})