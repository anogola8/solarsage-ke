from rest_framework import viewsets, permissions
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework.pagination import PageNumberPagination

from .models import (
    ComponentFrame, Symptom, Fault, Rule, RuleAudit, Relationship,
)
from .serializers import (
    ComponentFrameSerializer, SymptomSerializer, FaultSerializer,
    RuleSerializer, RuleAuditSerializer, RelationshipSerializer,
)


class NoPagination(PageNumberPagination):
    page_size = None


class IsExpertOrReadOnly(IsAuthenticatedOrReadOnly):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_staff:
            return True
        return getattr(getattr(request.user, "profile", None), "role", None) == "expert"


class ComponentFrameViewSet(viewsets.ModelViewSet):
    queryset = ComponentFrame.objects.all()
    serializer_class = ComponentFrameSerializer
    permission_classes = [IsExpertOrReadOnly]


class SymptomViewSet(viewsets.ModelViewSet):
    queryset = Symptom.objects.all()
    serializer_class = SymptomSerializer
    permission_classes = [IsExpertOrReadOnly]
    pagination_class = None  # <-- return all symptoms


class FaultViewSet(viewsets.ModelViewSet):
    queryset = Fault.objects.all()
    serializer_class = FaultSerializer
    permission_classes = [IsExpertOrReadOnly]


class RuleViewSet(viewsets.ModelViewSet):
    queryset = Rule.objects.select_related("conclusion_fault").all()
    serializer_class = RuleSerializer
    permission_classes = [IsExpertOrReadOnly]

    def perform_update(self, serializer):
        reason = self.request.data.get("reason", "Manual edit via API")
        instance = serializer.save()
        audit = instance.audits.order_by("-changed_at").first()
        if audit and audit.changed_by is None:
            audit.changed_by = self.request.user
            audit.reason = reason
            audit.save(update_fields=["changed_by", "reason"])


class RuleAuditViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = RuleAudit.objects.select_related("rule", "changed_by").all()
    serializer_class = RuleAuditSerializer
    permission_classes = [IsExpertOrReadOnly]


class RelationshipViewSet(viewsets.ModelViewSet):
    queryset = Relationship.objects.select_related(
        "from_frame", "to_fault", "to_component"
    ).all()
    serializer_class = RelationshipSerializer
    permission_classes = [IsExpertOrReadOnly]
