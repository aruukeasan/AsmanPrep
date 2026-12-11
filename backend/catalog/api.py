"""Turn database rows into the JSON shapes the website uses (see frontend/src/data/types.ts).

Each function takes one object and returns a plain dict. Field names are camelCase because
that is what the TypeScript code expects. Bilingual texts become {"ky": ..., "ru": ...}.
"""

from .models import Package, Passage, Question, StudyGroup, Tutor


def localized(obj, name):
    """obj.name_ky + obj.name_ru → {"ky": ..., "ru": ...}"""
    return {"ky": getattr(obj, f"{name}_ky"), "ru": getattr(obj, f"{name}_ru")}


def question_json(q: Question):
    data = {
        "id": q.code,
        "section": q.topic.section,
        "topic": q.topic.code,
        "type": q.kind,
        "prompt": localized(q, "prompt"),
        "correct": q.correct,
        "explanation": localized(q, "explanation"),
    }
    if q.passage_id:
        data["passageId"] = q.passage.code
    if q.kind == Question.Kind.COMPARISON:
        data["columnA"] = localized(q, "column_a")
        data["columnB"] = localized(q, "column_b")
    else:
        data["options"] = [localized(o, "text") for o in q.options.all()]
    return data


def passage_json(p: Passage):
    return {"id": p.code, "title": localized(p, "title"), "text": localized(p, "text")}


def tutor_json(t: Tutor):
    data = {
        "id": t.code,
        "name": t.name,
        "initials": t.initials,
        "avatarClass": t.avatar_class,
        "ortScore": t.ort_score,
        "ortYear": t.ort_year,
        "university": localized(t, "university"),
        "city": localized(t, "city"),
        "subjects": t.subjects,
        "languages": t.languages,
        "rating": float(t.rating),
        "reviews": t.reviews,
        "studentsTaught": t.students_taught,
        "avgGain": t.avg_gain,
        "headline": localized(t, "headline"),
        "bio": localized(t, "bio"),
    }
    if t.hourly_rate is not None:
        data["hourlyRate"] = t.hourly_rate
    return data


def group_json(g: StudyGroup):
    return {
        "id": g.code,
        "subject": g.subject,
        "level": g.level,
        "tutorId": g.tutor.code,
        "language": g.language,
        "days": g.days,
        "time": g.time.strftime("%H:%M"),
        "capacity": g.capacity,
        "seatsLeft": g.seats_left,
        "targetRange": [g.target_min, g.target_max],
        "regions": g.is_regions,
        "startDate": g.start_date.isoformat(),
        "monthlyPrice": g.monthly_price,
    }


def package_json(p: Package):
    data = {
        "id": p.code,
        "price": p.price,
        "unit": p.unit,
        "name": localized(p, "name"),
        "description": localized(p, "description"),
        "features": [localized(f, "text") for f in p.features.all()],
        "popular": p.popular,
        "installments": p.installments,
        "includesLessons": p.includes_lessons,
    }
    if p.price_max is not None:
        data["priceMax"] = p.price_max
    return data


def site_content():
    """Everything the website shows from the catalog, in one dict."""
    questions = list(
        Question.objects.filter(is_published=True)
        .select_related("topic", "passage")
        .prefetch_related("options")
        .order_by("code")
    )
    diagnostic = sorted(
        (q for q in questions if q.diagnostic_order is not None),
        key=lambda q: q.diagnostic_order,
    )
    tutors = list(Tutor.objects.filter(is_active=True))
    groups = StudyGroup.objects.filter(is_active=True, tutor__is_active=True).select_related(
        "tutor"
    )
    packages = Package.objects.filter(is_active=True).prefetch_related("features")
    used_passages = {q.passage_id for q in questions if q.passage_id}
    return {
        "questions": [question_json(q) for q in questions],
        "diagnosticQuestionIds": [q.code for q in diagnostic],
        "passages": [passage_json(p) for p in Passage.objects.filter(pk__in=used_passages)],
        "tutors": [tutor_json(t) for t in tutors],
        "groups": [group_json(g) for g in groups],
        "packages": [package_json(p) for p in packages],
    }
