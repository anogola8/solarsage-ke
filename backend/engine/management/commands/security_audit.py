from django.core.management.base import BaseCommand
from django.conf import settings
from django.contrib.auth.models import User


class Command(BaseCommand):
    help = "Run a security audit of the SolarSage KE configuration."

    def handle(self, *args, **options):
        self.stdout.write(self.style.MIGRATE_HEADING("\n=== SOLARSAGE SECURITY AUDIT ==="))
        issues = 0

        if settings.DEBUG:
            self.stdout.write(self.style.ERROR("[FAIL] DEBUG is True."))
            issues += 1
        else:
            self.stdout.write(self.style.SUCCESS("[PASS] DEBUG is False."))

        if "insecure" in settings.SECRET_KEY or "fallback" in settings.SECRET_KEY:
            self.stdout.write(self.style.ERROR("[FAIL] SECRET_KEY is insecure."))
            issues += 1
        else:
            self.stdout.write(self.style.SUCCESS("[PASS] SECRET_KEY is custom."))

        hashers = settings.PASSWORD_HASHERS
        if "Argon2PasswordHasher" in hashers[0]:
            self.stdout.write(self.style.SUCCESS(f"[PASS] Password hasher: {hashers[0]}"))
        else:
            self.stdout.write(self.style.WARNING(f"[WARN] Password hasher: {hashers[0]}"))

        if not settings.ALLOWED_HOSTS or "*" in settings.ALLOWED_HOSTS:
            self.stdout.write(self.style.ERROR("[FAIL] ALLOWED_HOSTS is permissive."))
            issues += 1
        else:
            self.stdout.write(self.style.SUCCESS("[PASS] ALLOWED_HOSTS is restricted."))

        from rest_framework_simplejwt.settings import api_settings as jwt
        if jwt.ACCESS_TOKEN_LIFETIME.total_seconds() > 3600:
            self.stdout.write(self.style.WARNING("[WARN] Access token lifetime > 1h."))
        else:
            self.stdout.write(self.style.SUCCESS(f"[PASS] Access token lifetime: {jwt.ACCESS_TOKEN_LIFETIME}"))

        if User.objects.filter(is_superuser=True, is_active=True).count() > 0:
            self.stdout.write(self.style.SUCCESS("[PASS] Active superuser found."))
        else:
            self.stdout.write(self.style.WARNING("[WARN] No active superuser."))

        self.stdout.write(self.style.MIGRATE_HEADING("\n=== SUMMARY ==="))
        if issues:
            self.stdout.write(self.style.ERROR(f"CRITICAL: {issues} issue(s)."))
        else:
            self.stdout.write(self.style.SUCCESS("Core settings are secure."))
