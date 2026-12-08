from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from diagnostics.models import DiagnosticSession, Installation
from knowledge.models import Rule

class AnalyticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            "total_installations": Installation.objects.count(),
            "total_cases": DiagnosticSession.objects.count(),
            "escalated_cases": DiagnosticSession.objects.filter(escalated_to_technician=True).count(),
            "verified_cases": DiagnosticSession.objects.exclude(verified_resolution="").count(),
            "active_rules": Rule.objects.filter(is_active=True).count(),
        })
