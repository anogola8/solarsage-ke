from rest_framework.routers import DefaultRouter
from .views import (
    ComponentFrameViewSet, SymptomViewSet, FaultViewSet,
    RuleViewSet, RuleAuditViewSet, RelationshipViewSet,
)

router = DefaultRouter()
router.register("frames", ComponentFrameViewSet, basename="frames")
router.register("symptoms", SymptomViewSet, basename="symptoms")
router.register("faults", FaultViewSet, basename="faults")
router.register("rules", RuleViewSet, basename="rules")
router.register("audits", RuleAuditViewSet, basename="audits")
router.register("relationships", RelationshipViewSet, basename="relationships")

from .quality_view import QualityDashboardView
from django.urls import path

urlpatterns = router.urls + [
    path("quality/", QualityDashboardView.as_view(), name="quality-dashboard"),
]

