from django.contrib.auth.models import User
from django.core.management.base import BaseCommand

DEMO_USERS = [
    ("alice", "Alice"),
    ("bob", "Bob"),
    ("carol", "Carol"),
]


class Command(BaseCommand):
    help = "Create demo users (password: pass12345)"

    def handle(self, *args, **options):
        for username, first_name in DEMO_USERS:
            user, created = User.objects.get_or_create(
                username=username, defaults={"first_name": first_name}
            )
            if created:
                user.set_password("pass12345")
                user.save()
                self.stdout.write(self.style.SUCCESS(f"Created {username}"))
            else:
                self.stdout.write(f"{username} already exists")
