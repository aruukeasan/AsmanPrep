from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import FamilyLink, LoginLock, StudentProfile, User


class StudentProfileInline(admin.StackedInline):
    model = StudentProfile
    can_delete = False
    extra = 0
    readonly_fields = ("invite_code", "invite_code_created_at", "created_at")


class ChildrenInline(admin.TabularInline):
    """On a parent's page: their children."""

    model = FamilyLink
    fk_name = "parent"
    extra = 0
    autocomplete_fields = ("student",)
    verbose_name = "ребёнок"
    verbose_name_plural = "дети"


class ParentsInline(admin.TabularInline):
    """On a student's page: their parents."""

    model = FamilyLink
    fk_name = "student"
    extra = 0
    autocomplete_fields = ("parent",)
    verbose_name = "родитель"
    verbose_name_plural = "родители"


@admin.register(User)
class AsmanUserAdmin(UserAdmin):
    """Admin page for users: the standard Django one plus our extra fields.

    Students and parents log in with their phone, which is also their username (+996...).
    """

    list_display = ("username", "first_name", "last_name", "role", "phone", "is_active")
    list_filter = ("role", "is_active", "is_staff")
    search_fields = ("username", "first_name", "last_name", "phone", "telegram")
    fieldsets = UserAdmin.fieldsets + (("AsmanPrep", {"fields": ("role", "phone", "telegram")}),)
    add_fieldsets = UserAdmin.add_fieldsets + (
        ("AsmanPrep", {"fields": ("role", "phone", "telegram")}),
    )

    def get_inlines(self, request, obj):
        if obj is None:
            return []
        if obj.role == User.Role.STUDENT:
            return [StudentProfileInline, ParentsInline]
        if obj.role == User.Role.PARENT:
            return [ChildrenInline]
        return []


@admin.register(FamilyLink)
class FamilyLinkAdmin(admin.ModelAdmin):
    list_display = ("parent", "student", "created_at")
    search_fields = (
        "parent__first_name",
        "parent__last_name",
        "parent__phone",
        "student__first_name",
        "student__last_name",
        "student__phone",
    )
    autocomplete_fields = ("parent", "student")


@admin.register(LoginLock)
class LoginLockAdmin(admin.ModelAdmin):
    """Phones with wrong passwords. Delete a row to unlock that phone at once."""

    list_display = ("phone", "failures", "last_failure_at")
    search_fields = ("phone",)
    readonly_fields = ("phone", "failures", "last_failure_at")

    def has_add_permission(self, request):
        return False
