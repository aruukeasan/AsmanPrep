"""Saved test results: every finished diagnostic (later also mock tests) of every student."""

from django.conf import settings
from django.db import models


class TestResult(models.Model):
    """One finished test of one student. The score is counted by the server (see scoring.py)."""

    class Kind(models.TextChoices):
        DIAGNOSTIC = "diagnostic", "Диагностика"

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="test_results",
        limit_choices_to={"role": "student"},
        verbose_name="ученик",
    )
    kind = models.CharField("тест", max_length=20, choices=Kind.choices, default=Kind.DIAGNOSTIC)
    started_at = models.DateTimeField("начат")
    finished_at = models.DateTimeField("сдан", auto_now_add=True)
    duration_sec = models.PositiveIntegerField("время, сек", default=0)
    # Which questions, in order, and what the student chose: [{"q": "q01", "choice": 2}, ...]
    # choice is 0–4 (А–Д) or null if skipped.
    answers = models.JSONField("ответы", default=list)
    score = models.PositiveSmallIntegerField("балл (оценка)")
    score_low = models.PositiveSmallIntegerField("диапазон от")
    score_high = models.PositiveSmallIntegerField("диапазон до")
    correct_count = models.PositiveSmallIntegerField("верных ответов")
    total = models.PositiveSmallIntegerField("всего вопросов")
    sections = models.JSONField("% по разделам", default=dict)
    weak_topics = models.JSONField("слабые темы", default=list)

    class Meta:
        verbose_name = "результат теста"
        verbose_name_plural = "результаты тестов"
        ordering = ["finished_at", "pk"]
        constraints = [
            # The browser may send the same test twice (bad connection): keep one copy.
            models.UniqueConstraint(fields=["student", "started_at"], name="one_result_per_test")
        ]

    def __str__(self):
        return f"{self.student} — {self.get_kind_display()} {self.score}"
