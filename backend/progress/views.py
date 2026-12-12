"""Results API: save a finished test, and read a student's progress.

POST /api/results/          a logged-in student saves a finished test
GET  /api/progress/         the logged-in student's own progress
GET  /api/progress/<id>/    one student's progress (themself, their parent, or the team)
"""

from datetime import timedelta

from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_POST

from accounts.models import User
from accounts.permissions import can_view_student
from accounts.views import errors, read_json
from catalog.models import Question

from .models import TestResult
from .scoring import score_answers

MAX_QUESTIONS = 150  # a full ORT main test
MAX_DURATION_SEC = 4 * 60 * 60


def result_json(r: TestResult) -> dict:
    return {
        "id": r.pk,
        "kind": r.kind,
        "date": timezone.localdate(r.finished_at).isoformat(),
        "startedAt": r.started_at.isoformat(),
        "finishedAt": r.finished_at.isoformat(),
        "durationSec": r.duration_sec,
        "score": r.score,
        "low": r.score_low,
        "high": r.score_high,
        "correct": r.correct_count,
        "total": r.total,
        "sections": r.sections,
        "weakTopics": r.weak_topics,
        # Lets the results page show every question again, also on another phone.
        "questionIds": [a["q"] for a in r.answers],
        "answers": [a["choice"] for a in r.answers],
    }


def progress_json(student: User) -> dict:
    profile = getattr(student, "student_profile", None)
    return {
        "student": {
            "id": student.pk,
            "name": student.get_full_name(),
            "grade": profile.grade if profile else None,
            "region": profile.region if profile else None,
            "testLanguage": profile.test_language if profile else None,
            "targetScore": profile.target_score if profile else None,
        },
        "results": [result_json(r) for r in student.test_results.all()],
    }


def check_test(data) -> tuple[list | None, dict]:
    """Checks the questions and answers sent by the browser. Returns (questions, errors)."""
    ids, answers = data.get("questionIds"), data.get("answers")
    if (
        not isinstance(ids, list)
        or not 0 < len(ids) <= MAX_QUESTIONS
        or not all(isinstance(i, str) for i in ids)
        or len(set(ids)) != len(ids)
    ):
        return None, {"questionIds": "invalid"}
    if not isinstance(answers, list) or len(answers) != len(ids):
        return None, {"answers": "invalid"}

    by_code = {
        q.code: q
        for q in Question.objects.filter(code__in=ids, is_published=True).select_related("topic")
    }
    if len(by_code) != len(ids):
        # A question was removed or hidden in the admin while the student was taking the test.
        return None, {"questionIds": "unknown_question"}
    questions = [by_code[i] for i in ids]

    for q, a in zip(questions, answers, strict=True):
        last_option = 3 if q.kind == Question.Kind.COMPARISON else 4
        # bool is a kind of int in Python, so True/False must be refused separately.
        if a is not None and (
            isinstance(a, bool) or not isinstance(a, int) or not 0 <= a <= last_option
        ):
            return None, {"answers": "invalid"}
    return questions, {}


@require_POST
@never_cache
def save_result(request):
    """POST /api/results/ — {kind, questionIds, answers, startedAt, durationSec}."""
    user = request.user
    if not user.is_authenticated:
        return errors(status=401, form="login_required")
    if user.role != User.Role.STUDENT:
        return errors(status=403, form="students_only")

    data = read_json(request)
    if data.get("kind", TestResult.Kind.DIAGNOSTIC) not in TestResult.Kind.values:
        return errors(kind="invalid")
    started_at = (
        parse_datetime(data["startedAt"]) if isinstance(data.get("startedAt"), str) else None
    )
    now = timezone.now()
    if (
        started_at is None
        or timezone.is_naive(started_at)
        or not now - timedelta(days=30) < started_at <= now + timedelta(minutes=5)
    ):
        return errors(startedAt="invalid")
    duration = data.get("durationSec", 0)
    if isinstance(duration, bool) or not isinstance(duration, int) or duration < 0:
        return errors(durationSec="invalid")
    questions, found = check_test(data)
    if found:
        return errors(**found)

    # Sent twice (e.g. the connection dropped after saving)? Answer with the saved copy.
    existing = TestResult.objects.filter(student=user, started_at=started_at).first()
    if existing:
        return JsonResponse({"result": result_json(existing)})

    score = score_answers(questions, data["answers"])
    try:
        with transaction.atomic():
            result = TestResult.objects.create(
                student=user,
                kind=data.get("kind", TestResult.Kind.DIAGNOSTIC),
                started_at=started_at,
                duration_sec=min(duration, MAX_DURATION_SEC),
                answers=[
                    {"q": q.code, "choice": a}
                    for q, a in zip(questions, data["answers"], strict=True)
                ],
                score=score.point,
                score_low=score.low,
                score_high=score.high,
                correct_count=score.correct,
                total=score.total,
                sections=score.sections,
                weak_topics=score.weak_topics,
            )
    except IntegrityError:
        # Two copies arrived at the same moment: the other one was saved first.
        result = TestResult.objects.get(student=user, started_at=started_at)
        return JsonResponse({"result": result_json(result)})
    return JsonResponse({"result": result_json(result)}, status=201)


@require_GET
@never_cache
def progress(request, student_id=None):
    """GET /api/progress/ (yourself) or /api/progress/<id>/ (a child, for a parent)."""
    viewer = request.user
    if not viewer.is_authenticated:
        return errors(status=401, form="login_required")
    if student_id is None:
        student = viewer
    else:
        student = User.objects.filter(pk=student_id).select_related("student_profile").first()
    # "Not found" and "not yours" look the same, so nobody can guess which ids exist.
    if student is None or not can_view_student(viewer, student):
        return errors(status=404, form="not_found")
    return JsonResponse(progress_json(student), json_dumps_params={"ensure_ascii": False})
