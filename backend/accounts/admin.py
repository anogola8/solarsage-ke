from django.contrib import admin
from .models import Profile, ActivityLog, Notification


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "role", "tier", "organisation", "onboarding_completed", "deleted_at")
    list_filter = ("role", "tier", "onboarding_completed")
    search_fields = ("user__username", "organisation")


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ("user", "action", "detail", "created_at")
    list_filter = ("action",)
    search_fields = ("user__username", "action", "detail")
    readonly_fields = ("user", "action", "detail", "ip_address", "created_at")

    def has_add_permission(self, request):
        return False


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("user", "title", "read", "created_at")
    list_filter = ("read",)
    search_fields = ("user__username", "title")
