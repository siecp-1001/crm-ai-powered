from datetime import date, timedelta
from decimal import Decimal

from django.db.models import Sum

from .models import AdMetric

# Names must not match model fields, or Django refuses the query.
AGG = dict(
    t_spend=Sum("spend"),
    t_impressions=Sum("impressions"),
    t_clicks=Sum("clicks"),
    t_conversions=Sum("conversions"),
    t_revenue=Sum("revenue"),
)


def _d(x):
    return Decimal(str(x or 0))


def _div(a, b):
    return float(a / b) if b else None


def ratios(row):
    spend, revenue = _d(row.get("t_spend")), _d(row.get("t_revenue"))
    conversions = _d(row.get("t_conversions"))
    impressions, clicks = int(row.get("t_impressions") or 0), int(row.get("t_clicks") or 0)
    return {
        "spend": float(spend),
        "impressions": impressions,
        "clicks": clicks,
        "conversions": float(conversions),
        "revenue": float(revenue),
        "ctr": _div(Decimal(clicks) * 100, Decimal(impressions)),
        "cpc": _div(spend, Decimal(clicks)),
        "cpa": _div(spend, conversions),
        "roas": _div(revenue, spend),
    }


def clamp_days(value, default=30):
    try:
        n = int(value)
    except (TypeError, ValueError):
        n = default
    return max(1, min(n, 90))


def since_date(days):
    return date.today() - timedelta(days=days - 1)


def prompt_text(days=30, limit=15):
    """Short text for the assistant: top campaigns by spend, with exact numbers."""
    rows = (
        AdMetric.objects.filter(date__gte=since_date(days))
        .values("platform", "campaign_name", "currency")
        .annotate(**AGG)
        .order_by("-t_spend")[:limit]
    )
    lines = []
    for r in rows:
        x = ratios(r)
        fmt = lambda v: "n/a" if v is None else f"{v:.2f}"
        lines.append(
            f"- [{r['platform']}] {r['campaign_name'][:80]} | spend {x['spend']:.2f} {r['currency']}"
            f" | clicks {x['clicks']} | CTR {fmt(x['ctr'])}% | results {x['conversions']:.0f}"
            f" | cost per result {fmt(x['cpa'])} | ROAS {fmt(x['roas'])}"
        )
    return "\n".join(lines)