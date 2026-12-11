import datetime
import json
from io import StringIO

from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse

from accounts.models import User

from .management.commands.load_demo_data import DATA_FILE
from .models import (
    AnswerOption,
    Package,
    Passage,
    Question,
    Section,
    StudyGroup,
    Topic,
    Tutor,
)


def make_topic(code="math-fractions", section=Section.MATH):
    return Topic.objects.create(code=code, section=section, name_ky="Бөлчөктөр", name_ru="Дроби")


def make_tutor(**extra):
    fields = {
        "code": "aibek",
        "name": "Айбек Сатыбалдиев",
        "initials": "АС",
        "ort_score": 231,
        "ort_year": 2022,
        "university_ky": "Манас",
        "university_ru": "Манас",
        "city_ky": "Бишкек",
        "city_ru": "Бишкек",
        "subjects": ["math"],
        "languages": ["ky"],
        "rating": "4.9",
        "headline_ky": "Математика",
        "headline_ru": "Математика",
        "bio_ky": "Био",
        "bio_ru": "Био",
    }
    fields.update(extra)
    return Tutor.objects.create(**fields)


def comparison_question(topic, **extra):
    fields = {
        "code": "q01",
        "topic": topic,
        "kind": Question.Kind.COMPARISON,
        "prompt_ky": "Салыштырыңыз.",
        "prompt_ru": "Сравните.",
        "column_a_ky": "3/4 × 48",
        "column_a_ru": "3/4 × 48",
        "column_b_ky": "2/3 × 54",
        "column_b_ru": "2/3 × 54",
        "correct": 2,
        "explanation_ky": "Экөө тең 36.",
        "explanation_ru": "Обе равны 36.",
    }
    fields.update(extra)
    return Question(**fields)


class QuestionRulesTests(TestCase):
    def setUp(self):
        self.topic = make_topic()

    def test_good_comparison_question_passes(self):
        comparison_question(self.topic).full_clean()

    def test_comparison_needs_both_columns(self):
        question = comparison_question(self.topic, column_b_ru="")
        with self.assertRaises(ValidationError) as error:
            question.full_clean()
        self.assertIn("column_b_ru", error.exception.message_dict)

    def test_comparison_has_only_four_answers(self):
        question = comparison_question(self.topic, correct=4)  # "Д"
        with self.assertRaises(ValidationError) as error:
            question.full_clean()
        self.assertIn("correct", error.exception.message_dict)

    def test_passage_only_for_reading_questions(self):
        passage = Passage.objects.create(
            code="lake", title_ky="Көл", title_ru="Озеро", text_ky="Текст", text_ru="Текст"
        )
        question = comparison_question(self.topic, passage=passage)
        with self.assertRaises(ValidationError) as error:
            question.full_clean()
        self.assertIn("passage", error.exception.message_dict)

    def test_section_comes_from_topic(self):
        self.assertEqual(comparison_question(self.topic).section, Section.MATH)


class TutorAndGroupRulesTests(TestCase):
    def test_tutor_needs_a_subject(self):
        tutor = make_tutor()
        tutor.subjects = []
        with self.assertRaises(ValidationError):
            tutor.full_clean()

    def test_ort_score_cannot_be_above_245(self):
        tutor = make_tutor()
        tutor.ort_score = 250
        with self.assertRaises(ValidationError):
            tutor.full_clean()

    def test_group_cannot_have_more_free_seats_than_seats(self):
        group = StudyGroup(
            code="math-l2",
            subject="math",
            level=2,
            tutor=make_tutor(),
            language="ky",
            days=["tue", "thu"],
            time=datetime.time(18, 0),
            capacity=8,
            seats_left=9,
            target_min=120,
            target_max=159,
            monthly_price=2500,
            start_date=datetime.date(2027, 1, 12),
        )
        with self.assertRaises(ValidationError) as error:
            group.full_clean()
        self.assertIn("seats_left", error.exception.message_dict)


class LoadDemoDataTests(TestCase):
    def load(self):
        call_command("load_demo_data", stdout=StringIO())

    def test_loads_the_website_demo_content(self):
        self.load()
        self.assertEqual(Topic.objects.count(), 14)
        self.assertEqual(Question.objects.count(), 17)
        self.assertEqual(Tutor.objects.count(), 5)
        self.assertEqual(StudyGroup.objects.count(), 4)
        self.assertEqual(Package.objects.count(), 5)
        self.assertEqual(Question.objects.filter(diagnostic_order__isnull=False).count(), 15)

    def test_running_twice_does_not_duplicate(self):
        self.load()
        self.load()
        self.assertEqual(Question.objects.count(), 17)
        self.assertEqual(AnswerOption.objects.count(), 13 * 5)

    def test_every_loaded_object_passes_the_rules(self):
        self.load()
        for model in (Topic, Passage, Question, Tutor, StudyGroup, Package):
            for obj in model.objects.all():
                obj.full_clean()
        for question in Question.objects.filter(kind=Question.Kind.CHOICE):
            self.assertEqual(question.options.count(), 5, question.code)

    def test_if_empty_never_overwrites_admin_edits(self):
        self.load()
        Tutor.objects.filter(code="aibek").update(name="Изменено в админке")
        call_command("load_demo_data", "--if-empty", stdout=StringIO())
        self.assertEqual(Tutor.objects.get(code="aibek").name, "Изменено в админке")

    def test_if_empty_fills_a_new_database(self):
        call_command("load_demo_data", "--if-empty", stdout=StringIO())
        self.assertEqual(Question.objects.count(), 17)

    def test_prices_match_the_website(self):
        self.load()
        self.assertEqual(StudyGroup.objects.get(code="math-regions").monthly_price, 1500)
        self.assertEqual(StudyGroup.objects.get(code="math-l3").monthly_price, 3000)
        self.assertEqual(Tutor.objects.get(code="nurlan").hourly_rate, 800)
        self.assertEqual(Package.objects.get(code="group").price, 2500)


class AdminPagesTests(TestCase):
    """Every catalog page in the admin opens, and the answer rules work in the form."""

    def setUp(self):
        call_command("load_demo_data", stdout=StringIO())
        admin = User.objects.create_superuser(username="boss", password="test-pass-123")
        self.client.force_login(admin)

    def test_list_add_and_edit_pages_open(self):
        for model in (Topic, Passage, Question, Tutor, StudyGroup, Package):
            name = model._meta.model_name
            obj = model.objects.first()
            for url in (
                reverse(f"admin:catalog_{name}_changelist"),
                reverse(f"admin:catalog_{name}_add"),
                reverse(f"admin:catalog_{name}_change", args=[obj.pk]),
            ):
                with self.subTest(url=url):
                    self.assertEqual(self.client.get(url).status_code, 200)

    def question_form(self, kind, options):
        topic = Topic.objects.get(code="math-equations")
        data = {
            "code": "q99",
            "topic": topic.pk,
            "kind": kind,
            "prompt_ky": "2x = 10",
            "prompt_ru": "2x = 10",
            "correct": 0,
            "explanation_ky": "x = 5",
            "explanation_ru": "x = 5",
            "is_published": "on",
            "options-TOTAL_FORMS": str(len(options)),
            "options-INITIAL_FORMS": "0",
            "options-MIN_NUM_FORMS": "0",
            "options-MAX_NUM_FORMS": "5",
        }
        for i, position in enumerate(options):
            data[f"options-{i}-position"] = str(position)
            data[f"options-{i}-text_ky"] = str(position + 5)
            data[f"options-{i}-text_ru"] = str(position + 5)
        return data

    def test_choice_question_with_five_answers_is_saved(self):
        url = reverse("admin:catalog_question_add")
        response = self.client.post(url, self.question_form("choice", [0, 1, 2, 3, 4]))
        self.assertEqual(response.status_code, 302)
        self.assertEqual(Question.objects.get(code="q99").options.count(), 5)

    def test_choice_question_with_four_answers_is_refused(self):
        url = reverse("admin:catalog_question_add")
        response = self.client.post(url, self.question_form("choice", [0, 1, 2, 3]))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Нужно ровно 5 вариантов")
        self.assertFalse(Question.objects.filter(code="q99").exists())


class ContentApiTests(TestCase):
    """GET /api/content/ gives the website exactly the shapes it already uses."""

    def setUp(self):
        call_command("load_demo_data", stdout=StringIO())

    def get(self, **headers):
        response = self.client.get(reverse("content"), headers=headers)
        self.assertEqual(response.status_code, 200)
        return response

    def assert_matches_website_data(self, api_items, website_items):
        api_by_id = {item["id"]: item for item in api_items}
        self.assertEqual(set(api_by_id), {item["id"] for item in website_items})
        for expected in website_items:
            actual = api_by_id[expected["id"]]
            for key, value in expected.items():
                with self.subTest(id=expected["id"], field=key):
                    self.assertEqual(actual[key], value)

    def test_round_trip_matches_the_website_mock_data(self):
        """Demo data in → API out: same values as frontend/src/data (via demo_data.json)."""
        data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
        content = self.get().json()
        for name in ("questions", "passages", "tutors", "groups", "packages"):
            self.assert_matches_website_data(content[name], data[name])
        self.assertEqual(content["diagnosticQuestionIds"], data["diagnostic_question_ids"])

    def test_keeps_the_website_order(self):
        data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
        content = self.get().json()
        for name in ("tutors", "packages", "groups"):
            with self.subTest(name=name):
                self.assertEqual(
                    [item["id"] for item in content[name]], [item["id"] for item in data[name]]
                )

    def test_includes_prices_from_the_admin(self):
        content = self.get().json()
        groups = {g["id"]: g for g in content["groups"]}
        tutors = {t["id"]: t for t in content["tutors"]}
        self.assertEqual(groups["math-regions"]["monthlyPrice"], 1500)
        self.assertEqual(tutors["timur"]["hourlyRate"], 500)

    def test_hides_unpublished_and_inactive_items(self):
        Question.objects.filter(code="q01").update(is_published=False)
        Tutor.objects.filter(code="nurlan").update(is_active=False)
        Package.objects.filter(code="pass").update(is_active=False)
        content = self.get().json()
        self.assertNotIn("q01", [q["id"] for q in content["questions"]])
        self.assertNotIn("q01", content["diagnosticQuestionIds"])
        self.assertNotIn("nurlan", [t["id"] for t in content["tutors"]])
        # Nurlan's group disappears with him, so no group points to a missing tutor.
        self.assertNotIn("math-l3", [g["id"] for g in content["groups"]])
        self.assertNotIn("pass", [p["id"] for p in content["packages"]])

    def test_does_few_database_queries(self):
        # A fixed number, no matter how many questions there are.
        with self.assertNumQueries(7):
            self.get()

    def test_website_on_localhost_may_read_it(self):
        response = self.get(origin="http://localhost:5173")
        self.assertEqual(response["Access-Control-Allow-Origin"], "http://localhost:5173")

    def test_unknown_website_may_not_read_it(self):
        response = self.get(origin="https://evil.example")
        self.assertNotIn("Access-Control-Allow-Origin", response)

    def test_only_get_is_allowed(self):
        self.assertEqual(self.client.post(reverse("content")).status_code, 405)
