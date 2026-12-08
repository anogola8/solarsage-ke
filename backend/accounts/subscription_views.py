from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser
from django.contrib.auth.models import User
from .models import Profile
from .serializers import MeSerializer

class ManageSubscriptionsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        users = User.objects.select_related("profile").all()
        return Response([
            {
                "id": u.id,
                "username": u.username,
                "email": u.email,
                "role": getattr(u.profile, "role", "customer"),
                "tier": getattr(u.profile, "tier", "free"),
            } for u in users
        ])

    def post(self, request):
        user_id = request.data.get("user_id")
        new_tier = request.data.get("tier")
        
        if new_tier not in ["free", "pro", "enterprise"]:
            return Response({"error": "Invalid tier"}, status=400)
            
        try:
            user = User.objects.get(id=user_id)
            user.profile.tier = new_tier
            user.profile.save()
            return Response({"status": "success", "user": user.username, "tier": new_tier})
        except User.DoesNotExist:
            return Response({"error": "User not found"}, status=404)
