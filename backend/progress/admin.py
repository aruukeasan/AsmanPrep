from django.contrib import admin

from .models import TestResult


@admin.register(TestResult)
class TestResultAdmin(admin.ModelAdmin):
    """Results are made by students taking tests: the team can look and delete, not edit."""

    list_display = (
        "student",
        "kind",
        "score",
        "score_low",
        "score_high",
        "correct_count",
        "total",
        "finished_at",
    )
    list_filter = ("kind", "finished_at")
    search_fields = ("student__first_name", "student__last_name", "student__phone")
    date_hierarchy = "finished_at"
    list_select_related = ("student",)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False
