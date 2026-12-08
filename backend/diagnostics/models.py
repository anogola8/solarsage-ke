"""Diagnostic persistence models.

Every run of the inference engine produces a DiagnosticSession that stores:
- The symptoms supplied
- The full reasoning trace
- The ranked diagnoses with confidence and rule version
- Whether the user escalated to a technician

DiagnosticFinding is a normalised row per conclusion so we can query
"show me all cases where SOL-011 fired in the last 30 days".
"""
from django.db import models
from django.conf import settings

from knowledge.models import ComponentFrame, Fault, Rule


class Installation(models.Model):
    """A specific solar installation belonging to a user."""
    name = models.CharField(max_length=200)
    installation_type = models.CharField(
        max_length=20,
        choices=[
            ("household", "Household"),
            ("business", "Small business"),
            ("school", "School"),
            ("community", "Community facility"),
            ("institution", "Institution"),
            ("other", "Other"),
        ],
        default="household",
    )
    location = models.CharField(max_length=255, blank=True)
    panel_rated_watts = models.FloatField(null=True, blank=True)
    battery_capacity_ah = models.FloatField(null=True, blank=True)
    battery_chemistry = models.CharField(max_length=40, blank=True)
    install_date = models.DateField(null=True, blank=True)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name="installations",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.get_installation_type_display()})"


class InstallationComponent(models.Model):
    """An instance of a component type inside an installation."""
    installation = models.ForeignKey(
        Installation, on_delete=models.CASCADE, related_name="components",
    )
    frame = models.ForeignKey(
        ComponentFrame, on_delete=models.PROTECT, related_name="instances",
    )
    label = models.CharField(max_length=200, blank=True)
    attributes = models.JSONField(
        default=dict, blank=True,
        help_text="Instance-specific values overriding the frame defaults.",
    )

    class Meta:
        ordering = ["installation", "frame"]

    def __str__(self):
        return f"{self.installation.name} - {self.label or self.frame.name}"


class DiagnosticSession(models.Model):
    """One complete diagnostic run."""
    installation = models.ForeignKey(
        Installation, on_delete=models.CASCADE,
        related_name="sessions", null=True, blank=True,
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name="diagnostic_sessions",
    )

    # What the user supplied
    symptoms = models.JSONField(
        help_text="The facts dict supplied by the user.",
    )

    # What the engine produced
    trace = models.JSONField(
        help_text="Forward chaining trace, ordered.",
    )
    fired_rule_ids = models.JSONField(
        default=list,
        help_text="Rule IDs that fired, in firing order.",
    )
    ranked_diagnoses = models.JSONField(
        help_text="Ranked diagnoses with confidence and rule version.",
    )

    # State flags
    escalated_to_technician = models.BooleanField(default=False)
    verified_resolution = models.TextField(
        blank=True,
        help_text="Filled by a technician once the real fault is confirmed.",
    )
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name="verified_sessions",
    )
    verified_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    duration_ms = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Session #{self.pk} ({self.created_at:%Y-%m-%d %H:%M})"


class DiagnosticFinding(models.Model):
    """One conclusion from a session. Normalised for querying."""
    session = models.ForeignKey(
        DiagnosticSession, on_delete=models.CASCADE, related_name="findings",
    )
    fault = models.ForeignKey(
        Fault, on_delete=models.PROTECT, related_name="findings",
    )
    rule = models.ForeignKey(
        Rule, on_delete=models.PROTECT, related_name="findings",
        null=True, blank=True,
    )
    rule_version = models.PositiveIntegerField(default=1)
    confidence = models.FloatField()
    severity = models.CharField(max_length=10)
    rank = models.PositiveIntegerField(
        help_text="1 = top-ranked diagnosis for this session.",
    )

    class Meta:
        ordering = ["session", "rank"]

    def __str__(self):
        return f"#{self.session_id} rank {self.rank}: {self.fault.key} ({self.confidence:.2f})"
