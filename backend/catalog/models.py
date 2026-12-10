"""The content of the platform: test questions, tutors, study groups and packages.

Texts that students see are stored twice: `_ky` (Kyrgyz, the main language) and `_ru` (Russian).
Each object also has a `code` (like "q01" or "math-l1"): a short, stable name the website uses
to refer to it, which does not change when the text is edited.
"""

from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

MAIN_TEST_MAX_SCORE = 245
OPTION_LABELS = ["А", "Б", "В", "Г", "Д"]


class Section(models.TextChoices):
    """The four sections of the ORT main test."""

    MATH = "math", "Математика"
    ANALOGIES = "analogies", "Аналогии и дополнение предложений"
    READING = "reading", "Чтение и понимание"
    GRAMMAR = "grammar", "Практическая грамматика"


class Subject(models.TextChoices):
    MATH = "math", "Математика"
    KYRGYZ = "kyrgyz", "Кыргызский язык"
    RUSSIAN = "russian", "Русский язык"
    ENGLISH = "english", "Английский язык"


class Language(models.TextChoices):
    KYRGYZ = "ky", "Кыргызский"
    RUSSIAN = "ru", "Русский"


class Weekday(models.TextChoices):
    MON = "mon", "Пн"
    TUE = "tue", "Вт"
    WED = "wed", "Ср"
    THU = "thu", "Чт"
    FRI = "fri", "Пт"
    SAT = "sat", "Сб"
    SUN = "sun", "Вс"


def code_field():
    return models.SlugField(
        "код",
        max_length=40,
        unique=True,
        help_text="Короткое имя латиницей, которое использует сайт, например q01 или math-l1. "
        "Не меняйте его после запуска.",
    )


def score_field(name):
    return models.PositiveSmallIntegerField(
        name, validators=[MaxValueValidator(MAIN_TEST_MAX_SCORE)]
    )


# ───────────── Questions ─────────────


class Topic(models.Model):
    """A topic inside a section, e.g. "Fractions" in Math. Used to find a student's weak topics."""

    code = code_field()
    section = models.CharField("раздел", max_length=20, choices=Section.choices)
    name_ky = models.CharField("название (кырг.)", max_length=200)
    name_ru = models.CharField("название (рус.)", max_length=200)
    order = models.PositiveSmallIntegerField("порядок", default=0)

    class Meta:
        verbose_name = "тема"
        verbose_name_plural = "темы"
        ordering = ["order", "code"]

    def __str__(self):
        return f"{self.get_section_display()}: {self.name_ru}"


class Passage(models.Model):
    """A reading text shared by several reading-comprehension questions."""

    code = code_field()
    title_ky = models.CharField("заголовок (кырг.)", max_length=200)
    title_ru = models.CharField("заголовок (рус.)", max_length=200)
    text_ky = models.TextField("текст (кырг.)")
    text_ru = models.TextField("текст (рус.)")

    class Meta:
        verbose_name = "текст для чтения"
        verbose_name_plural = "тексты для чтения"
        ordering = ["code"]

    def __str__(self):
        return self.title_ru


class Question(models.Model):
    """An ORIGINAL practice question in the ORT format (never copied from real tests)."""

    class Kind(models.TextChoices):
        COMPARISON = "comparison", "Сравнение величин (4 стандартных ответа)"
        CHOICE = "choice", "Выбор из 5 вариантов (А–Д)"

    code = code_field()
    topic = models.ForeignKey(
        Topic, on_delete=models.PROTECT, related_name="questions", verbose_name="тема"
    )
    kind = models.CharField("тип", max_length=20, choices=Kind.choices, default=Kind.CHOICE)
    passage = models.ForeignKey(
        Passage,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="questions",
        verbose_name="текст для чтения",
        help_text="Только для вопросов по чтению.",
    )
    prompt_ky = models.TextField("вопрос (кырг.)")
    prompt_ru = models.TextField("вопрос (рус.)")
    column_a_ky = models.CharField("колонка А (кырг.)", max_length=300, blank=True)
    column_a_ru = models.CharField("колонка А (рус.)", max_length=300, blank=True)
    column_b_ky = models.CharField("колонка Б (кырг.)", max_length=300, blank=True)
    column_b_ru = models.CharField("колонка Б (рус.)", max_length=300, blank=True)
    correct = models.PositiveSmallIntegerField(
        "правильный ответ",
        choices=list(enumerate(OPTION_LABELS)),
        help_text="Для сравнения: А — больше в колонке А, Б — больше в колонке Б, "
        "В — равны, Г — информации недостаточно.",
    )
    explanation_ky = models.TextField("разбор (кырг.)")
    explanation_ru = models.TextField("разбор (рус.)")
    diagnostic_order = models.PositiveSmallIntegerField(
        "номер в диагностике",
        null=True,
        blank=True,
        unique=True,
        help_text="Заполните, чтобы вопрос попал в бесплатный диагностический тест. "
        "Пусто — вопрос только для практики.",
    )
    is_published = models.BooleanField("опубликован", default=True)
    created_at = models.DateTimeField("создан", auto_now_add=True)
    updated_at = models.DateTimeField("изменён", auto_now=True)

    class Meta:
        verbose_name = "вопрос"
        verbose_name_plural = "вопросы"
        ordering = ["code"]

    def __str__(self):
        return f"{self.code}: {self.prompt_ru[:60]}"

    @property
    def section(self):
        return self.topic.section if self.topic_id else None

    def clean(self):
        errors = {}
        if self.kind == self.Kind.COMPARISON:
            for field in ("column_a_ky", "column_a_ru", "column_b_ky", "column_b_ru"):
                if not getattr(self, field).strip():
                    errors[field] = "Для сравнения величин заполните обе колонки на обоих языках."
            if self.correct is not None and self.correct > 3:
                errors["correct"] = "У сравнения величин только 4 ответа: А, Б, В или Г."
        if self.passage_id and self.section != Section.READING:
            errors["passage"] = "Текст для чтения можно прикрепить только к вопросу по чтению."
        if errors:
            raise ValidationError(errors)


class AnswerOption(models.Model):
    """One of the five answers (А–Д) of a "choice" question."""

    question = models.ForeignKey(
        Question, on_delete=models.CASCADE, related_name="options", verbose_name="вопрос"
    )
    position = models.PositiveSmallIntegerField("буква", choices=list(enumerate(OPTION_LABELS)))
    text_ky = models.CharField("ответ (кырг.)", max_length=300)
    text_ru = models.CharField("ответ (рус.)", max_length=300)

    class Meta:
        verbose_name = "вариант ответа"
        verbose_name_plural = "варианты ответа"
        ordering = ["question", "position"]
        constraints = [
            models.UniqueConstraint(
                fields=["question", "position"], name="unique_option_letter_per_question"
            )
        ]

    def __str__(self):
        return f"{self.get_position_display()}) {self.text_ru}"


# ───────────── Tutors and groups ─────────────


class Tutor(models.Model):
    """A tutor: a high-scoring ORT graduate. Avatars are initials only, no photos."""

    code = code_field()
    user = models.OneToOneField(
        "accounts.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        limit_choices_to={"role": "tutor"},
        related_name="tutor_profile",
        verbose_name="аккаунт",
        help_text="Аккаунт тьютора для входа на сайт (появится на шаге B4).",
    )
    name = models.CharField("имя и фамилия", max_length=120)
    initials = models.CharField("инициалы", max_length=3)
    avatar_class = models.CharField(
        "цвет аватара",
        max_length=60,
        blank=True,
        help_text="Классы Tailwind для кружка с инициалами, например bg-sky-100 text-sky-800.",
    )
    ort_score = score_field("балл ОРТ")
    ort_year = models.PositiveSmallIntegerField(
        "год сдачи ОРТ", validators=[MinValueValidator(2002), MaxValueValidator(2100)]
    )
    university_ky = models.CharField("университет (кырг.)", max_length=200)
    university_ru = models.CharField("университет (рус.)", max_length=200)
    city_ky = models.CharField("город (кырг.)", max_length=80)
    city_ru = models.CharField("город (рус.)", max_length=80)
    subjects = models.JSONField("предметы", default=list)
    languages = models.JSONField("языки преподавания", default=list)
    hourly_rate = models.PositiveIntegerField(
        "цена 1:1 за час, сом", null=True, blank=True, help_text="Пусто — не ведёт занятия 1:1."
    )
    rating = models.DecimalField(
        "рейтинг",
        max_digits=2,
        decimal_places=1,
        validators=[MinValueValidator(0), MaxValueValidator(5)],
    )
    reviews = models.PositiveIntegerField("отзывов", default=0)
    students_taught = models.PositiveIntegerField("учеников всего", default=0)
    avg_gain = models.SmallIntegerField(
        "средний рост балла", default=0, help_text="На сколько баллов в среднем вырастают ученики."
    )
    headline_ky = models.CharField("коротко о себе (кырг.)", max_length=200)
    headline_ru = models.CharField("коротко о себе (рус.)", max_length=200)
    bio_ky = models.TextField("о себе (кырг.)")
    bio_ru = models.TextField("о себе (рус.)")
    order = models.PositiveSmallIntegerField("порядок на сайте", default=0)
    is_active = models.BooleanField("показывать на сайте", default=True)

    class Meta:
        verbose_name = "тьютор"
        verbose_name_plural = "тьюторы"
        ordering = ["order", "name"]

    def __str__(self):
        return self.name

    def clean(self):
        errors = {}
        if not self.subjects or set(self.subjects) - set(Subject.values):
            errors["subjects"] = "Выберите хотя бы один предмет."
        if not self.languages or set(self.languages) - set(Language.values):
            errors["languages"] = "Выберите хотя бы один язык."
        if errors:
            raise ValidationError(errors)


class StudyGroup(models.Model):
    """An online tutoring group: 6–8 students of one level, 2 lessons a week."""

    class Level(models.IntegerChoices):
        BASIC = 1, "1 — основы"
        MIDDLE = 2, "2 — средний"
        ADVANCED = 3, "3 — продвинутый"

    code = code_field()
    subject = models.CharField("предмет", max_length=20, choices=Subject.choices)
    level = models.PositiveSmallIntegerField("уровень", choices=Level.choices)
    tutor = models.ForeignKey(
        Tutor, on_delete=models.PROTECT, related_name="groups", verbose_name="тьютор"
    )
    language = models.CharField("язык занятий", max_length=2, choices=Language.choices)
    days = models.JSONField("дни занятий", default=list)
    time = models.TimeField("время начала")
    capacity = models.PositiveSmallIntegerField("мест всего")
    seats_left = models.PositiveSmallIntegerField("свободных мест")
    target_min = score_field("для балла от")
    target_max = score_field("для балла до")
    is_regions = models.BooleanField(
        "группа «Регионы»", default=False, help_text="Дешёвая группа для учеников вне Бишкека."
    )
    monthly_price = models.PositiveIntegerField("цена в месяц, сом")
    start_date = models.DateField("дата старта")
    is_active = models.BooleanField("набор открыт", default=True)

    class Meta:
        verbose_name = "учебная группа"
        verbose_name_plural = "учебные группы"
        ordering = ["subject", "is_regions", "level", "code"]

    def __str__(self):
        return f"{self.code} ({self.get_subject_display()}, уровень {self.level})"

    def clean(self):
        errors = {}
        if self.seats_left is not None and self.capacity is not None:
            if self.seats_left > self.capacity:
                errors["seats_left"] = "Свободных мест не может быть больше, чем мест всего."
        if self.target_min is not None and self.target_max is not None:
            if self.target_min > self.target_max:
                errors["target_max"] = "«До» должно быть не меньше, чем «от»."
        if not self.days or set(self.days) - set(Weekday.values):
            errors["days"] = "Выберите хотя бы один день."
        if errors:
            raise ValidationError(errors)


# ───────────── Packages ─────────────


class Package(models.Model):
    """What a family can buy: free start, platform pass, group lessons, 1:1 lessons."""

    class Unit(models.TextChoices):
        FREE = "free", "бесплатно"
        MONTH = "month", "в месяц"
        SEASON = "season", "за сезон"
        PACK = "pack", "за час (продаётся пакетом)"

    code = code_field()
    name_ky = models.CharField("название (кырг.)", max_length=120)
    name_ru = models.CharField("название (рус.)", max_length=120)
    description_ky = models.CharField("описание (кырг.)", max_length=300)
    description_ru = models.CharField("описание (рус.)", max_length=300)
    price = models.PositiveIntegerField("цена, сом")
    price_max = models.PositiveIntegerField(
        "цена до, сом", null=True, blank=True, help_text="Если цена «от–до»."
    )
    unit = models.CharField("за что цена", max_length=10, choices=Unit.choices)
    includes_lessons = models.BooleanField("есть живые занятия", default=False)
    popular = models.BooleanField("метка «популярный»", default=False)
    installments = models.BooleanField("можно в рассрочку", default=False)
    order = models.PositiveSmallIntegerField("порядок на сайте", default=0)
    is_active = models.BooleanField("показывать на сайте", default=True)

    class Meta:
        verbose_name = "пакет"
        verbose_name_plural = "пакеты"
        ordering = ["order", "code"]

    def __str__(self):
        return self.name_ru

    def clean(self):
        if self.unit == self.Unit.FREE and self.price:
            raise ValidationError({"price": "У бесплатного пакета цена должна быть 0."})
        if self.price_max is not None and self.price is not None and self.price_max < self.price:
            raise ValidationError({"price_max": "«Цена до» должна быть не меньше цены."})


class PackageFeature(models.Model):
    """One line in the package's list of what is included."""

    package = models.ForeignKey(
        Package, on_delete=models.CASCADE, related_name="features", verbose_name="пакет"
    )
    order = models.PositiveSmallIntegerField("порядок", default=0)
    text_ky = models.CharField("пункт (кырг.)", max_length=200)
    text_ru = models.CharField("пункт (рус.)", max_length=200)

    class Meta:
        verbose_name = "что входит"
        verbose_name_plural = "что входит"
        ordering = ["package", "order", "id"]

    def __str__(self):
        return self.text_ru
