from django.db.models import Count, Sum
from django.db.models.functions import TruncMonth
from rest_framework.decorators import api_view
from rest_framework.response import Response

from crm.models import Opportunity
from tasks.models import Task


@api_view(["GET"])
def stats(request):
    tasks = Task.objects.filter(owner=request.user)
    opps = Opportunity.objects.filter(owner=request.user)

    # Tasks by status
    task_counts = {
        r["status"]: r["n"]
        for r in tasks.values("status").annotate(n=Count("id"))
    }
    tasks_by_status = [
        {"status": value, "label": label, "count": task_counts.get(value, 0)}
        for value, label in Task.Status.choices
    ]

    # Deals by stage
    stage_rows = {
        r["stage"]: r
        for r in opps.values("stage").annotate(n=Count("id"), revenue=Sum("expected_revenue"))
    }
    deals_by_stage = [
        {
            "stage": value,
            "label": label,
            "count": stage_rows.get(value, {}).get("n", 0),
            "revenue": float(stage_rows.get(value, {}).get("revenue") or 0),
        }
        for value, label in Opportunity.Stage.choices
    ]

    # Won revenue per month
    monthly = (
        opps.filter(stage=Opportunity.Stage.WON)
        .annotate(month=TruncMonth("updated_at"))
        .values("month")
        .annotate(revenue=Sum("expected_revenue"))
        .order_by("month")
    )
    won_by_month = [
        {"month": r["month"].strftime("%Y-%m"), "revenue": float(r["revenue"] or 0)}
        for r in monthly
    ]

    # Key numbers
    won = stage_rows.get("won", {}).get("n", 0)
    lost = stage_rows.get("lost", {}).get("n", 0)
    closed = won + lost
    open_stages = ("new", "qualified", "proposal")
    pipeline_value = sum(
        float(stage_rows.get(s, {}).get("revenue") or 0) for s in open_stages
    )

    return Response({
        "kpis": {
            "total_tasks": tasks.count(),
            "finished_tasks": task_counts.get("finished", 0),
            "open_deals": sum(stage_rows.get(s, {}).get("n", 0) for s in open_stages),
            "pipeline_value": pipeline_value,
            "won_revenue": float(stage_rows.get("won", {}).get("revenue") or 0),
            "win_rate": round(won / closed * 100) if closed else 0,
        },
        "tasks_by_status": tasks_by_status,
        "deals_by_stage": deals_by_stage,
        "won_by_month": won_by_month,
    })