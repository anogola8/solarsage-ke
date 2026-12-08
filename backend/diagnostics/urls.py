from rest_framework.routers import DefaultRouter
from django.urls import path
from .views import InstallationViewSet, DiagnosticSessionViewSet
from .analytics_view import AnalyticsView

router = DefaultRouter()
router.register("installations", InstallationViewSet, basename="installations")
router.register("sessions", DiagnosticSessionViewSet, basename="sessions")

urlpatterns = router.urls + [
    path("analytics/", AnalyticsView.as_view(), name="analytics"),
]
