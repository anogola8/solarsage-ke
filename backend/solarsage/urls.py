from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenRefreshView
from accounts.views import (
    RegisterView, MeView, DataExportView, DeleteAccountView, NotificationListView,
)
from accounts.auth_views import LoginView
from accounts.subscription_views import ManageSubscriptionsView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/register/", RegisterView.as_view(), name="register"),
    path("api/auth/me/", MeView.as_view(), name="me"),
    path("api/auth/export/", DataExportView.as_view(), name="export"),
    path("api/auth/delete/", DeleteAccountView.as_view(), name="delete-account"),
    path("api/auth/notifications/", NotificationListView.as_view(), name="notifications"),
    path("api/auth/subscriptions/", ManageSubscriptionsView.as_view(), name="subscriptions"),
    path("api/auth/token/", LoginView.as_view(), name="token_obtain"),
    path("api/auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/knowledge/", include("knowledge.urls")),
    path("api/", include("diagnostics.urls")),
]

