from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/crm/", include("crm.urls")),
    path("api/dashboard/", include("dashboard.urls")),
    path("api/", include("tasks.urls")),
    path("api/assistant/", include("assistant.urls")),
]