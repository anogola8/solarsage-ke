from rest_framework import serializers
from .models import (
    ComponentFrame, Symptom, Fault, Rule, RuleAudit, Relationship,
)


class ComponentFrameSerializer(serializers.ModelSerializer):
    class Meta:
        model = ComponentFrame
        fields = (
            "id", "name", "component_type", "parent", "attributes",
            "maintenance", "created_at", "updated_at",
        )
        read_only_fields = ("created_at", "updated_at")


class SymptomSerializer(serializers.ModelSerializer):
    class Meta:
        model = Symptom
        fields = (
            "id", "key", "label", "value_type", "question_text",
            "safe_to_observe", "component",
        )


class FaultSerializer(serializers.ModelSerializer):
    class Meta:
        model = Fault
        fields = ("id", "key", "name", "description", "severity")


class RuleSerializer(serializers.ModelSerializer):
    conclusion_fault_key = serializers.CharField(
        source="conclusion_fault.key", read_only=True
    )
    conclusion_severity = serializers.CharField(
        source="conclusion_fault.severity", read_only=True
    )

    class Meta:
        model = Rule
        fields = (
            "id", "rule_id", "name", "conditions",
            "conclusion_fault", "conclusion_fault_key", "conclusion_severity",
            "explanation", "recommended_action", "source",
            "confidence_weight", "expert_reviewed", "is_active", "version",
            "created_at", "updated_at",
        )
        read_only_fields = (
            "version", "created_at", "updated_at",
            "conclusion_fault_key", "conclusion_severity",
        )


class RuleAuditSerializer(serializers.ModelSerializer):
    rule_rule_id = serializers.CharField(source="rule.rule_id", read_only=True)
    changed_by_username = serializers.CharField(
        source="changed_by.username", read_only=True, default=None,
    )

    class Meta:
        model = RuleAudit
        fields = (
            "id", "rule", "rule_rule_id", "changed_by", "changed_by_username",
            "changed_at", "reason", "previous_state", "new_state",
            "previous_version", "new_version",
        )
        read_only_fields = fields


class RelationshipSerializer(serializers.ModelSerializer):
    from_frame_name = serializers.CharField(source="from_frame.name", read_only=True)
    to_fault_key = serializers.CharField(
        source="to_fault.key", read_only=True, default=None
    )
    to_component_name = serializers.CharField(
        source="to_component.name", read_only=True, default=None
    )

    class Meta:
        model = Relationship
        fields = (
            "id", "from_frame", "from_frame_name", "relation",
            "to_fault", "to_fault_key", "to_component", "to_component_name",
            "note",
        )
