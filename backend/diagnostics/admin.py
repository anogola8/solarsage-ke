from django.contrib import admin
from .models import (
    Installation, InstallationComponent, DiagnosticSession, DiagnosticFinding,
)


class InstallationComponentInline(admin.TabularInline):
    model = InstallationComponent
    extra = 0


@admin.register(Installation)
class InstallationAdmin(admin.ModelAdmin):
    list_display = ("name", "installation_type", "location", "owner", "created_at")
    list_filter = ("installation_type",)
    search_fields = ("name", "location")
    inlines = [InstallationComponentInline]


class DiagnosticFindingInline(admin.TabularInline):
    model = DiagnosticFinding
    extra = 0
    readonly_fields = (
        "fault", "rule", "rule_version", "confidence", "severity", "rank",
    )
    can_delete = False


@admin.register(DiagnosticSession)
class DiagnosticSessionAdmin(admin.ModelAdmin):
    list_display = (
        "id", "installation", "created_at",
        "escalated_to_technician", "duration_ms",
    )
    list_filter = ("escalated_to_technician",)
    search_fields = ("installation__name",)
    readonly_fields = (
        "installation", "user", "symptoms", "trace", "fired_rule_ids",
        "ranked_diagnoses", "created_at", "duration_ms",
    )
    inlines = [DiagnosticFindingInline]


@admin.register(DiagnosticFinding)
class DiagnosticFindingAdmin(admin.ModelAdmin):
    list_display = (
        "session", "rank", "fault", "confidence", "severity", "rule_version",
    )
    list_filter = ("severity",)
    search_fields = ("fault__key", "rule__rule_id")
