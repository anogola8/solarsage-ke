from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from django.http import FileResponse
from django.utils import timezone

from .models import Installation, DiagnosticSession
from .serializers import InstallationSerializer, DiagnosticSessionSerializer, RunDiagnosticSerializer
from .services.diagnosis import run_diagnostic
from .services.pdf_report import generate_pdf_report

class InstallationViewSet(viewsets.ModelViewSet):
    queryset = Installation.objects.all()
    serializer_class = InstallationSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    def perform_create(self, serializer):
        owner = self.request.user if self.request.user.is_authenticated else None
        serializer.save(owner=owner)

class DiagnosticSessionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = DiagnosticSession.objects.prefetch_related("findings").all()
    serializer_class = DiagnosticSessionSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    @action(detail=False, methods=["post"], url_path="run")
    def run(self, request):
        payload = RunDiagnosticSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        installation = None
        if payload.validated_data.get("installation"):
            installation = Installation.objects.filter(pk=payload.validated_data["installation"]).first()
        session = run_diagnostic(
            symptoms=payload.validated_data["symptoms"],
            installation=installation,
            user=request.user,
        )
        return Response(DiagnosticSessionSerializer(session).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="escalate")
    def escalate(self, request, pk=None):
        session = self.get_object()
        session.escalated_to_technician = True
        session.save(update_fields=["escalated_to_technician"])
        return Response(DiagnosticSessionSerializer(session).data)

    @action(detail=True, methods=["post"], url_path="verify")
    def verify(self, request, pk=None):
        session = self.get_object()
        if not getattr(getattr(request.user, "profile", None), "is_technician", False):
            return Response({"error": "Technician access required"}, status=403)
        session.verified_resolution = request.data.get("resolution", "")
        session.verified_by = request.user
        session.verified_at = timezone.now()
        session.save()
        return Response(DiagnosticSessionSerializer(session).data)

    @action(detail=True, methods=["get"], url_path="pdf")
    def pdf(self, request, pk=None):
        session = self.get_object()
        pdf_buffer = generate_pdf_report(session)
        return FileResponse(pdf_buffer, as_attachment=True, filename=f"SolarSage_Report_{session.id}.pdf", content_type="application/pdf")

