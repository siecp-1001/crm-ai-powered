from django.db.models import Max
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle

from .clients import configured, sync
from .metrics import AGG, clamp_days, ratios, since_date
from .models import AdMetric


class SyncThrottle(UserRateThrottle):
    scope = "ads_sync"
    rate = "6/min"


@api_view(["GET"])
@permission_classes([IsAdminUser])
def ads_status(request):
    last = AdMetric.objects.aggregate(m=Max("synced_at"))["m"]
    return Response({
        "configured": configured(),
        "last_synced": last.isoformat() if last else None,
        "rows": AdMetric.objects.count(),
    })


@api_view(["POST"])
@permission_classes([IsAdminUser])
@throttle_classes([SyncThrottle])
def ads_sync(request):
    data = request.data if isinstance(request.data, dict) else {}
    return Response(sync(clamp_days(data.get("days"))))


@api_view(["GET"])
@permission_classes([IsAdminUser])
def ads_summary(request):
    days = clamp_days(request.query_params.get("days"))
    qs = AdMetric.objects.filter(date__gte=since_date(days))
    totals = [
        {"currency": r["currency"], **ratios(r)}
        for r in qs.values("currency").annotate(**AGG)
    ]
    campaigns = [
        {
            "platform": r["platform"],
            "campaign_id": r["campaign_id"],
            "campaign_name": r["campaign_name"],
            "currency": r["currency"],
            **ratios(r),
        }
        for r in qs.values("platform", "campaign_id", "campaign_name", "currency")
        .annotate(**AGG)
        .order_by("-t_spend")[:100]
    ]
    return Response({"days": days, "totals": totals, "campaigns": campaigns})