from django.contrib import admin
from .models import Comment, Post, Profile,Job


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("name", "kind", "verified", "created_at")
    list_filter = ("kind", "verified")
    list_editable = ("verified",)   # tick the box to give someone the verified badge
    search_fields = ("name", "user__email")


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ("id", "author", "created_at")
    search_fields = ("body", "author__email")


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "post", "created_at")


@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display = ("title", "company_name", "poster", "closed", "created_at")
    list_filter = ("closed", "job_type")
    search_fields = ("title", "company_name")    