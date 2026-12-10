"""Admin pages for the catalog. Kyrgyz and Russian fields sit side by side on one row."""

from django import forms
from django.contrib import admin
from django.core.exceptions import ValidationError

from .models import (
    AnswerOption,
    Language,
    Package,
    PackageFeature,
    Passage,
    Question,
    StudyGroup,
    Subject,
    Topic,
    Tutor,
    Weekday,
)


def checkboxes(label, choices):
    """A list stored as JSON (like ["mon", "wed"]) but edited as checkboxes."""
    return forms.MultipleChoiceField(
        label=label, choices=choices, widget=forms.CheckboxSelectMultiple
    )


# ───────────── Questions ─────────────


@admin.register(Topic)
class TopicAdmin(admin.ModelAdmin):
    list_display = ("name_ru", "name_ky", "section", "code", "question_count", "order")
    list_editable = ("order",)
    list_filter = ("section",)
    search_fields = ("code", "name_ru", "name_ky")

    @admin.display(description="вопросов")
    def question_count(self, obj):
        return obj.questions.count()


@admin.register(Passage)
class PassageAdmin(admin.ModelAdmin):
    list_display = ("title_ru", "title_ky", "code")
    search_fields = ("code", "title_ru", "title_ky", "text_ru", "text_ky")
    fields = ("code", ("title_ky", "title_ru"), ("text_ky", "text_ru"))


class AnswerOptionFormSet(forms.BaseInlineFormSet):
    """A "choice" question needs exactly the five answers А–Д; a comparison needs none."""

    def clean(self):
        super().clean()
        if any(self.errors):
            return
        letters = [
            form.cleaned_data["position"]
            for form in self.forms
            if form.cleaned_data and not form.cleaned_data.get("DELETE")
        ]
        if self.instance.kind == Question.Kind.COMPARISON:
            if letters:
                raise ValidationError(
                    "У сравнения величин свои 4 стандартных ответа: удалите варианты ниже."
                )
        elif sorted(letters) != [0, 1, 2, 3, 4]:
            raise ValidationError("Нужно ровно 5 вариантов ответа, по одному на каждую букву А–Д.")


class AnswerOptionInline(admin.TabularInline):
    model = AnswerOption
    formset = AnswerOptionFormSet
    max_num = 5

    def get_extra(self, request, obj=None, **kwargs):
        # A new question starts with five empty rows for А–Д.
        return 5 if obj is None else 0


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = (
        "code",
        "short_prompt",
        "section_name",
        "topic",
        "kind",
        "diagnostic_order",
        "is_published",
    )
    list_filter = ("topic__section", "topic", "kind", "is_published")
    list_select_related = ("topic",)
    search_fields = ("code", "prompt_ru", "prompt_ky")
    autocomplete_fields = ("topic",)
    inlines = [AnswerOptionInline]
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (None, {"fields": ("code", "topic", "kind", "passage")}),
        ("Вопрос", {"fields": (("prompt_ky", "prompt_ru"),)}),
        (
            "Колонки (только для сравнения величин)",
            {"fields": (("column_a_ky", "column_a_ru"), ("column_b_ky", "column_b_ru"))},
        ),
        ("Ответ и разбор", {"fields": ("correct", ("explanation_ky", "explanation_ru"))}),
        (
            "Публикация",
            {"fields": ("is_published", "diagnostic_order", ("created_at", "updated_at"))},
        ),
    )

    @admin.display(description="вопрос")
    def short_prompt(self, obj):
        return obj.prompt_ru[:70]

    @admin.display(description="раздел", ordering="topic__section")
    def section_name(self, obj):
        return obj.topic.get_section_display()


# ───────────── Tutors and groups ─────────────


class TutorForm(forms.ModelForm):
    subjects = checkboxes("предметы", Subject.choices)
    languages = checkboxes("языки преподавания", Language.choices)

    class Meta:
        model = Tutor
        fields = ("subjects", "languages")


@admin.register(Tutor)
class TutorAdmin(admin.ModelAdmin):
    form = TutorForm
    list_display = (
        "name",
        "ort_score",
        "subject_names",
        "rating",
        "hourly_rate",
        "order",
        "is_active",
    )
    list_editable = ("order",)
    list_filter = ("is_active",)
    search_fields = ("name", "code", "city_ru", "city_ky")
    fieldsets = (
        (None, {"fields": ("code", "name", "user", "order", "is_active")}),
        ("Аватар", {"fields": (("initials", "avatar_class"),)}),
        (
            "ОРТ и учёба",
            {"fields": (("ort_score", "ort_year"), ("university_ky", "university_ru"))},
        ),
        ("Город", {"fields": (("city_ky", "city_ru"),)}),
        ("Что преподаёт", {"fields": ("subjects", "languages", "hourly_rate")}),
        ("Показатели", {"fields": (("rating", "reviews"), ("students_taught", "avg_gain"))}),
        ("О себе", {"fields": (("headline_ky", "headline_ru"), ("bio_ky", "bio_ru"))}),
    )

    @admin.display(description="предметы")
    def subject_names(self, obj):
        labels = dict(Subject.choices)
        return ", ".join(labels.get(s, s) for s in obj.subjects)


class StudyGroupForm(forms.ModelForm):
    days = checkboxes("дни занятий", Weekday.choices)

    class Meta:
        model = StudyGroup
        fields = ("days",)


@admin.register(StudyGroup)
class StudyGroupAdmin(admin.ModelAdmin):
    form = StudyGroupForm
    list_display = (
        "code",
        "subject",
        "level",
        "tutor",
        "language",
        "schedule",
        "seats_left",
        "capacity",
        "monthly_price",
        "is_active",
    )
    list_filter = ("subject", "level", "language", "is_regions", "is_active")
    list_select_related = ("tutor",)
    search_fields = ("code", "tutor__name")
    autocomplete_fields = ("tutor",)
    fieldsets = (
        (None, {"fields": ("code", ("subject", "level"), "tutor", "language", "is_active")}),
        ("Расписание", {"fields": ("days", "time", "start_date")}),
        ("Места", {"fields": (("capacity", "seats_left"),)}),
        ("Для кого", {"fields": (("target_min", "target_max"), "is_regions")}),
        ("Цена", {"fields": ("monthly_price",)}),
    )

    @admin.display(description="расписание")
    def schedule(self, obj):
        labels = dict(Weekday.choices)
        days = ", ".join(labels.get(d, d) for d in obj.days)
        return f"{days} {obj.time:%H:%M}"


# ───────────── Packages ─────────────


class PackageFeatureInline(admin.TabularInline):
    model = PackageFeature
    extra = 1


@admin.register(Package)
class PackageAdmin(admin.ModelAdmin):
    list_display = (
        "name_ru",
        "code",
        "price",
        "price_max",
        "unit",
        "popular",
        "order",
        "is_active",
    )
    list_editable = ("order",)
    list_filter = ("unit", "is_active")
    search_fields = ("code", "name_ru", "name_ky")
    inlines = [PackageFeatureInline]
    fieldsets = (
        (None, {"fields": ("code", "order", "is_active")}),
        ("Название", {"fields": (("name_ky", "name_ru"), ("description_ky", "description_ru"))}),
        ("Цена", {"fields": (("price", "price_max"), "unit", "installments")}),
        ("Метки", {"fields": ("includes_lessons", "popular")}),
    )
