from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ObjectDoesNotExist
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.db.models import Count, Exists, IntegerField, OuterRef, Q, Subquery
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, parser_classes, permission_classes, throttle_classes
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from .emails import send_welcome
from accounts.views import user_data
from .models import Bookmark, Comment, Follow, Like, Notification, Post, Profile, Repost

User = get_user_model()
MAX_IMAGE = 3 * 1024 * 1024
IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}


# ---------------------------------------------------------------- helpers

def check_image(value):
    if value.size > MAX_IMAGE:
        raise serializers.ValidationError("The photo must be 3 MB or smaller.")
    if getattr(value, "content_type", None) not in IMAGE_TYPES:
        raise serializers.ValidationError("Use a JPG, PNG or WebP photo.")
    return value


def mini(p):
    return {
        "id": p.user_id,
        "name": p.name,
        "kind": p.kind,
        "headline": p.headline,
        "avatar": p.avatar.url if p.avatar else None,
        "verified": p.verified,
        "open_to_work": p.open_to_work,
    }


def attach_likers(items):
    """Names of the last two people who liked each post (one query)."""
    ids = [p.id for p in items]
    found = {}
    likes = (
        Like.objects.filter(post_id__in=ids)
        .select_related("user__profile")
        .order_by("-id")[:600]
    )
    for like in likes:
        names = found.setdefault(like.post_id, [])
        if len(names) < 2:
            names.append(mini_user(like.user)["name"])
    for p in items:
        p.likers = found.get(p.id, [])


def mini_user(user):
    try:
        return mini(user.profile)
    except ObjectDoesNotExist:
        return {
            "id": user.id, "name": user.first_name or user.username, "kind": "person",
            "headline": "", "avatar": None, "verified": False,
        }


def profile_of(user):
    profile, _ = Profile.objects.get_or_create(
        user=user, defaults={"name": (user.first_name or user.username)[:120]}
    )
    return profile


def profile_data(profile, viewer):
    uid = profile.user_id
    return {
        **mini(profile),
        "about": profile.about,
        "location": profile.location,
        "open_to_work": profile.open_to_work,
        "joined": profile.created_at.isoformat(),
        "followers": Follow.objects.filter(followee_id=uid).count(),
        "following": Follow.objects.filter(follower_id=uid).count(),
        "is_me": uid == viewer.id,
        "is_following": Follow.objects.filter(follower=viewer, followee_id=uid).exists(),
        "follows_me": Follow.objects.filter(follower_id=uid, followee=viewer).exists(),
    }


def notify(user, actor, kind, post=None, unique=True):
    if user.id == actor.id:
        return
    if unique:
        Notification.objects.get_or_create(user=user, actor=actor, kind=kind, post=post)
    else:
        Notification.objects.create(user=user, actor=actor, kind=kind, post=post)


def count_sq(model):
    sq = (
        model.objects.filter(post=OuterRef("pk"))
        .order_by()
        .values("post")
        .annotate(c=Count("pk"))
        .values("c")
    )
    return Coalesce(Subquery(sq, output_field=IntegerField()), 0, output_field=IntegerField())


def post_queryset(user):
    return Post.objects.select_related("author__profile").annotate(
        like_count=count_sq(Like),
        comment_count=count_sq(Comment),
        repost_count=count_sq(Repost),
        liked=Exists(Like.objects.filter(post=OuterRef("pk"), user=user)),
        reposted=Exists(Repost.objects.filter(post=OuterRef("pk"), user=user)),
        saved=Exists(Bookmark.objects.filter(post=OuterRef("pk"), user=user)),
    )


def post_data(p, uid, following=frozenset()):
    return {
        "id": p.id,
        "body": p.body,
        "image": p.image.url if p.image else None,
        "created_at": p.created_at.isoformat(),
        "author": mini_user(p.author),
        "author_followed": p.author_id in following,
        "like_count": p.like_count,
        "comment_count": p.comment_count,
        "repost_count": p.repost_count,
        "likers": getattr(p, "likers", []),
        "liked": p.liked,
        "reposted": p.reposted,
        "saved": p.saved,
        "mine": p.author_id == uid,
    }

def comment_data(c, uid):
    return {
        "id": c.id,
        "body": c.body,
        "parent": c.parent_id,
        "created_at": c.created_at.isoformat(),
        "edited": c.edited_at is not None,
        "author": mini_user(c.user),
        "mine": c.user_id == uid,
    }


# ---------------------------------------------------------------- sign up

class RegisterThrottle(AnonRateThrottle):
    scope = "register"
    rate = "10/hour"


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([RegisterThrottle])
def register(request):
    data = request.data if isinstance(request.data, dict) else {}
    kind = data.get("kind") if data.get("kind") in ("person", "company") else "person"
    name = str(data.get("name", "")).strip()[:120]
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    def bad(msg):
        return Response({"detail": msg}, status=status.HTTP_400_BAD_REQUEST)

    if not name:
        return bad("Enter your name.")
    try:
        validate_email(email)
    except DjangoValidationError:
        return bad("Enter a valid email address.")
    if len(email) > 150:
        return bad("That email address is too long.")
    if User.objects.filter(Q(username__iexact=email) | Q(email__iexact=email)).exists():
        return bad("An account with this email already exists.")
    if len(password) < 8:
        return bad("Use a password with at least 8 characters.")
    try:
        validate_password(password)
    except DjangoValidationError as e:
        return bad(" ".join(e.messages))

    with transaction.atomic():
        user = User.objects.create_user(
            username=email, email=email, password=password, first_name=name[:150]
        )
        Profile.objects.create(user=user, kind=kind, name=name)
        token = Token.objects.create(user=user)
    send_welcome(email, name, kind)
    return Response({"token": token.key, "user": user_data(user)}, status=status.HTTP_201_CREATED)

# ---------------------------------------------------------------- profiles

class ProfileEditSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = ["name", "headline", "about", "location", "open_to_work", "avatar"]
        extra_kwargs = {"avatar": {"required": False, "allow_null": True}}

    def validate_name(self, v):
        v = v.strip()
        if not v:
            raise serializers.ValidationError("Name is required.")
        return v

    def validate_avatar(self, v):
        return check_image(v) if v else v


@api_view(["GET", "PATCH"])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def my_profile(request):
    profile = profile_of(request.user)
    if request.method == "PATCH":
        serializer = ProfileEditSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        old = profile.avatar.name if profile.avatar else ""
        new_file = serializer.validated_data.get("avatar")
        remove = str(request.data.get("remove_avatar", "")) in ("1", "true")
        profile = serializer.save()
        if remove and not new_file and profile.avatar:
            profile.avatar.delete(save=False)
            profile.save(update_fields=["avatar"])
        elif new_file and old:
            profile.avatar.storage.delete(old)
        request.user.first_name = profile.name[:150]
        request.user.save(update_fields=["first_name"])
    return Response(profile_data(profile, request.user))


@api_view(["GET"])
def profiles(request):
    q = request.query_params.get("q", "").strip()[:60]
    kind = request.query_params.get("kind")
    qs = Profile.objects.exclude(user=request.user)
    if kind in ("person", "company"):
        qs = qs.filter(kind=kind)
    if q:
        qs = qs.filter(
            Q(name__icontains=q) | Q(headline__icontains=q)
            | Q(location__icontains=q) | Q(about__icontains=q)
        )
    items = list(qs.order_by("-verified", "name")[:40])
    ids = [p.user_id for p in items]
    following = set(
        Follow.objects.filter(follower=request.user, followee_id__in=ids)
        .values_list("followee_id", flat=True)
    )
    follows_me = set(
        Follow.objects.filter(followee=request.user, follower_id__in=ids)
        .values_list("follower_id", flat=True)
    )
    return Response([
        {**mini(p), "is_following": p.user_id in following, "follows_me": p.user_id in follows_me}
        for p in items
    ])


@api_view(["GET"])
def profile_detail(request, uid):
    if uid == request.user.id:
        profile = profile_of(request.user)
    else:
        profile = get_object_or_404(Profile, user_id=uid)
    return Response(profile_data(profile, request.user))


@api_view(["POST", "DELETE"])
def follow(request, uid):
    if uid == request.user.id:
        return Response({"detail": "You can't follow yourself."}, status=status.HTTP_400_BAD_REQUEST)
    target = get_object_or_404(User, pk=uid)
    if request.method == "POST":
        _, created = Follow.objects.get_or_create(follower=request.user, followee=target)
        if created:
            notify(target, request.user, "follow")
    else:
        Follow.objects.filter(follower=request.user, followee=target).delete()
    return Response({"followers": Follow.objects.filter(followee=target).count()})


# ---------------------------------------------------------------- posts

class PostWriteSerializer(serializers.Serializer):
    body = serializers.CharField(max_length=5000, allow_blank=True, required=False)
    image = serializers.ImageField(required=False, allow_null=True)

    def validate_image(self, v):
        return check_image(v) if v else v

    def validate(self, attrs):
        if not (attrs.get("body", "").strip() or attrs.get("image")):
            raise serializers.ValidationError("Write something or add a photo.")
        return attrs


@api_view(["GET", "POST"])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def posts(request):
    if request.method == "POST":
        serializer = PostWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        v = serializer.validated_data
        post = Post(author=request.user, body=v.get("body", ""))
        if v.get("image"):
            post.image = v["image"]
        post.save()
        fresh = post_queryset(request.user).get(pk=post.pk)
        return Response(post_data(fresh, request.user.id), status=status.HTTP_201_CREATED)

    qs = post_queryset(request.user)
    p = request.query_params
    if p.get("author", "").isdigit():
        qs = qs.filter(author_id=int(p["author"]))
    if p.get("saved") == "1":
        qs = qs.filter(saved=True)
    if p.get("before", "").isdigit():
        qs = qs.filter(id__lt=int(p["before"]))
    limit = 20
    items = list(qs.order_by("-id")[: limit + 1])
    page_items = items[:limit]
    attach_likers(page_items)
    following = set(
        Follow.objects.filter(follower=request.user).values_list("followee_id", flat=True)
    )
    return Response({
        "results": [post_data(x, request.user.id, following) for x in page_items],
        "has_more": len(items) > limit,
    })


@api_view(["PATCH", "DELETE"])
def post_detail(request, pk):
    post = get_object_or_404(Post, pk=pk, author=request.user)
    if request.method == "DELETE":
        post.image.delete(save=False)
        post.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    body = str((request.data or {}).get("body", "")).strip()
    if len(body) > 5000 or (not body and not post.image):
        return Response({"detail": "Write something."}, status=status.HTTP_400_BAD_REQUEST)
    post.body = body
    post.save(update_fields=["body", "updated_at"])
    return Response(post_data(post_queryset(request.user).get(pk=post.pk), request.user.id))


def make_toggle(model, kind=None):
    @api_view(["POST", "DELETE"])
    def view(request, pk):
        post = get_object_or_404(Post, pk=pk)
        if request.method == "POST":
            _, created = model.objects.get_or_create(post=post, user=request.user)
            if created and kind:
                notify(post.author, request.user, kind, post)
        else:
            model.objects.filter(post=post, user=request.user).delete()
        return Response({"count": model.objects.filter(post=post).count()})

    return view


like = make_toggle(Like, "like")
repost = make_toggle(Repost, "repost")
bookmark = make_toggle(Bookmark)


# ---------------------------------------------------------------- comments

@api_view(["GET", "POST"])
def post_comments(request, pk):
    post = get_object_or_404(Post, pk=pk)
    if request.method == "GET":
        qs = post.comments.select_related("user__profile").order_by("created_at")[:300]
        return Response([comment_data(c, request.user.id) for c in qs])

    data = request.data if isinstance(request.data, dict) else {}
    body = str(data.get("body", "")).strip()
    if not body or len(body) > 3000:
        return Response({"detail": "Write a comment (up to 3000 characters)."},
                        status=status.HTTP_400_BAD_REQUEST)
    parent = None
    if str(data.get("parent", "")).isdigit():
        parent = Comment.objects.filter(pk=int(data["parent"]), post=post).first()
        if parent and parent.parent_id:
            parent = parent.parent   # replies stay one level deep
    comment = Comment.objects.create(post=post, user=request.user, body=body, parent=parent)
    notify(post.author, request.user, "comment", post, unique=False)
    return Response(comment_data(comment, request.user.id), status=status.HTTP_201_CREATED)


@api_view(["PATCH", "DELETE"])
def comment_detail(request, pk):
    comment = get_object_or_404(Comment, pk=pk, user=request.user)
    if request.method == "DELETE":
        comment.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    body = str((request.data or {}).get("body", "")).strip()
    if not body or len(body) > 3000:
        return Response({"detail": "Write a comment."}, status=status.HTTP_400_BAD_REQUEST)
    comment.body = body
    comment.edited_at = timezone.now()
    comment.save(update_fields=["body", "edited_at"])
    return Response(comment_data(comment, request.user.id))


# ---------------------------------------------------------------- alerts

@api_view(["GET"])
def notifications(request):
    unread = request.user.notifications.filter(read=False).count()
    if request.query_params.get("count") == "1":
        return Response({"unread": unread})
    items = request.user.notifications.select_related("actor__profile")[:50]
    return Response({
        "unread": unread,
        "items": [
            {
                "id": n.id, "kind": n.kind, "post": n.post_id, "read": n.read,
                "created_at": n.created_at.isoformat(),
                "actor": mini_user(n.actor) if n.actor else None,
            }
            for n in items
        ],
    })


@api_view(["POST"])
def notifications_read(request):
    request.user.notifications.filter(read=False).update(read=True)
    return Response({"unread": 0})