from django.contrib import admin
from .models import AdMetric


@admin.register(AdMetric)
class AdMetricAdmin(admin.ModelAdmin):
    list_display = ("date", "platform", "campaign_name", "spend", "clicks", "conversions", "revenue", "currency")
    list_filter = ("platform", "date")
    search_fields = ("campaign_name", "campaign_id")