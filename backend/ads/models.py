from django.db import models


class AdMetric(models.Model):
    """One campaign on one day, copied from Meta or Google Ads."""

    PLATFORMS = [("meta", "Meta"), ("google", "Google Ads")]

    platform = models.CharField(max_length=10, choices=PLATFORMS)
    account_id = models.CharField(max_length=40)
    campaign_id = models.CharField(max_length=40)
    campaign_name = models.CharField(max_length=300)
    date = models.DateField()
    currency = models.CharField(max_length=8, blank=True)
    spend = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    impressions = models.BigIntegerField(default=0)
    clicks = models.BigIntegerField(default=0)
    conversions = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    revenue = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    synced_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "platform", "campaign_name"]
        constraints = [
            models.UniqueConstraint(
                fields=["platform", "account_id", "campaign_id", "date"],
                name="uniq_ad_metric",
            )
        ]
        indexes = [models.Index(fields=["date"])]

    def __str__(self):
        return f"{self.platform} {self.campaign_name} {self.date}"