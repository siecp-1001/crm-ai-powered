from django.core.management.base import BaseCommand

from ads.clients import sync


class Command(BaseCommand):
    help = "Read the last N days of ad data from Meta (read-only)."

    def add_arguments(self, parser):
        parser.add_argument("--days", type=int, default=7)

    def handle(self, *args, **options):
        result = sync(options["days"])
        self.stdout.write(f"Saved {result['saved']} rows.")
        for message in result["errors"]:
            self.stderr.write(message)