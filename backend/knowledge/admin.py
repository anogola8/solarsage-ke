from django.contrib import admin
from .models import (
    ComponentFrame, Symptom, Fault, Rule, RuleAudit, Relationship,
)


@admin.register(ComponentFrame)
class ComponentFrameAdmin(admin.ModelAdmin):
    list_display = ("name", "component_type", "parent")
    list_filter = ("component_type",)
    search_fields = ("name",)


@admin.register(Symptom)
class SymptomAdmin(admin.ModelAdmin):
    list_display = ("key", "label", "value_type", "safe_to_observe", "component")
    list_filter = ("value_type", "safe_to_observe")
    search_fields = ("key", "label")


@admin.register(Fault)
class FaultAdmin(admin.ModelAdmin):
    list_display = ("key", "name", "severity")
    list_filter = ("severity",)
    search_fields = ("key", "name")


@admin.register(Rule)
class RuleAdmin(admin.ModelAdmin):
    list_display = (
        "rule_id", "name", "conclusion_fault",
        "confidence_weight", "expert_reviewed", "is_active", "version",
    )
    list_filter = ("severity_filter",) if False else (
        "expert_reviewed", "is_active", "conclusion_fault",
    )
    search_fields = ("rule_id", "name")
    readonly_fields = ("version", "created_at", "updated_at")


@admin.register(RuleAudit)
class RuleAuditAdmin(admin.ModelAdmin):
    list_display = ("rule", "previous_version", "new_version", "changed_by", "changed_at")
    list_filter = ("changed_by",)
    search_fields = ("rule__rule_id", "reason")
    readonly_fields = (
        "rule", "changed_by", "changed_at", "reason",
        "previous_state", "new_state", "previous_version", "new_version",
    )

    def has_add_permission(self, request):
        return False  # audit is append-only via the save hook, never manual


@admin.register(Relationship)
class RelationshipAdmin(admin.ModelAdmin):
    list_display = ("from_frame", "relation", "to_fault", "to_component")
    list_filter = ("relation",)
    search_fields = ("from_frame__name", "note")
