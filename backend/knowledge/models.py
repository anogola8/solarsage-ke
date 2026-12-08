"""Knowledge base models for SolarSage KE.

Maps to CCS 3400 concepts:
- ComponentFrame    -> frame representation, with inheritance via parent FK
- Symptom           -> knowledge acquisition (observable evidence)
- Fault             -> domain knowledge (named failure modes)
- Rule              -> production rules (IF conditions THEN conclusion)
- RuleAudit         -> meta-knowledge / version control
- Relationship      -> semantic network edges
"""
from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator


class ComponentFrame(models.Model):
    """A frame describing a component type. Supports single-parent inheritance."""
    name = models.CharField(max_length=80, unique=True)
    component_type = models.CharField(max_length=80)
    parent = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.SET_NULL,
        related_name="children",
        help_text="Parent frame for inheritance (e.g. LithiumBattery inherits Battery).",
    )
    attributes = models.JSONField(
        default=dict, blank=True,
        help_text="Frame slots: nominal_voltage, capacity_ah, age_years, ...",
    )
    maintenance = models.JSONField(
        default=list, blank=True,
        help_text="List of maintenance tasks derived from this frame.",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} ({self.component_type})"

    def all_attributes(self):
        """Merge inherited attributes: parent first, then own overrides."""
        merged = {}
        if self.parent:
            merged.update(self.parent.all_attributes())
        merged.update(self.attributes or {})
        return merged


class Symptom(models.Model):
    """Observable evidence the user can supply during a diagnostic interview."""
    key = models.SlugField(max_length=80, unique=True)
    label = models.CharField(max_length=200)
    value_type = models.CharField(
        max_length=10,
        choices=[("bool", "Boolean"), ("number", "Number"), ("text", "Text")],
        default="bool",
    )
    question_text = models.TextField(
        help_text="How the user is asked for this symptom.",
    )
    safe_to_observe = models.BooleanField(
        default=True,
        help_text="False if observing this requires a qualified technician.",
    )
    component = models.ForeignKey(
        ComponentFrame, null=True, blank=True,
        on_delete=models.SET_NULL, related_name="symptoms",
    )

    class Meta:
        ordering = ["key"]

    def __str__(self):
        return f"{self.key} ({self.value_type})"


class Fault(models.Model):
    """A named failure mode."""
    key = models.SlugField(max_length=80, unique=True)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    severity = models.CharField(
        max_length=10,
        choices=[
            ("low", "Low"),
            ("moderate", "Moderate"),
            ("high", "High"),
            ("critical", "Critical"),
        ],
        default="moderate",
    )

    class Meta:
        ordering = ["key"]

    def __str__(self):
        return f"{self.key} [{self.severity}]"


class Rule(models.Model):
    """A production rule: IF conditions THEN conclusion_fault."""
    rule_id = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=200)
    conditions = models.JSONField(
        help_text="List of [fact_key, expected_value] pairs. "
                  "Values may be true/false, strings, or numeric operators like '>3'.",
    )
    conclusion_fault = models.ForeignKey(
        Fault, on_delete=models.PROTECT, related_name="rules",
    )
    explanation = models.TextField()
    recommended_action = models.TextField()
    source = models.CharField(max_length=255)
    confidence_weight = models.FloatField(
        validators=[MinValueValidator(0.0), MaxValueValidator(1.0)],
    )
    expert_reviewed = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    version = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["rule_id"]

    def __str__(self):
        return f"{self.rule_id} {self.name}"

    def snapshot(self):
        """Full state captured into audit records on every change."""
        return {
            "rule_id": self.rule_id,
            "name": self.name,
            "conditions": self.conditions,
            "conclusion_fault": self.conclusion_fault_id,
            "explanation": self.explanation,
            "recommended_action": self.recommended_action,
            "source": self.source,
            "confidence_weight": self.confidence_weight,
            "expert_reviewed": self.expert_reviewed,
            "is_active": self.is_active,
            "version": self.version,
        }


class RuleAudit(models.Model):
    """Immutable log of every change to a Rule. This is version control."""
    rule = models.ForeignKey(
        Rule, on_delete=models.CASCADE, related_name="audits",
    )
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL,
    )
    changed_at = models.DateTimeField(auto_now_add=True)
    reason = models.TextField(blank=True)
    previous_state = models.JSONField()
    new_state = models.JSONField()
    previous_version = models.PositiveIntegerField()
    new_version = models.PositiveIntegerField()

    class Meta:
        ordering = ["-changed_at"]

    def __str__(self):
        return f"{self.rule.rule_id} v{self.previous_version} -> v{self.new_version}"


class Relationship(models.Model):
    """Semantic network edge between two knowledge nodes."""
    RELATION_CHOICES = [
        ("is_a", "IS-A"),
        ("may_cause", "MAY-CAUSE"),
        ("regulates", "REGULATES"),
        ("converts", "CONVERTS"),
        ("has_symptom", "HAS-SYMPTOM"),
        ("indicates", "INDICATES"),
        ("requires", "REQUIRES"),
    ]
    from_frame = models.ForeignKey(
        ComponentFrame, on_delete=models.CASCADE, related_name="out_edges",
    )
    to_fault = models.ForeignKey(
        Fault, null=True, blank=True, on_delete=models.CASCADE,
        related_name="in_edges",
    )
    to_component = models.ForeignKey(
        ComponentFrame, null=True, blank=True, on_delete=models.CASCADE,
        related_name="in_component_edges",
    )
    relation = models.CharField(max_length=20, choices=RELATION_CHOICES)
    note = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ["from_frame", "relation"]

    def __str__(self):
        target = self.to_fault.key if self.to_fault_id else (
            self.to_component.name if self.to_component_id else "?"
        )
        return f"{self.from_frame.name} -[{self.relation}]-> {target}"
