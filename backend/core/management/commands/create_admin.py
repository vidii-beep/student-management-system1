from django.contrib.auth.hashers import make_password
from django.core.management.base import BaseCommand, CommandError

from core.models import User


class Command(BaseCommand):
    help = "Create or update an Admin user account in the users table."

    def add_arguments(self, parser):
        parser.add_argument("--username", required=True, help="Admin username")
        parser.add_argument("--email", required=True, help="Admin email")
        parser.add_argument("--password", required=True, help="Admin password (min 8 chars)")

    def handle(self, *args, **options):
        username = options["username"].strip()
        email = options["email"].strip()
        password = options["password"]

        if len(password) < 8:
            raise CommandError("Password must be at least 8 characters long.")

        user, created = User.objects.update_or_create(
            username=username,
            defaults={
                "email": email,
                "password_hash": make_password(password),
                "role": "Admin",
                "student": None,
                "faculty": None,
            },
        )
        action = "Created" if created else "Updated"
        self.stdout.write(self.style.SUCCESS(f"{action} Admin account '{user.username}' (user_id={user.user_id})."))
