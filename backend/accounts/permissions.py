"""Who may see whose data. Every API that shows a student's data must ask can_view_student()."""

from .models import FamilyLink, User


def can_view_student(viewer, student) -> bool:
    """A student sees themself; a parent sees linked children; the AsmanPrep team sees all.

    Tutors will see the students of their own groups once students join groups
    ("tutor panel on real data", week 3 of the plan).
    """
    if not viewer.is_authenticated or student.role != User.Role.STUDENT:
        return False
    if viewer.pk == student.pk or viewer.is_staff:
        return True
    if viewer.role == User.Role.PARENT:
        return FamilyLink.objects.filter(parent=viewer, student=student).exists()
    return False
