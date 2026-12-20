from django.contrib import admin
from .models import Customer, Opportunity, Activity


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ("name", "company", "email", "phone", "owner")
    search_fields = ("name", "company", "email")


@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display = ("title", "customer", "stage", "expected_revenue", "owner")
    list_filter = ("stage", "owner")


@admin.register(Activity)
class ActivityAdmin(admin.ModelAdmin):
    list_display = ("kind", "summary", "due_date", "done", "owner")
    list_filter = ("kind", "done", "owner")