from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class AsmanUserAdmin(UserAdmin):
    """Admin page for users: the standard Django one plus our extra fields."""

    list_display = ("username", "first_name", "last_name", "role", "phone", "is_active")
    list_filter = ("role", "is_active", "is_staff")
    search_fields = ("username", "first_name", "last_name", "phone", "telegram")
    fieldsets = UserAdmin.fieldsets + (("AsmanPrep", {"fields": ("role", "phone", "telegram")}),)
    add_fieldsets = UserAdmin.add_fieldsets + (
        ("AsmanPrep", {"fields": ("role", "phone", "telegram")}),
    )
