"""The score model: turns a student's answers into a predicted ORT score.

This is a Python copy of the website's `frontend/src/lib/scoring.ts`. The SERVER is the one
that counts the score that gets saved, so a student can't send a fake "245" from the browser.
If you change a number here, change it in scoring.ts too (a test checks one known example).

It is NOT the official ORT scaling — a rough estimate:
1. Percent correct per section.
2. Weighted by how many questions each section has on the real main test (math 60, others 30).
3. Mapped onto 40–245 with a curve: score = MIN + SPAN × percent^CURVE.
4. Shown as a range (± MARGIN), because a short test is a small sample.
"""

import math
from dataclasses import dataclass

from catalog.models import MAIN_TEST_MAX_SCORE, Section

MIN_SCALED = 40
SPAN = 195
CURVE = 1.5
MARGIN = 12

# How many questions each section has on the real ORT main test.
SECTION_WEIGHTS = {
    Section.MATH: 60,
    Section.ANALOGIES: 30,
    Section.READING: 30,
    Section.GRAMMAR: 30,
}


def js_round(x: float) -> int:
    """Round like JavaScript's Math.round (2.5 → 3). Python's round(2.5) gives 2."""
    return math.floor(x + 0.5)


@dataclass
class Score:
    correct: int
    total: int
    sections: dict  # {"math": 58, ...}: percent correct per section
    point: int
    low: int
    high: int
    weak_topics: list  # up to 3 topic codes, weakest first


def score_answers(questions, answers) -> Score:
    """questions: catalog Question objects (with .topic); answers: chosen index or None for each."""
    is_correct = [a == q.correct for q, a in zip(questions, answers, strict=True)]

    sections = {}
    weighted = 0.0
    for section, weight in SECTION_WEIGHTS.items():
        marks = [
            ok for q, ok in zip(questions, is_correct, strict=True) if q.topic.section == section
        ]
        right = sum(marks)
        sections[section.value] = js_round(right / len(marks) * 100) if marks else 0
        weighted += (right / len(marks) if marks else 0) * weight
    weighted /= sum(SECTION_WEIGHTS.values())

    point = min(MAIN_TEST_MAX_SCORE, js_round(MIN_SCALED + SPAN * weighted**CURVE))

    # Weak topics: lowest share of right answers first; on a tie, the heavier section first.
    stats = {}  # topic code → [right, total, weight]; keeps the order topics first appear in
    for q, ok in zip(questions, is_correct, strict=True):
        stat = stats.setdefault(q.topic.code, [0, 0, SECTION_WEIGHTS.get(q.topic.section, 0)])
        stat[0] += ok
        stat[1] += 1
    weak = sorted(
        (code for code, (right, total, _) in stats.items() if right < total),
        key=lambda code: (stats[code][0] / stats[code][1], -stats[code][2]),
    )[:3]

    return Score(
        correct=sum(is_correct),
        total=len(questions),
        sections=sections,
        point=point,
        low=max(MIN_SCALED, min(MAIN_TEST_MAX_SCORE, point - MARGIN)),
        high=max(MIN_SCALED, min(MAIN_TEST_MAX_SCORE, point + MARGIN)),
        weak_topics=weak,
    )
