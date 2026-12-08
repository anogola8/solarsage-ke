"""User profile with role, attached one-to-one to Django User.

Roles:
- customer: registers installations, runs diagnoses
- technician: views customer cases, records verified resolutions
- expert: manages rules, audits, knowledge base (also Django staff)
"""
from django.db import models
from django.conf import settings


class Profile(models.Model):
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
    organisation = models.CharField(max_length=200, blank=True)
    phone = models.CharField(max_length=40, blank=True)

    def __str__(self):
        return f"{self.user.username} ({self.role})"

    @property
    def is_expert(self):
        return self.role == "expert" or self.user.is_staff

    @property
    def is_technician(self):
        return self.role == "technician" or self.is_expert
