from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/social/", include("social.urls")),
    path("api/crm/", include("crm.urls")),
    path("api/dashboard/", include("dashboard.urls")),
    path("api/assistant/", include("assistant.urls")),
    path("api/ads/", include("ads.urls")),
    path("api/", include("tasks.urls")),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)