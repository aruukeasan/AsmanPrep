"""Which address opens which page on the server."""

from django.contrib import admin
from django.urls import include, path

from catalog.views import content
from core.views import health

admin.site.site_header = "AsmanPrep — админка"
admin.site.site_title = "AsmanPrep"
admin.site.index_title = "Управление платформой"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health, name="health"),
    path("api/content/", content, name="content"),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("progress.urls")),
]
