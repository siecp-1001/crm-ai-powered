from datetime import timedelta

from django.utils import timezone
from rest_framework.authentication import TokenAuthentication
from rest_framework.exceptions import AuthenticationFailed

TOKEN_MAX_AGE = timedelta(days=7)


class ExpiringTokenAuthentication(TokenAuthentication):
    def authenticate_credentials(self, key):
        user, token = super().authenticate_credentials(key)
        if timezone.now() - token.created > TOKEN_MAX_AGE:
            token.delete()
            raise AuthenticationFailed("Session expired. Please sign in again.")
        return user, token