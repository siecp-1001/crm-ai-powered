from django.urls import path
from . import views

urlpatterns = [
    path("status/", views.ads_status),
    path("sync/", views.ads_sync),
    path("summary/", views.ads_summary),
]