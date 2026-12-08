from django.contrib.auth.models import User
from django.utils import timezone
from django.db import transaction
from rest_framework import serializers
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import api_view, permission_classes

from diagnostics.models import DiagnosticSession
from .models import Profile, ActivityLog, Notification


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = ("role", "tier", "organisation", "phone", "onboarding_completed")
        read_only_fields = ("role", "tier")


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    profile = ProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = ("id", "username", "email", "password", "profile")
        read_only_fields = ("id",)

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            password=validated_data["password"],
        )
        return user


class MeSerializer(serializers.ModelSerializer):
    role = serializers.CharField(source="profile.role", read_only=True)
    tier = serializers.CharField(source="profile.tier", read_only=True)
    onboarding_completed = serializers.BooleanField(source="profile.onboarding_completed", read_only=True)
    diagnosis_limit = serializers.IntegerField(source="profile.monthly_diagnosis_limit", read_only=True)
    diagnosis_used = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "username", "email", "is_staff", "role", "tier",
                  "onboarding_completed", "diagnosis_limit", "diagnosis_used")

    def get_diagnosis_used(self, obj):
        start = timezone.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        return DiagnosticSession.objects.filter(user=obj, created_at__gte=start).count()


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        s = RegisterSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = s.save()
        ActivityLog.objects.create(user=user, action="register", detail="Account created")
        return Response(RegisterSerializer(user).data, status=status.HTTP_201_CREATED)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(MeSerializer(request.user).data)

    def patch(self, request):
        profile = request.user.profile
        if "organisation" in request.data:
            profile.organisation = request.data["organisation"]
        if "phone" in request.data:
            profile.phone = request.data["phone"]
        if request.data.get("onboarding_completed"):
            profile.onboarding_completed = True
        profile.save()
        return Response(MeSerializer(request.user).data)


class DataExportView(APIView):
    """GDPR/POPIA-compliant export of all user data."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        sessions = DiagnosticSession.objects.filter(user=user)
        data = {
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "date_joined": user.date_joined.isoformat(),
                "profile": ProfileSerializer(user.profile).data,
            },
            "diagnostic_sessions": [
                {
                    "id": s.id,
                    "created_at": s.created_at.isoformat(),
                    "symptoms": s.symptoms,
                    "trace": s.trace,
                    "ranked_diagnoses": s.ranked_diagnoses,
                    "verified_resolution": s.verified_resolution,
                }
                for s in sessions
            ],
            "activities": [
                {"action": a.action, "detail": a.detail, "created_at": a.created_at.isoformat()}
                for a in ActivityLog.objects.filter(user=user)
            ],
        }
        return Response(data)


class DeleteAccountView(APIView):
    """Soft delete — marks the account as deleted and logs out."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        ActivityLog.objects.create(user=user, action="account_deleted", detail="Self-service deletion")
        user.profile.deleted_at = timezone.now()
        user.profile.save()
        user.is_active = False
        user.save()
        return Response({"detail": "Account deleted."}, status=status.HTTP_200_OK)


class NotificationListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        notifs = Notification.objects.filter(user=request.user)[:20]
        return Response([
            {
                "id": n.id, "title": n.title, "body": n.body,
                "url": n.url, "read": n.read,
                "created_at": n.created_at.isoformat(),
            }
            for n in notifs
        ])

    def post(self, request):
        # Mark all as read
        Notification.objects.filter(user=request.user, read=False).update(read=True)
        return Response({"detail": "Marked as read."})
