from django.urls import path
from . import views

urlpatterns = [
    path("chat/", views.chat),
    path("status/", views.ai_status),
    path("conversations/", views.conversations),
    path("conversations/<int:pk>/", views.conversation_detail),
]