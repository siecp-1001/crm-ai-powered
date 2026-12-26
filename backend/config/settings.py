import os
from pathlib import Path
import json
BASE_DIR = Path(__file__).resolve().parent.parent

# Local development works as before. For production set DJANGO_DEBUG=0.
DEBUG = os.environ.get("DJANGO_DEBUG", "1") == "1"

SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY")
if not SECRET_KEY:
    if DEBUG:
        SECRET_KEY = "dev-only-insecure-key"
    else:
        raise RuntimeError("Set the DJANGO_SECRET_KEY environment variable.")
ALLOWED_HOSTS = [
    host.strip()
    for host in os.environ.get(
        "DJANGO_ALLOWED_HOSTS",
        "localhost,127.0.0.1,crm-ai-powered.vercel.app"
    ).split(",")
    if host.strip()
]
ALLOWED_HOSTS.append(".vercel.app")
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "rest_framework.authtoken",
    "accounts",
    "tasks",
    "crm",
    "dashboard",
    "assistant",
    "ads",
    "social"
]
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
_SECRETS_FILE = BASE_DIR / "secrets.json"
try:
    _SECRETS = json.loads(_SECRETS_FILE.read_text(encoding="utf-8")) if _SECRETS_FILE.exists() else {}
except (OSError, ValueError):
    _SECRETS = {}


def _secret(name, default=""):
    return str(os.environ.get(name) or _SECRETS.get(name) or default).strip()


def _list(name):
    return [x.strip() for x in _secret(name).split(",") if x.strip()]


META_ACCESS_TOKEN = _secret("META_ACCESS_TOKEN")
META_AD_ACCOUNT_IDS = _list("META_AD_ACCOUNT_IDS")
META_API_VERSION = _secret("META_API_VERSION", "v27.0")

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates",
    "DIRS": [],
    "APP_DIRS": True,
    "OPTIONS": {"context_processors": [
        "django.template.context_processors.request",
        "django.contrib.auth.context_processors.auth",
        "django.contrib.messages.context_processors.messages",
    ]},
}]

WSGI_APPLICATION = "config.wsgi.application"

DATABASES = {
    "default": {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE_DIR / "db.sqlite3"}
}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_TZ = True
STATIC_URL = "static/"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["accounts.auth.ExpiringTokenAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.UserRateThrottle"],
    "DEFAULT_THROTTLE_RATES": {"user": "600/min", "login": "10/min"},
}

# Email (welcome message on sign-up)
EMAIL_HOST = _secret("EMAIL_HOST")
EMAIL_PORT = int(_secret("EMAIL_PORT", "587") or 587)
EMAIL_HOST_USER = _secret("EMAIL_HOST_USER")
EMAIL_HOST_PASSWORD = _secret("EMAIL_HOST_PASSWORD")
EMAIL_USE_TLS = _secret("EMAIL_USE_TLS", "1") not in ("0", "false", "False")
DEFAULT_FROM_EMAIL = _secret("DEFAULT_FROM_EMAIL", EMAIL_HOST_USER or "Recrova Talent <no-reply@localhost>")
EMAIL_BACKEND = (
    "django.core.mail.backends.smtp.EmailBackend"
    if EMAIL_HOST
    else "django.core.mail.backends.console.EmailBackend"   # prints the email in your terminal
)
SITE_URL = _secret("SITE_URL", "http://localhost:5173")
X_FRAME_OPTIONS = "DENY"

LOCAL_AI_BASE_URL = os.environ.get("LOCAL_AI_BASE_URL", "http://localhost:11434/v1")
LOCAL_AI_MODEL = os.environ.get("LOCAL_AI_MODEL", "gemma4:e4b")
LOCAL_AI_TIMEOUT = int(os.environ.get("LOCAL_AI_TIMEOUT", "300"))
SKILLS_DIR = BASE_DIR / "skills"
if not DEBUG:
    SECURE_SSL_REDIRECT = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True