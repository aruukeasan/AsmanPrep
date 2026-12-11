"""`python manage.py load_demo_data`: fill the database with the website's demo content.

The data in `catalog/demo_data.json` is the same as the mock data in `frontend/src/data`.
Safe to run again: objects are matched by their code and updated, nothing is duplicated.
With --if-empty it does nothing when there are already questions (used on every deploy, so the
demo content fills a new database once and never overwrites what was edited in the admin).
"""

import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from catalog.models import (
    AnswerOption,
    Package,
    PackageFeature,
    Passage,
    Question,
    StudyGroup,
    Topic,
    Tutor,
)

DATA_FILE = Path(__file__).resolve().parents[2] / "demo_data.json"

# Prices that the website keeps in frontend/src/config.ts.
HOURLY_RATES = {"nurlan": 800, "aibek": 700, "aizada": 600, "begimai": 550, "timur": 500}
GROUP_PRICE_BY_LEVEL = {1: 2000, 2: 2500, 3: 3000}
GROUP_REGIONS_PRICE = 1500


def pair(value, name):
    """{"ky": "...", "ru": "..."} → {"name_ky": "...", "name_ru": "..."}"""
    value = value or {"ky": "", "ru": ""}
    return {f"{name}_ky": value["ky"], f"{name}_ru": value["ru"]}


class Command(BaseCommand):
    help = "Загрузить демо-данные сайта (вопросы, тьюторы, группы, пакеты) в базу."

    def add_arguments(self, parser):
        parser.add_argument(
            "--if-empty",
            action="store_true",
            help="Загрузить, только если в базе ещё нет вопросов.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if options["if_empty"] and Question.objects.exists():
            self.stdout.write("В базе уже есть вопросы: демо-данные не загружаю.")
            return
        data = json.loads(DATA_FILE.read_text(encoding="utf-8"))

        topics = {}
        for i, t in enumerate(data["topics"]):
            topics[t["id"]], _ = Topic.objects.update_or_create(
                code=t["id"],
                defaults={"section": t["section"], "order": i, **pair(t["name"], "name")},
            )

        passages = {}
        for p in data["passages"]:
            passages[p["id"]], _ = Passage.objects.update_or_create(
                code=p["id"], defaults={**pair(p["title"], "title"), **pair(p["text"], "text")}
            )

        diagnostic = {code: i + 1 for i, code in enumerate(data["diagnostic_question_ids"])}
        # Clear old diagnostic numbers first, so renumbering never hits the "unique" rule.
        Question.objects.update(diagnostic_order=None)
        for q in data["questions"]:
            question, _ = Question.objects.update_or_create(
                code=q["id"],
                defaults={
                    "topic": topics[q["topic"]],
                    "kind": q["type"],
                    "passage": passages.get(q.get("passageId")),
                    "correct": q["correct"],
                    "diagnostic_order": diagnostic.get(q["id"]),
                    **pair(q["prompt"], "prompt"),
                    **pair(q.get("columnA"), "column_a"),
                    **pair(q.get("columnB"), "column_b"),
                    **pair(q["explanation"], "explanation"),
                },
            )
            question.options.all().delete()
            AnswerOption.objects.bulk_create(
                AnswerOption(question=question, position=i, **pair(o, "text"))
                for i, o in enumerate(q.get("options", []))
            )

        tutors = {}
        for i, t in enumerate(data["tutors"]):
            tutors[t["id"]], _ = Tutor.objects.update_or_create(
                code=t["id"],
                defaults={
                    "order": i,
                    "name": t["name"],
                    "initials": t["initials"],
                    "avatar_class": t["avatarClass"],
                    "ort_score": t["ortScore"],
                    "ort_year": t["ortYear"],
                    "subjects": t["subjects"],
                    "languages": t["languages"],
                    "hourly_rate": HOURLY_RATES.get(t["id"]),
                    "rating": t["rating"],
                    "reviews": t["reviews"],
                    "students_taught": t["studentsTaught"],
                    "avg_gain": t["avgGain"],
                    **pair(t["university"], "university"),
                    **pair(t["city"], "city"),
                    **pair(t["headline"], "headline"),
                    **pair(t["bio"], "bio"),
                },
            )

        for g in data["groups"]:
            regions = g.get("regions", False)
            StudyGroup.objects.update_or_create(
                code=g["id"],
                defaults={
                    "subject": g["subject"],
                    "level": g["level"],
                    "tutor": tutors[g["tutorId"]],
                    "language": g["language"],
                    "days": g["days"],
                    "time": g["time"],
                    "capacity": g["capacity"],
                    "seats_left": g["seatsLeft"],
                    "target_min": g["targetRange"][0],
                    "target_max": g["targetRange"][1],
                    "is_regions": regions,
                    "monthly_price": (
                        GROUP_REGIONS_PRICE if regions else GROUP_PRICE_BY_LEVEL[g["level"]]
                    ),
                    "start_date": g["startDate"],
                },
            )

        for i, p in enumerate(data["packages"]):
            package, _ = Package.objects.update_or_create(
                code=p["id"],
                defaults={
                    "price": p["price"],
                    "price_max": p.get("priceMax"),
                    "unit": p["unit"],
                    "includes_lessons": p["includesLessons"],
                    "popular": p.get("popular", False),
                    "installments": p.get("installments", False),
                    "order": i,
                    **pair(p["name"], "name"),
                    **pair(p["description"], "description"),
                },
            )
            package.features.all().delete()
            PackageFeature.objects.bulk_create(
                PackageFeature(package=package, order=j, **pair(f, "text"))
                for j, f in enumerate(p["features"])
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Готово. Темы: {Topic.objects.count()}, вопросы: {Question.objects.count()}, "
                f"тьюторы: {Tutor.objects.count()}, группы: {StudyGroup.objects.count()}, "
                f"пакеты: {Package.objects.count()}."
            )
        )
