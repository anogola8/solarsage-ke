"""User profile extended for production SaaS features."""
from django.db import models
from django.conf import settings


class Profile(models.Model):
    TIER_CHOICES = [
        ("free", "Free"),
        ("pro", "Pro"),
        ("enterprise", "Enterprise"),
    ]
    ROLE_CHOICES = [
        ("customer", "Customer"),
        ("technician", "Technician"),
        ("expert", "Knowledge Expert"),
    ]
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name="profile",
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="customer")
    tier = models.CharField(max_length=20, choices=TIER_CHOICES, default="free")
    organisation = models.CharField(max_length=200, blank=True)
    phone = models.CharField(max_length=40, blank=True)
    onboarding_completed = models.BooleanField(default=False)
    failed_login_attempts = models.PositiveIntegerField(default=0)
    locked_until = models.DateTimeField(null=True, blank=True)
    deleted_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.user.username} ({self.role} / {self.tier})"

    @property
    def is_expert(self):
        return self.role == "expert" or self.user.is_staff

    @property
    def is_technician(self):
        return self.role == "technician" or self.is_expert

    @property
    def monthly_diagnosis_limit(self):
        if self.role in ["expert", "technician"] or self.user.is_staff:
            return 1000000
        return {"free": 3, "pro": 1000, "enterprise": 1000000}.get(self.tier, 3)

    def is_locked(self):
        from django.utils import timezone
        if self.locked_until and self.locked_until > timezone.now():
            return True
        return False


class ActivityLog(models.Model):
    """Per-user activity log for compliance."""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name="activities",
    )
    action = models.CharField(max_length=80)
    detail = models.TextField(blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username}: {self.action} @ {self.created_at:%Y-%m-%d %H:%M}"


class Notification(models.Model):
    """In-app notifications for a user."""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name="notifications",
    )
    title = models.CharField(max_length=200)
    body = models.TextField(blank=True)
    url = models.CharField(max_length=255, blank=True)
    read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username}: {self.title}"

