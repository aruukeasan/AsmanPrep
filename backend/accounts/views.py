"""Accounts API: sign up, log in, log out, "who am I", link a child.

The website talks to these addresses (under /api/auth/). Logins use Django's normal sessions:
after logging in, the browser keeps a secure cookie, and every request knows request.user.

Errors come back as {"errors": {"field": "code"}}, e.g. {"phone": "phone_taken"}.
The website turns each code into a Kyrgyz or Russian message.
"""

import json
from datetime import timedelta

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from .models import INVITE_VALID_DAYS, FamilyLink, LoginLock, StudentProfile, User
from .phone import normalize_phone

# Too many wrong passwords for one phone → that phone is blocked for a while.
MAX_FAILED_LOGINS = 10
LOCKOUT_SECONDS = 15 * 60

PASSWORD_ERROR_CODES = {
    "password_too_short": "password_too_short",
    "password_too_common": "password_too_common",
    "password_entirely_numeric": "password_numeric",
    "password_too_similar": "password_too_similar",
}


# ───────────── Helpers ─────────────


def read_json(request) -> dict:
    try:
        data = json.loads(request.body or b"{}")
    except (ValueError, UnicodeDecodeError):
        return {}
    return data if isinstance(data, dict) else {}


def errors(status=400, **fields):
    return JsonResponse({"errors": fields}, status=status)


def text(data, key, max_length=150) -> str:
    value = data.get(key)
    return value.strip()[:max_length] if isinstance(value, str) else ""


def split_name(full_name: str) -> tuple[str, str]:
    first, _, last = full_name.partition(" ")
    return first, last.strip()


def check_password(password: str, user: User) -> str | None:
    """Django's password rules → our error code, or None if the password is fine."""
    try:
        validate_password(password, user)
    except ValidationError as error:
        return PASSWORD_ERROR_CODES.get(error.error_list[0].code, "password_weak")
    return None


def check_new_account(data) -> tuple[dict, dict]:
    """Shared checks for name, phone and password. Returns (clean values, errors)."""
    found = {}
    name = text(data, "name", 150)
    phone = normalize_phone(text(data, "phone", 32))
    password = data.get("password") if isinstance(data.get("password"), str) else ""
    if len(name) < 2:
        found["name"] = "required"
    if not phone:
        found["phone"] = "phone_invalid"
    elif User.objects.filter(username=phone).exists():
        found["phone"] = "phone_taken"
    if not password:
        found["password"] = "required"
    else:
        first, last = split_name(name)
        probe = User(username=phone or "", first_name=first, last_name=last)
        if code := check_password(password, probe):
            found["password"] = code
    return {"name": name, "phone": phone, "password": password}, found


def create_user(clean, role) -> User:
    first, last = split_name(clean["name"])
    return User.objects.create_user(
        username=clean["phone"],
        password=clean["password"],
        first_name=first,
        last_name=last,
        phone=clean["phone"],
        role=role,
    )


def me_json(user: User) -> dict:
    """Everything the website needs to know about the logged-in person."""
    data = {"id": user.pk, "name": user.get_full_name(), "phone": user.phone, "role": user.role}
    if user.role == User.Role.STUDENT and hasattr(user, "student_profile"):
        p = user.student_profile
        data["student"] = {
            "grade": p.grade,
            "region": p.region,
            "testLanguage": p.test_language,
            "parentContact": p.parent_contact,
            "isAdult": p.is_adult,
            "parentConsent": p.parent_consent,
            "inviteCode": p.invite_code,
            "inviteCodeExpiresAt": p.invite_code_expires_at.isoformat(),
            "targetScore": p.target_score,
        }
        # Who can see this student's results: shown to the student, who can remove anyone.
        data["parents"] = [
            {
                "id": link.parent.pk,
                "name": link.parent.get_full_name(),
                "linkedAt": link.created_at.isoformat(),
            }
            for link in user.parent_links.select_related("parent").order_by("created_at")
        ]
    if user.role == User.Role.PARENT:
        links = user.children_links.select_related("student__student_profile")
        data["children"] = [
            {
                "id": link.student.pk,
                "name": link.student.get_full_name(),
                "grade": getattr(getattr(link.student, "student_profile", None), "grade", None),
            }
            for link in links
        ]
    if user.role == User.Role.TUTOR and hasattr(user, "tutor_profile"):
        data["tutorId"] = user.tutor_profile.code
    return data


def student_by_code(code: str) -> User | None:
    code = code.upper().replace(" ", "").replace("-", "")
    profile = (
        StudentProfile.objects.select_related("user")
        .filter(
            invite_code=code,
            user__is_active=True,
            # Expired codes don't work (see INVITE_VALID_DAYS).
            invite_code_created_at__gte=timezone.now() - timedelta(days=INVITE_VALID_DAYS),
        )
        .first()
    )
    return profile.user if profile else None


def is_locked(phone: str) -> bool:
    """Too many wrong passwords for this phone in the last LOCKOUT_SECONDS?"""
    since = timezone.now() - timedelta(seconds=LOCKOUT_SECONDS)
    return LoginLock.objects.filter(
        phone=phone, failures__gte=MAX_FAILED_LOGINS, last_failure_at__gte=since
    ).exists()


def record_failure(phone: str) -> None:
    """Count one wrong password. A quiet period of LOCKOUT_SECONDS starts the count again."""
    now = timezone.now()
    with transaction.atomic():
        lock, _ = LoginLock.objects.select_for_update().get_or_create(phone=phone)
        if lock.last_failure_at < now - timedelta(seconds=LOCKOUT_SECONDS):
            lock.failures = 0
        lock.failures += 1
        lock.last_failure_at = now
        lock.save()


def student_only(request):
    """None if a logged-in student is asking, else the error answer to send back."""
    if not request.user.is_authenticated:
        return errors(status=401, form="login_required")
    if request.user.role != User.Role.STUDENT or not hasattr(request.user, "student_profile"):
        return errors(status=403, form="students_only")
    return None


# ───────────── Views ─────────────


@require_GET
@never_cache
@ensure_csrf_cookie
def me(request):
    """GET /api/auth/me/ — who is logged in (null if nobody). Also sets the CSRF cookie."""
    user = request.user if request.user.is_authenticated else None
    return JsonResponse({"user": me_json(user) if user else None})


@require_POST
@never_cache
def register_student(request):
    """POST /api/auth/register/student/ — a student creates an account (and is logged in)."""
    data = read_json(request)
    clean, found = check_new_account(data)
    grade = data.get("grade")
    region = text(data, "region", 20)
    test_language = text(data, "testLanguage", 2)
    parent_contact = text(data, "parentContact", 64)
    is_adult = data.get("isAdult") is True
    consent = data.get("parentConsent") is True
    if grade not in (10, 11):
        found["grade"] = "choose"
    if region not in StudentProfile.Region.values:
        found["region"] = "choose"
    if test_language not in StudentProfile.TestLanguage.values:
        found["testLanguage"] = "choose"
    if not parent_contact:
        found["parentContact"] = "contact_invalid"
    if not is_adult and not consent:
        found["parentConsent"] = "consent_required"
    if found:
        return errors(**found)

    with transaction.atomic():
        user = create_user(clean, User.Role.STUDENT)
        StudentProfile.objects.create(
            user=user,
            grade=grade,
            region=region,
            test_language=test_language,
            parent_contact=parent_contact,
            is_adult=is_adult,
            parent_consent=not is_adult and consent,
        )
    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    return JsonResponse({"user": me_json(user)}, status=201)


@require_POST
@never_cache
def register_parent(request):
    """POST /api/auth/register/parent/ — a parent signs up with their child's invite code."""
    data = read_json(request)
    clean, found = check_new_account(data)
    student = student_by_code(text(data, "inviteCode", 12))
    if not student:
        found["inviteCode"] = "code_invalid"
    if found:
        return errors(**found)

    with transaction.atomic():
        user = create_user(clean, User.Role.PARENT)
        FamilyLink.objects.create(parent=user, student=student)
    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    return JsonResponse({"user": me_json(user)}, status=201)


@require_POST
@never_cache
def login_view(request):
    """POST /api/auth/login/ — phone + password."""
    data = read_json(request)
    phone = normalize_phone(text(data, "phone", 32))
    password = data.get("password") if isinstance(data.get("password"), str) else ""
    found = {}
    if not phone:
        found["phone"] = "phone_invalid"
    if not password:
        found["password"] = "required"
    if found:
        return errors(**found)

    if is_locked(phone):
        return errors(status=429, form="too_many_attempts")

    user = authenticate(request, username=phone, password=password)
    if user is None:
        record_failure(phone)
        return errors(status=400, form="credentials")
    LoginLock.objects.filter(phone=phone).delete()
    login(request, user)
    return JsonResponse({"user": me_json(user)})


@require_POST
@never_cache
def logout_view(request):
    """POST /api/auth/logout/"""
    logout(request)
    return JsonResponse({"user": None})


@require_POST
@never_cache
def link_child(request):
    """POST /api/auth/link-child/ — a logged-in parent adds another child by invite code."""
    if not request.user.is_authenticated:
        return errors(status=401, form="login_required")
    if request.user.role != User.Role.PARENT:
        return errors(status=403, form="parents_only")
    student = student_by_code(text(read_json(request), "inviteCode", 12))
    if not student:
        return errors(inviteCode="code_invalid")
    FamilyLink.objects.get_or_create(parent=request.user, student=student)
    return JsonResponse({"user": me_json(request.user)})


@require_POST
@never_cache
def renew_invite_code(request):
    """POST /api/auth/invite-code/renew/ — a student gets a new code; the old one stops working.

    Parents who are already linked stay linked (the student removes them separately).
    """
    if refused := student_only(request):
        return refused
    request.user.student_profile.renew_invite_code()
    return JsonResponse({"user": me_json(request.user)})


@require_POST
@never_cache
def remove_parent(request, parent_id: int):
    """POST /api/auth/parents/<id>/remove/ — a student stops a parent from seeing their results."""
    if refused := student_only(request):
        return refused
    deleted, _ = FamilyLink.objects.filter(student=request.user, parent_id=parent_id).delete()
    if not deleted:
        return errors(status=404, form="not_found")
    return JsonResponse({"user": me_json(request.user)})
