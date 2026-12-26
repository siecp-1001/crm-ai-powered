from django.urls import path
from . import views

urlpatterns = [
    path("login/", views.login),
    path("logout/", views.logout),
    path("me/", views.me),
    path("password/", views.change_password),
]