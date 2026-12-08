"""Login view with failed-attempt lockout and rate limiting."""
from datetime import timedelta
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.throttling import AnonRateThrottle
from .models import ActivityLog


class LoginRateThrottle(AnonRateThrottle):
    scope = "login"


class LoginView(TokenObtainPairView):
    throttle_classes = [LoginRateThrottle]

    def post(self, request, *args, **kwargs):
        username = request.data.get("username", "")
        from django.contrib.auth.models import User
        try:
            user = User.objects.get(username=username)
            profile = user.profile
        except (User.DoesNotExist, AttributeError):
            return super().post(request, *args, **kwargs)

        if profile.is_locked():
            return Response(
                {"detail": f"Account locked. Try again after {profile.locked_until:%H:%M}."},
                status=status.HTTP_423_LOCKED,
            )

        response = super().post(request, *args, **kwargs)

        if response.status_code == 200:
            profile.failed_login_attempts = 0
            profile.locked_until = None
            profile.save()
            ActivityLog.objects.create(user=user, action="login", detail="Successful login")
        else:
            profile.failed_login_attempts += 1
            if profile.failed_login_attempts >= 5:
                profile.locked_until = timezone.now() + timedelta(minutes=15)
                ActivityLog.objects.create(user=user, action="login_locked", detail="5 failed attempts")
            else:
                ActivityLog.objects.create(user=user, action="login_failed",
                                            detail=f"Attempt {profile.failed_login_attempts}/5")
            profile.save()

        return response
