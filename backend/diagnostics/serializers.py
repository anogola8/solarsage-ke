from rest_framework import serializers
from .models import (
    Installation, InstallationComponent, DiagnosticSession, DiagnosticFinding,
)


class InstallationComponentSerializer(serializers.ModelSerializer):
    frame_name = serializers.CharField(source="frame.name", read_only=True)

    class Meta:
        model = InstallationComponent
        fields = ("id", "installation", "frame", "frame_name", "label", "attributes")


class InstallationSerializer(serializers.ModelSerializer):
    owner_username = serializers.CharField(
        source="owner.username", read_only=True, default=None
    )

    class Meta:
        model = Installation
        fields = (
            "id", "name", "installation_type", "location",
            "panel_rated_watts", "battery_capacity_ah", "battery_chemistry",
            "install_date", "owner", "owner_username", "created_at", "updated_at",
        )
        read_only_fields = ("owner", "created_at", "updated_at")


class DiagnosticFindingSerializer(serializers.ModelSerializer):
    fault_key = serializers.CharField(source="fault.key", read_only=True)
    fault_name = serializers.CharField(source="fault.name", read_only=True)
    rule_rule_id = serializers.CharField(
        source="rule.rule_id", read_only=True, default=None
    )

    class Meta:
        model = DiagnosticFinding
        fields = (
            "id", "session", "fault", "fault_key", "fault_name",
            "rule", "rule_rule_id", "rule_version",
            "confidence", "severity", "rank",
        )
        read_only_fields = fields


class DiagnosticSessionSerializer(serializers.ModelSerializer):
    findings = DiagnosticFindingSerializer(many=True, read_only=True)

    class Meta:
        model = DiagnosticSession
        fields = (
            "id", "installation", "user", "symptoms", "trace",
            "fired_rule_ids", "ranked_diagnoses",
            "escalated_to_technician", "verified_resolution",
            "verified_by", "verified_at",
            "created_at", "duration_ms", "findings",
        )
        read_only_fields = fields


class RunDiagnosticSerializer(serializers.Serializer):
    """Input serializer for POST /api/diagnose/."""
    symptoms = serializers.DictField(
        child=serializers.JSONField(),
        allow_empty=True,
    )
    installation = serializers.IntegerField(required=False, allow_null=True)
