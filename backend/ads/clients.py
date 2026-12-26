import json
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, timedelta
from decimal import Decimal, InvalidOperation

from django.conf import settings
from django.db import transaction

from .models import AdMetric

# When a campaign reports several kinds of results, the first one found here is counted.
CONVERSION_PRIORITY = [
    "omni_purchase",
    "purchase",
    "lead",
    "offsite_conversion.fb_pixel_lead",
    "onsite_conversion.lead_grouped",
    "onsite_conversion.messaging_conversation_started_7d",
]
TWO = Decimal("0.01")


class AdsError(Exception):
    """A readable error message. It never contains a token."""


def dec(value):
    try:
        return Decimal(str(value if value not in (None, "") else 0))
    except InvalidOperation:
        return Decimal(0)


def whole(value):
    try:
        return int(float(value or 0))
    except (TypeError, ValueError):
        return 0


def _detail(e):
    try:
        body = json.loads(e.read().decode())
    except (ValueError, OSError):
        return ""
    if not isinstance(body, dict):
        return ""
    err = body.get("error", "")
    if isinstance(err, dict):
        return str(err.get("message", ""))[:300]
    return str(err)[:300]


def _get_json(req):
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            return json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        raise AdsError(f"HTTP {e.code}: {_detail(e)}".strip()) from None
    except (urllib.error.URLError, TimeoutError, ConnectionError):
        raise AdsError("Could not reach Meta.") from None
    except ValueError:
        raise AdsError("Meta sent an unreadable answer.") from None


def _by_type(items):
    return {
        i.get("action_type"): dec(i.get("value"))
        for i in (items or [])
        if isinstance(i, dict)
    }


def fetch_meta(account_id, since, until):
    act = account_id if account_id.startswith("act_") else f"act_{account_id}"
    params = urllib.parse.urlencode({
        "level": "campaign",
        "fields": "campaign_id,campaign_name,spend,impressions,clicks,actions,action_values,account_currency",
        "time_increment": 1,
        "time_range": json.dumps({"since": since.isoformat(), "until": until.isoformat()}),
        "limit": 500,
        "access_token": settings.META_ACCESS_TOKEN,
    })
    url = f"https://graph.facebook.com/{settings.META_API_VERSION}/{act}/insights?{params}"
    rows, pages = [], 0
    while url and pages < 50:
        data = _get_json(urllib.request.Request(url))
        for r in data.get("data", []):
            if not r.get("date_start"):
                continue
            actions, values = _by_type(r.get("actions")), _by_type(r.get("action_values"))
            kind = next((k for k in CONVERSION_PRIORITY if k in actions), None)
            rows.append({
                "account_id": act.replace("act_", ""),
                "campaign_id": str(r.get("campaign_id", "")),
                "campaign_name": str(r.get("campaign_name", ""))[:300],
                "date": r["date_start"],
                "currency": str(r.get("account_currency", ""))[:8],
                "spend": dec(r.get("spend")).quantize(TWO),
                "impressions": whole(r.get("impressions")),
                "clicks": whole(r.get("clicks")),
                "conversions": actions.get(kind, Decimal(0)).quantize(TWO),
                "revenue": values.get(kind, Decimal(0)).quantize(TWO),
            })
        nxt = (data.get("paging") or {}).get("next")
        url = nxt if nxt and nxt.startswith("https://graph.facebook.com/") else None
        pages += 1
    return rows


def configured():
    return {"meta": bool(settings.META_ACCESS_TOKEN and settings.META_AD_ACCOUNT_IDS)}


def save_rows(rows):
    with transaction.atomic():
        for r in rows:
            AdMetric.objects.update_or_create(
                platform="meta",
                account_id=r["account_id"],
                campaign_id=r["campaign_id"],
                date=r["date"],
                defaults={
                    k: r[k]
                    for k in ("campaign_name", "currency", "spend", "impressions",
                              "clicks", "conversions", "revenue")
                },
            )
    return len(rows)


def sync(days):
    days = max(1, min(int(days), 90))
    until = date.today()
    since = until - timedelta(days=days - 1)
    result = {"saved": 0, "errors": []}

    if not configured()["meta"]:
        result["errors"].append("Meta is not connected. Add your keys to backend/secrets.json.")
        return result

    for account in settings.META_AD_ACCOUNT_IDS:
        try:
            result["saved"] += save_rows(fetch_meta(account, since, until))
        except AdsError as e:
            result["errors"].append(f"Meta {account}: {e}")
    return result