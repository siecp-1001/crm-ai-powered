import os

from django.contrib.auth import get_user_model
from django.db.models import Count, Max, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes, throttle_classes
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle

from .models import Block, Follow, Message
from .views import mini_user

User = get_user_model()
MAX_FILE = 10 * 1024 * 1024
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp"}
FILE_EXT = {".pdf", ".docx", ".xlsx"}


class MessageThrottle(UserRateThrottle):
    scope = "chat"
    rate = "60/min"


def bad(msg, code=status.HTTP_400_BAD_REQUEST):
    return Response({"detail": msg}, status=code)


def is_blocked(a, b):
    return Block.objects.filter(Q(blocker=a, blocked=b) | Q(blocker=b, blocked=a)).exists()


def message_data(m, uid):
    return {
        "id": m.id,
        "body": m.body,
        "mine": m.sender_id == uid,
        "created_at": m.created_at.isoformat(),
        "read": m.read_at is not None,
        "attachment": m.attachment.url if m.attachment else None,
        "attachment_name": m.attachment_name,
        "attachment_kind": m.attachment_kind,
    }


@api_view(["GET"])
def conversations(request):
    me = request.user
    unread = dict(
        Message.objects.filter(recipient=me, read_at__isnull=True)
        .values("sender").annotate(n=Count("id")).values_list("sender", "n")
    )
    latest = {}
    recent = (
        Message.objects.filter(Q(sender=me) | Q(recipient=me))
        .select_related("sender__profile", "recipient__profile")
        .order_by("-id")[:2000]
    )
    for m in recent:
        other = m.recipient if m.sender_id == me.id else m.sender
        if other.id not in latest:
            latest[other.id] = (other, m)
    return Response([
        {
            "user": mini_user(other),
            "unread": unread.get(other.id, 0),
            "last": {
                "body": m.body[:120],
                "attachment_kind": m.attachment_kind,
                "mine": m.sender_id == me.id,
                "created_at": m.created_at.isoformat(),
            },
        }
        for other, m in latest.values()
    ])


@api_view(["GET"])
def unread(request):
    return Response({
        "unread": Message.objects.filter(recipient=request.user, read_at__isnull=True).count()
    })


@api_view(["GET"])
def thread(request, uid):
    me = request.user
    other = get_object_or_404(User, pk=uid)
    if other.id == me.id:
        return bad("You can't message yourself.")
    qs = Message.objects.filter(Q(sender=me, recipient=other) | Q(sender=other, recipient=me))
    after = request.query_params.get("after", "")
    if after.isdigit():
        items = list(qs.filter(id__gt=int(after)).order_by("id")[:100])
    else:
        items = list(qs.order_by("-id")[:60])[::-1]
    peer_read = (
        Message.objects.filter(sender=me, recipient=other, read_at__isnull=False)
        .aggregate(m=Max("id"))["m"] or 0
    )
    return Response({
        "user": mini_user(other),
        "blocked": is_blocked(me, other),
        "blocked_by_me": Block.objects.filter(blocker=me, blocked=other).exists(),
        "peer_read_upto": peer_read,
        "messages": [message_data(m, me.id) for m in items],
    })


@api_view(["POST"])
def mark_read(request, uid):
    n = Message.objects.filter(
        sender_id=uid, recipient=request.user, read_at__isnull=True
    ).update(read_at=timezone.now())
    return Response({"marked": n})


@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser, JSONParser])
@throttle_classes([MessageThrottle])
def send_message(request, uid):
    me = request.user
    other = get_object_or_404(User, pk=uid)
    if other.id == me.id:
        return bad("You can't message yourself.")
    if is_blocked(me, other):
        return bad("You can't message this person.", status.HTTP_403_FORBIDDEN)

    data = request.data if hasattr(request.data, "get") else {}
    body = str(data.get("body", "")).strip()
    upload = request.FILES.get("file")
    if len(body) > 5000:
        return bad("The message is too long (5000 characters at most).")
    if not body and not upload:
        return bad("Write a message or attach a file.")

    kind = name = ""
    if upload:
        if upload.size > MAX_FILE:
            return bad("The file must be 10 MB or smaller.")
        ext = os.path.splitext(upload.name)[1].lower()
        if ext in IMAGE_EXT:
            kind = "image"
            try:
                from PIL import Image
                Image.open(upload).verify()
                upload.seek(0)
            except Exception:
                return bad("That photo can't be read.")
        elif ext in FILE_EXT:
            kind = "file"
        else:
            return bad("Allowed files: photos (JPG, PNG, WebP), PDF, Word and Excel.")
        name = os.path.basename(upload.name)[:200]

    msg = Message(sender=me, recipient=other, body=body, attachment_name=name, attachment_kind=kind)
    if upload:
        msg.attachment = upload
    msg.save()
    return Response(message_data(msg, me.id), status=status.HTTP_201_CREATED)


@api_view(["DELETE"])
def delete_message(request, pk):
    msg = get_object_or_404(Message, pk=pk, sender=request.user)
    if msg.attachment:
        msg.attachment.delete(save=False)
    msg.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["POST", "DELETE"])
def block(request, uid):
    if uid == request.user.id:
        return bad("You can't block yourself.")
    target = get_object_or_404(User, pk=uid)
    if request.method == "POST":
        Block.objects.get_or_create(blocker=request.user, blocked=target)
        Follow.objects.filter(
            Q(follower=request.user, followee=target) | Q(follower=target, followee=request.user)
        ).delete()
    else:
        Block.objects.filter(blocker=request.user, blocked=target).delete()
    return Response({"blocked": request.method == "POST"})


@api_view(["GET"])
def blocks(request):
    items = Block.objects.filter(blocker=request.user).select_related("blocked__profile")
    return Response([mini_user(b.blocked) for b in items])