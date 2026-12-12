import json
from datetime import timedelta
from io import StringIO

from django.core.management import call_command
from django.test import Client, TestCase
from django.urls import reverse
from django.utils import timezone

from accounts.models import FamilyLink, StudentProfile, User
from catalog.models import Question

from .models import TestResult
from .scoring import js_round, score_answers

# The website's diagnostic, and one answer pattern: right, wrong, skipped, right, wrong, ...
IDS = [
    "q01",
    "q02",
    "q03",
    "q04",
    "q05",
    "q06",
    "q07",
    "q09",
    "q10",
    "q11",
    "q12",
    "q13",
    "q15",
    "q16",
    "q17",
]
ANSWERS = [2, 0, None, 1, 3, None, 3, 2, None, 1, 2, None, 1, 2, None]


def make_user(phone, role=User.Role.STUDENT, **profile):
    user = User.objects.create_user(
        username=phone, phone=phone, password="x", role=role, first_name="Айпери"
    )
    if role == User.Role.STUDENT:
        StudentProfile.objects.create(
            user=user,
            grade=11,
            region="naryn",
            test_language="ky",
            parent_contact="@mama",
            **profile,
        )
    return user


class ProgressTestCase(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("load_demo_data", stdout=StringIO())
        cls.student = make_user("+996700000001")
        cls.parent = make_user("+996700000002", role=User.Role.PARENT)
        cls.stranger = make_user("+996700000003", role=User.Role.PARENT)
        FamilyLink.objects.create(parent=cls.parent, student=cls.student)

    def client_for(self, user):
        client = Client(enforce_csrf_checks=False)
        client.force_login(user)
        return client

    def save(self, client, **changes):
        body = {
            "kind": "diagnostic",
            "questionIds": IDS,
            "answers": ANSWERS,
            "startedAt": (timezone.now() - timedelta(minutes=20)).isoformat(),
            "durationSec": 1200,
            **changes,
        }
        return client.post(
            reverse("results-save"), json.dumps(body), content_type="application/json"
        )


class ScoringTests(ProgressTestCase):
    def test_same_score_as_the_website(self):
        # Expected numbers come from running frontend/src/lib/scoring.ts on the same answers.
        by_code = {q.code: q for q in Question.objects.select_related("topic")}
        score = score_answers([by_code[i] for i in IDS], ANSWERS)
        self.assertEqual((score.correct, score.total), (5, 15))
        self.assertEqual(score.sections, {"math": 43, "analogies": 33, "reading": 0, "grammar": 33})
        self.assertEqual((score.point, score.low, score.high), (73, 61, 85))
        self.assertEqual(score.weak_topics, ["math-powers", "math-equations", "math-percent"])

    def test_all_right_is_the_top_of_the_scale(self):
        by_code = {q.code: q for q in Question.objects.select_related("topic")}
        questions = [by_code[i] for i in IDS]
        score = score_answers(questions, [q.correct for q in questions])
        self.assertEqual((score.point, score.high, score.weak_topics), (235, 245, []))

    def test_rounds_halves_up_like_javascript(self):
        self.assertEqual([js_round(x) for x in (0.5, 1.5, 2.5, 2.4)], [1, 2, 3, 2])


class SaveResultTests(ProgressTestCase):
    def test_student_saves_and_server_counts_the_score(self):
        response = self.save(self.client_for(self.student), score=245)
        self.assertEqual(response.status_code, 201)
        result = response.json()["result"]
        self.assertEqual(result["score"], 73)  # the "245" sent by the browser is ignored
        self.assertEqual(result["questionIds"], IDS)
        self.assertEqual(result["answers"], ANSWERS)
        self.assertEqual(TestResult.objects.get().duration_sec, 1200)

    def test_sending_the_same_test_twice_keeps_one(self):
        client = self.client_for(self.student)
        started = (timezone.now() - timedelta(minutes=5)).isoformat()
        first = self.save(client, startedAt=started)
        second = self.save(client, startedAt=started)
        self.assertEqual((first.status_code, second.status_code), (201, 200))
        self.assertEqual(first.json()["result"]["id"], second.json()["result"]["id"])
        self.assertEqual(TestResult.objects.count(), 1)

    def test_only_logged_in_students(self):
        self.assertEqual(self.save(Client()).status_code, 401)
        response = self.save(self.client_for(self.parent))
        self.assertEqual(
            (response.status_code, response.json()), (403, {"errors": {"form": "students_only"}})
        )

    def test_bad_tests_are_refused(self):
        client = self.client_for(self.student)
        cases = {
            "unknown question": ({"questionIds": ["nope", *IDS[1:]]}, "questionIds"),
            "repeated question": ({"questionIds": ["q01", *IDS[:-1]]}, "questionIds"),
            "too few answers": ({"answers": ANSWERS[:-1]}, "answers"),
            "option Д on a comparison": ({"answers": [4, *ANSWERS[1:]]}, "answers"),
            "true is not an answer": ({"answers": [True, *ANSWERS[1:]]}, "answers"),
            "no start time": ({"startedAt": "yesterday"}, "startedAt"),
            "start time in the future": (
                {"startedAt": (timezone.now() + timedelta(days=1)).isoformat()},
                "startedAt",
            ),
            "negative duration": ({"durationSec": -5}, "durationSec"),
            "unknown kind": ({"kind": "olympiad"}, "kind"),
        }
        for name, (change, field) in cases.items():
            with self.subTest(name):
                response = self.save(client, **change)
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.json()["errors"])
        self.assertFalse(TestResult.objects.exists())

    def test_hidden_question_is_refused(self):
        Question.objects.filter(code="q01").update(is_published=False)
        response = self.save(self.client_for(self.student))
        self.assertEqual(response.json(), {"errors": {"questionIds": "unknown_question"}})

    def test_needs_csrf_token(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.student)
        self.assertEqual(self.save(client).status_code, 403)


class ProgressViewTests(ProgressTestCase):
    def setUp(self):
        self.save(self.client_for(self.student))

    def test_student_sees_own_progress(self):
        response = self.client_for(self.student).get(reverse("progress-mine"))
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["student"]["targetScore"], 150)
        self.assertEqual(data["student"]["grade"], 11)
        self.assertEqual([r["score"] for r in data["results"]], [73])
        self.assertEqual(data["results"][0]["date"], timezone.localdate().isoformat())
        self.assertIn("no-store", response["Cache-Control"])

    def test_linked_parent_sees_child(self):
        url = reverse("progress-student", args=[self.student.pk])
        response = self.client_for(self.parent).get(url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["student"]["name"], "Айпери")

    def test_others_get_not_found(self):
        url = reverse("progress-student", args=[self.student.pk])
        self.assertEqual(Client().get(url).status_code, 401)
        self.assertEqual(self.client_for(self.stranger).get(url).status_code, 404)
        missing = reverse("progress-student", args=[999999])
        self.assertEqual(self.client_for(self.parent).get(missing).status_code, 404)
        # A parent has no progress of their own.
        self.assertEqual(
            self.client_for(self.parent).get(reverse("progress-mine")).status_code, 404
        )

    def test_results_come_oldest_first(self):
        client = self.client_for(self.student)
        self.save(
            client,
            startedAt=(timezone.now() - timedelta(minutes=1)).isoformat(),
            answers=[None] * 15,
        )
        scores = [r["score"] for r in client.get(reverse("progress-mine")).json()["results"]]
        self.assertEqual(scores, [73, 40])

    def test_admin_lists_results(self):
        staff = User.objects.create_superuser(username="boss", password="x")
        client = self.client_for(staff)
        self.assertEqual(
            client.get(reverse("admin:progress_testresult_changelist")).status_code, 200
        )
        self.assertEqual(client.get(reverse("admin:progress_testresult_add")).status_code, 403)
