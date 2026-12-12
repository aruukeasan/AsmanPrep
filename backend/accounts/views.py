"""Accounts API: sign up, log in, log out, "who am I", link a child.

The website talks to these addresses (under /api/auth/). Logins use Django's normal sessions:
after logging in, the browser keeps a secure cookie, and every request knows request.user.

Errors come back as {"errors": {"field": "code"}}, e.g. {"phone": "phone_taken"}.
The website turns each code into a Kyrgyz or Russian message.
"""

import json

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.db import transaction
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from .models import FamilyLink, StudentProfile, User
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
            "targetScore": p.target_score,
        }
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
        .filter(invite_code=code, user__is_active=True)
        .first()
    )
    return profile.user if profile else None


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

    lock_key = f"login-failures:{phone}"
    if cache.get(lock_key, 0) >= MAX_FAILED_LOGINS:
        return errors(status=429, form="too_many_attempts")

    user = authenticate(request, username=phone, password=password)
    if user is None:
        cache.set(lock_key, cache.get(lock_key, 0) + 1, LOCKOUT_SECONDS)
        return errors(status=400, form="credentials")
    cache.delete(lock_key)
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
