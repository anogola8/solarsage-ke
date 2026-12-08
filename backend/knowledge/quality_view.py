from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from knowledge.models import Rule, Fault, Symptom
from diagnostics.models import DiagnosticSession

class QualityDashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        total_rules = Rule.objects.filter(is_active=True).count()
        reviewed = Rule.objects.filter(is_active=True, expert_reviewed=True).count()
        total_sessions = DiagnosticSession.objects.count()
        
        # Calculate coverage based on active rules
        coverage = int((reviewed / total_rules * 100) if total_rules > 0 else 0)
        
        return Response({
            "total_rules": total_rules,
            "expert_reviewed": reviewed,
            "coverage_percentage": coverage,
            "total_symptoms": Symptom.objects.count(),
            "total_faults": Fault.objects.count(),
            "total_sessions": total_sessions,
        })
