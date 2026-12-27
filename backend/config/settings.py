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


# =====================================================================
# Production on Vercel. Values come from Vercel environment variables.
# =====================================================================
IS_VERCEL = bool(os.environ.get("VERCEL"))

ALLOWED_HOSTS = [
    h.strip()
    for h in _secret("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1,.vercel.app").split(",")
    if h.strip()
]

# Let the frontend call the API
INSTALLED_APPS += ["corsheaders"]
MIDDLEWARE.insert(1, "whitenoise.middleware.WhiteNoiseMiddleware")
MIDDLEWARE.insert(2, "corsheaders.middleware.CorsMiddleware")
CORS_ALLOWED_ORIGINS = [
    o.strip()
    for o in _secret("FRONTEND_ORIGINS", "http://localhost:5173").split(",")
    if o.strip()
]
CSRF_TRUSTED_ORIGINS = [o for o in CORS_ALLOWED_ORIGINS if o.startswith("https://")] + [
    "https://*.vercel.app"
]

# Vercel terminates HTTPS in front of Django. Without this line the HTTPS redirect loops forever.
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

# Database: a hosted PostgreSQL (SQLite can't keep data on Vercel)
DATABASE_URL = _secret("DATABASE_URL")
if DATABASE_URL:
    import dj_database_url

    DATABASES = {
        "default": dj_database_url.parse(DATABASE_URL, conn_max_age=0, ssl_require=True)
    }
elif IS_VERCEL:
    raise RuntimeError("Set the DATABASE_URL environment variable (a hosted PostgreSQL).")

# Static files for the admin pages (no build step needed)
STATIC_ROOT = BASE_DIR / "staticfiles"
WHITENOISE_USE_FINDERS = True
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}

# Uploaded photos and chat files: S3-compatible storage (Cloudflare R2, Supabase Storage, AWS S3)
if _secret("S3_BUCKET"):
    INSTALLED_APPS += ["storages"]
    STORAGES["default"] = {"BACKEND": "storages.backends.s3.S3Storage"}
    AWS_STORAGE_BUCKET_NAME = _secret("S3_BUCKET")
    AWS_S3_ENDPOINT_URL = _secret("S3_ENDPOINT") or None
    AWS_ACCESS_KEY_ID = _secret("S3_KEY")
    AWS_SECRET_ACCESS_KEY = _secret("S3_SECRET")
    AWS_S3_REGION_NAME = _secret("S3_REGION", "auto")
    AWS_S3_CUSTOM_DOMAIN = _secret("S3_PUBLIC_DOMAIN") or None
    AWS_QUERYSTRING_AUTH = False
    AWS_DEFAULT_ACL = None
    AWS_S3_FILE_OVERWRITE = False
elif IS_VERCEL:
    import warnings

    warnings.warn("S3_BUCKET is not set: uploaded photos and files will NOT be kept on Vercel.")

EMAIL_TIMEOUT = 10    