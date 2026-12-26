import re
from datetime import timedelta

from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db.models import Count, Exists, OuterRef, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import Application, Job
from .views import mini_user, notify


class JobWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Job
        fields = [
            "title", "company_name", "location", "job_type", "work_mode",
            "salary_min", "salary_max", "salary_currency", "salary_period",
            "description", "apply_method", "closed",
        ]

    def _required(self, v, msg):
        v = v.strip()
        if not v:
            raise serializers.ValidationError(msg)
        return v

    def validate_title(self, v):
        return self._required(v, "Enter a job title.")

    def validate_company_name(self, v):
        return self._required(v, "Enter the company name.")

    def validate_description(self, v):
        return self._required(v, "Enter a description.")

    def validate_apply_method(self, v):
        v = (v or "platform").strip()
        if v == "platform" or re.fullmatch(r"https://\S+", v):
            return v
        try:
            validate_email(v)
            return v
        except DjangoValidationError:
            raise serializers.ValidationError(
                "Use platform, an https link or an email address."
            )

    def validate(self, attrs):
        lo = attrs.get("salary_min", getattr(self.instance, "salary_min", None))
        hi = attrs.get("salary_max", getattr(self.instance, "salary_max", None))
        if (lo is not None and lo < 0) or (hi is not None and hi < 0):
            raise serializers.ValidationError("The salary can't be negative.")
        if lo is not None and hi is not None and lo > hi:
            raise serializers.ValidationError("The minimum salary is higher than the maximum.")
        return attrs


def job_qs(user):
    return Job.objects.select_related("poster__profile").annotate(
        applicant_count=Count("applications", distinct=True),
        applied=Exists(Application.objects.filter(job=OuterRef("pk"), applicant=user)),
    )


def job_data(j, uid):
    mine = j.poster_id == uid
    num = lambda v: float(v) if v is not None else None
    return {
        "id": j.id,
        "title": j.title,
        "company_name": j.company_name,
        "location": j.location,
        "job_type": j.job_type,
        "work_mode": j.work_mode,
        "salary_min": num(j.salary_min),
        "salary_max": num(j.salary_max),
        "salary_currency": j.salary_currency,
        "salary_period": j.salary_period,
        "description": j.description,
        "apply_method": j.apply_method,
        "closed": j.closed,
        "created_at": j.created_at.isoformat(),
        "poster": mini_user(j.poster),
        "mine": mine,
        "applied": j.applied,
        "applicants": j.applicant_count if mine else None,
    }


@api_view(["GET", "POST"])
def jobs(request):
    uid = request.user.id
    if request.method == "POST":
        serializer = JobWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        since = timezone.now() - timedelta(days=1)
        if Job.objects.filter(poster=request.user, created_at__gte=since).count() >= 2:
            return Response({"detail": "You can post two jobs per day. Try again later."},
                            status=status.HTTP_400_BAD_REQUEST)
        job = serializer.save(poster=request.user)
        return Response(job_data(job_qs(request.user).get(pk=job.pk), uid),
                        status=status.HTTP_201_CREATED)

    p = request.query_params
    qs = job_qs(request.user)
    qs = qs.filter(poster=request.user) if p.get("mine") == "1" else qs.filter(
        Q(closed=False) | Q(poster=request.user)
    )
    q = p.get("q", "").strip()[:80]
    if q:
        qs = qs.filter(
            Q(title__icontains=q) | Q(company_name__icontains=q)
            | Q(description__icontains=q) | Q(location__icontains=q)
        )
    if p.get("type") in {c[0] for c in Job.JobType.choices}:
        qs = qs.filter(job_type=p["type"])
    if p.get("mode") in {c[0] for c in Job.WorkMode.choices}:
        qs = qs.filter(work_mode=p["mode"])
    try:
        limit = max(1, min(int(p.get("limit", 30)), 50))
    except ValueError:
        limit = 30
    return Response([job_data(j, uid) for j in qs.order_by("-id")[:limit]])


@api_view(["PATCH", "DELETE"])
def job_detail(request, pk):
    job = get_object_or_404(Job, pk=pk, poster=request.user)
    if request.method == "DELETE":
        job.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    serializer = JobWriteSerializer(job, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(job_data(job_qs(request.user).get(pk=pk), request.user.id))


@api_view(["POST"])
def apply(request, pk):
    job = get_object_or_404(Job, pk=pk)
    if job.poster_id == request.user.id:
        return Response({"detail": "You can't apply to your own job."},
                        status=status.HTTP_400_BAD_REQUEST)
    if job.closed:
        return Response({"detail": "This job is no longer accepting applications."},
                        status=status.HTTP_400_BAD_REQUEST)
    if job.apply_method != "platform":
        return Response({"detail": "Apply with the link or email shown on the job."},
                        status=status.HTTP_400_BAD_REQUEST)
    _, created = Application.objects.get_or_create(job=job, applicant=request.user)
    if created:
        notify(job.poster, request.user, "application", unique=False)
    return Response({"applied": True})


@api_view(["GET"])
def applicants(request, pk):
    job = get_object_or_404(Job, pk=pk, poster=request.user)
    items = job.applications.select_related("applicant__profile").order_by("-id")
    return Response([
        {"user": mini_user(a.applicant), "applied_at": a.created_at.isoformat()}
        for a in items
    ])