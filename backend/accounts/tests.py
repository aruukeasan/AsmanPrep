from django.test import TestCase

from .models import User


class UserModelTests(TestCase):
    def test_new_user_is_a_student_by_default(self):
        user = User.objects.create_user(username="aiperi", password="test-pass-123")
        self.assertEqual(user.role, User.Role.STUDENT)

    def test_name_shows_full_name_when_set(self):
        user = User(username="aiperi", first_name="Айпери", last_name="Токтогулова")
        self.assertEqual(str(user), "Айпери Токтогулова")

    def test_superuser_is_team_member(self):
        admin = User.objects.create_superuser(username="boss", password="test-pass-123")
        self.assertEqual(admin.role, User.Role.STAFF)


import json  # noqa: E402
from datetime import timedelta  # noqa: E402

from django.test import Client  # noqa: E402
from django.urls import reverse  # noqa: E402
from django.utils import timezone  # noqa: E402

from .models import FamilyLink, LoginLock, StudentProfile  # noqa: E402
from .permissions import can_view_student  # noqa: E402
from .phone import normalize_phone  # noqa: E402

STRONG = "ortga-daiyar-2027"


class PhoneTests(TestCase):
    def test_kyrgyz_numbers_in_any_form_become_one(self):
        for raw in ("0700 123 456", "+996 (700) 12-34-56", "700123456", "996700123456"):
            with self.subTest(raw=raw):
                self.assertEqual(normalize_phone(raw), "+996700123456")

    def test_other_countries_need_a_plus(self):
        self.assertEqual(normalize_phone("+7 701 123 45 67"), "+77011234567")
        self.assertIsNone(normalize_phone("77011234567"))

    def test_rubbish_is_refused(self):
        for raw in ("", "hello", "12345", "+996 700 123"):
            with self.subTest(raw=raw):
                self.assertIsNone(normalize_phone(raw))


def student_payload(**extra):
    data = {
        "name": "Айпери Токтогулова",
        "phone": "0700 123 456",
        "password": STRONG,
        "grade": 11,
        "region": "naryn",
        "testLanguage": "ky",
        "parentContact": "@aiperi_mama",
        "isAdult": False,
        "parentConsent": True,
    }
    data.update(extra)
    return data


class AuthApiTests(TestCase):
    def post(self, name, data, client=None):
        client = client or self.client
        return client.post(reverse(name), json.dumps(data), content_type="application/json")

    def register_student(self, **extra):
        return self.post("auth-register-student", student_payload(**extra))

    def test_student_signs_up_and_is_logged_in(self):
        response = self.register_student()
        self.assertEqual(response.status_code, 201)
        user = response.json()["user"]
        self.assertEqual(user["role"], "student")
        self.assertEqual(user["phone"], "+996700123456")
        self.assertEqual(len(user["student"]["inviteCode"]), 6)
        me = self.client.get(reverse("auth-me")).json()["user"]
        self.assertEqual(me["name"], "Айпери Токтогулова")

    def test_same_phone_cannot_sign_up_twice(self):
        self.register_student()
        self.client.logout()
        response = self.register_student(phone="+996 700 123 456")
        self.assertEqual(response.json()["errors"]["phone"], "phone_taken")

    def test_weak_password_is_refused(self):
        for password, code in (
            ("abc", "password_too_short"),
            ("qwertyuiop", "password_too_common"),
            ("88888888888", "password_numeric"),
            ("Токтогулова1", "password_too_similar"),
        ):
            with self.subTest(password=password):
                response = self.register_student(password=password)
                self.assertEqual(response.json()["errors"]["password"], code)

    def test_under_18_needs_parent_consent(self):
        response = self.register_student(parentConsent=False)
        self.assertEqual(response.json()["errors"]["parentConsent"], "consent_required")
        response = self.register_student(parentConsent=False, isAdult=True)
        self.assertEqual(response.status_code, 201)

    def test_bad_form_lists_every_problem(self):
        response = self.post("auth-register-student", {"name": "А"})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            set(response.json()["errors"]),
            {
                "name",
                "phone",
                "password",
                "grade",
                "region",
                "testLanguage",
                "parentContact",
                "parentConsent",
            },
        )

    def test_parent_signs_up_with_the_childs_code(self):
        code = self.register_student().json()["user"]["student"]["inviteCode"]
        parent_client = Client()
        response = self.post(
            "auth-register-parent",
            {
                "name": "Гүлнара Токтогулова",
                "phone": "0555 000 111",
                "password": STRONG,
                "inviteCode": code.lower(),
            },
            parent_client,
        )
        self.assertEqual(response.status_code, 201)
        children = response.json()["user"]["children"]
        self.assertEqual([c["name"] for c in children], ["Айпери Токтогулова"])

    def test_parent_with_a_wrong_code_is_refused(self):
        response = self.post(
            "auth-register-parent",
            {
                "name": "Гүлнара",
                "phone": "0555 000 111",
                "password": STRONG,
                "inviteCode": "ZZZZZZ",
            },
        )
        self.assertEqual(response.json()["errors"]["inviteCode"], "code_invalid")
        self.assertFalse(User.objects.filter(phone="+996555000111").exists())

    def test_login_and_logout(self):
        self.register_student()
        self.post("auth-logout", {})
        self.assertIsNone(self.client.get(reverse("auth-me")).json()["user"])
        response = self.post("auth-login", {"phone": "+996700123456", "password": STRONG})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["user"]["role"], "student")

    def test_wrong_password_and_lockout(self):
        self.register_student()
        self.client.logout()
        for _ in range(10):
            response = self.post("auth-login", {"phone": "0700123456", "password": "wrong"})
            self.assertEqual(response.json()["errors"]["form"], "credentials")
        # Even the right password is refused for a while now.
        response = self.post("auth-login", {"phone": "0700123456", "password": STRONG})
        self.assertEqual(response.status_code, 429)
        self.assertEqual(response.json()["errors"]["form"], "too_many_attempts")

    def test_parent_links_a_second_child(self):
        first = self.register_student().json()["user"]["student"]["inviteCode"]
        second = Client()
        code2 = self.post(
            "auth-register-student", student_payload(phone="0700 999 888"), second
        ).json()["user"]["student"]["inviteCode"]
        parent = Client()
        self.post(
            "auth-register-parent",
            {"name": "Гүлнара", "phone": "0555000111", "password": STRONG, "inviteCode": first},
            parent,
        )
        response = self.post("auth-link-child", {"inviteCode": code2}, parent)
        self.assertEqual(len(response.json()["user"]["children"]), 2)

    def test_only_parents_can_link_children(self):
        self.register_student()
        response = self.post("auth-link-child", {"inviteCode": "ABCDEF"})
        self.assertEqual(response.status_code, 403)
        response = self.post("auth-link-child", {"inviteCode": "ABCDEF"}, Client())
        self.assertEqual(response.status_code, 401)

    def test_forms_need_the_csrf_token(self):
        """Another website can't send forms in the user's name: the CSRF token is required."""
        client = Client(enforce_csrf_checks=True)
        response = self.post("auth-register-student", student_payload(), client)
        self.assertEqual(response.status_code, 403)
        client.get(reverse("auth-me"))  # gives the browser its CSRF cookie
        token = client.cookies["csrftoken"].value
        response = client.post(
            reverse("auth-register-student"),
            json.dumps(student_payload()),
            content_type="application/json",
            headers={"X-CSRFToken": token},
        )
        self.assertEqual(response.status_code, 201)

    def test_answers_are_never_cached(self):
        response = self.client.get(reverse("auth-me"))
        self.assertIn("no-store", response["Cache-Control"])


class PermissionTests(TestCase):
    def setUp(self):
        self.student = User.objects.create_user("+996700000001", role=User.Role.STUDENT)
        StudentProfile.objects.create(
            user=self.student, grade=11, region="osh", test_language="ky", parent_contact="x"
        )
        self.other = User.objects.create_user("+996700000002", role=User.Role.STUDENT)
        self.parent = User.objects.create_user("+996700000003", role=User.Role.PARENT)
        FamilyLink.objects.create(parent=self.parent, student=self.student)
        self.tutor = User.objects.create_user("+996700000004", role=User.Role.TUTOR)
        self.staff = User.objects.create_superuser("boss", password="x")

    def test_who_sees_whom(self):
        self.assertTrue(can_view_student(self.student, self.student))
        self.assertFalse(can_view_student(self.other, self.student))
        self.assertTrue(can_view_student(self.parent, self.student))
        self.assertFalse(can_view_student(self.parent, self.other))
        self.assertFalse(can_view_student(self.tutor, self.student))
        self.assertTrue(can_view_student(self.staff, self.student))

    def test_invite_codes_are_unique_and_readable(self):
        code = self.student.student_profile.invite_code
        self.assertRegex(code, r"^[A-HJ-KM-NP-Z2-9]{6}$")

    def test_admin_pages_for_students_and_parents_open(self):
        self.client.force_login(self.staff)
        for user in (self.student, self.parent, self.tutor):
            url = reverse("admin:accounts_user_change", args=[user.pk])
            with self.subTest(role=user.role):
                self.assertEqual(self.client.get(url).status_code, 200)
        self.assertEqual(
            self.client.get(reverse("admin:accounts_familylink_changelist")).status_code, 200
        )


class FamilySafetyTests(TestCase):
    """A student controls who sees their results: codes expire, can be renewed, links removed."""

    def post(self, name, data=None, client=None, args=None):
        client = client or self.client
        return client.post(
            reverse(name, args=args), json.dumps(data or {}), content_type="application/json"
        )

    def setUp(self):
        self.student_client = Client()
        me = self.post("auth-register-student", student_payload(), self.student_client).json()
        self.student = User.objects.get(pk=me["user"]["id"])
        self.code = me["user"]["student"]["inviteCode"]

    def register_parent(self, code, phone="0555 000 111"):
        client = Client()
        response = self.post(
            "auth-register-parent",
            {"name": "Гүлнара Токтогулова", "phone": phone, "password": STRONG, "inviteCode": code},
            client,
        )
        return response, client

    def test_student_sees_linked_parents_and_code_expiry(self):
        response, _ = self.register_parent(self.code)
        parent_id = response.json()["user"]["id"]
        me = self.student_client.get(reverse("auth-me")).json()["user"]
        self.assertEqual([p["id"] for p in me["parents"]], [parent_id])
        self.assertIn("inviteCodeExpiresAt", me["student"])

    def test_expired_code_is_refused(self):
        profile = self.student.student_profile
        profile.invite_code_created_at = timezone.now() - timedelta(days=8)
        profile.save()
        response, _ = self.register_parent(self.code)
        self.assertEqual(response.json()["errors"]["inviteCode"], "code_invalid")

    def test_new_code_replaces_the_old_one(self):
        response = self.post("auth-invite-renew", client=self.student_client)
        new_code = response.json()["user"]["student"]["inviteCode"]
        self.assertNotEqual(new_code, self.code)
        old, _ = self.register_parent(self.code)
        self.assertEqual(old.json()["errors"]["inviteCode"], "code_invalid")
        new, _ = self.register_parent(new_code, phone="0555 000 222")
        self.assertEqual(new.status_code, 201)

    def test_removed_parent_can_no_longer_see_results(self):
        response, parent_client = self.register_parent(self.code)
        parent_id = response.json()["user"]["id"]
        progress = reverse("progress-student", args=[self.student.pk])
        self.assertEqual(parent_client.get(progress).status_code, 200)

        removed = self.post("auth-remove-parent", client=self.student_client, args=[parent_id])
        self.assertEqual(removed.json()["user"]["parents"], [])
        self.assertEqual(parent_client.get(progress).status_code, 404)
        self.assertEqual(parent_client.get(reverse("auth-me")).json()["user"]["children"], [])

    def test_only_the_student_can_remove_their_parents(self):
        response, parent_client = self.register_parent(self.code)
        parent_id = response.json()["user"]["id"]
        # Another student can't remove this link (it isn't theirs): "not found".
        other = Client()
        self.post("auth-register-student", student_payload(phone="0700 999 000"), other)
        self.assertEqual(
            self.post("auth-remove-parent", client=other, args=[parent_id]).status_code, 404
        )
        # A parent can't use the student-only actions.
        self.assertEqual(
            self.post("auth-remove-parent", client=parent_client, args=[parent_id]).status_code,
            403,
        )
        self.assertEqual(self.post("auth-invite-renew", client=parent_client).status_code, 403)
        # Logged out: refused.
        self.assertEqual(self.post("auth-invite-renew", client=Client()).status_code, 401)
        self.assertTrue(FamilyLink.objects.filter(parent_id=parent_id).exists())

    def test_lockout_is_kept_in_the_database_and_ends(self):
        self.student_client.logout()
        for _ in range(10):
            self.post("auth-login", {"phone": "0700123456", "password": "wrong"})
        lock = LoginLock.objects.get(phone="+996700123456")
        self.assertEqual(lock.failures, 10)
        right = {"phone": "0700123456", "password": STRONG}
        self.assertEqual(self.post("auth-login", right).status_code, 429)
        # 16 minutes later the phone works again, and a good login clears the count.
        lock.last_failure_at = timezone.now() - timedelta(minutes=16)
        lock.save()
        self.assertEqual(self.post("auth-login", right).status_code, 200)
        self.assertFalse(LoginLock.objects.filter(phone="+996700123456").exists())
