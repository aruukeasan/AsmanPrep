import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import AbstractUser, UserManager
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone


class AsmanUserManager(UserManager):
    def create_superuser(self, username, email=None, password=None, **extra_fields):
        # An admin account belongs to the AsmanPrep team, not to a student.
        extra_fields.setdefault("role", User.Role.STAFF)
        return super().create_superuser(username, email, password, **extra_fields)


class User(AbstractUser):
    """A person who uses AsmanPrep: a student, a parent, a tutor or staff."""

    class Role(models.TextChoices):
        STUDENT = "student", "Ученик"
        PARENT = "parent", "Родитель"
        TUTOR = "tutor", "Репетитор"
        STAFF = "staff", "Команда AsmanPrep"

    role = models.CharField("роль", max_length=20, choices=Role.choices, default=Role.STUDENT)
    phone = models.CharField("телефон", max_length=20, blank=True)
    telegram = models.CharField("Telegram", max_length=64, blank=True)

    objects = AsmanUserManager()

    class Meta:
        verbose_name = "пользователь"
        verbose_name_plural = "пользователи"

    def __str__(self):
        return self.get_full_name() or self.username


# ───────────── Students and parents ─────────────

# No 0/O, 1/I/L: easy to read aloud and type on a phone.
INVITE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
INVITE_LENGTH = 6
# A code works for this many days. Then the student makes a new one, so an old code left in a
# chat or a screenshot can't be used later to see the student's results.
INVITE_VALID_DAYS = 7


def new_invite_code():
    while True:
        code = "".join(secrets.choice(INVITE_ALPHABET) for _ in range(INVITE_LENGTH))
        if not StudentProfile.objects.filter(invite_code=code).exists():
            return code


class StudentProfile(models.Model):
    """What we know about a student, besides name and phone (those are on User)."""

    class Region(models.TextChoices):
        BISHKEK = "bishkek", "г. Бишкек"
        OSH_CITY = "osh-city", "г. Ош"
        CHUI = "chui", "Чуйская область"
        OSH = "osh", "Ошская область"
        JALAL_ABAD = "jalal-abad", "Джалал-Абадская область"
        ISSYK_KUL = "issyk-kul", "Иссык-Кульская область"
        NARYN = "naryn", "Нарынская область"
        TALAS = "talas", "Таласская область"
        BATKEN = "batken", "Баткенская область"

    class TestLanguage(models.TextChoices):
        KYRGYZ = "ky", "Кыргызский"
        RUSSIAN = "ru", "Русский"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="student_profile",
        verbose_name="пользователь",
    )
    grade = models.PositiveSmallIntegerField("класс", choices=[(10, "10"), (11, "11")])
    region = models.CharField("регион", max_length=20, choices=Region.choices)
    test_language = models.CharField("язык теста", max_length=2, choices=TestLanguage.choices)
    parent_contact = models.CharField(
        "контакт родителя", max_length=64, help_text="Телефон или Telegram для отчётов."
    )
    target_score = models.PositiveSmallIntegerField(
        "цель (балл)",
        default=150,
        validators=[MinValueValidator(40), MaxValueValidator(245)],
        help_text="Балл основного теста, к которому стремится ученик (из 245).",
    )
    is_adult = models.BooleanField("уже есть 18 лет", default=False)
    parent_consent = models.BooleanField("согласие родителя", default=False)
    invite_code = models.CharField(
        "код для родителя",
        max_length=INVITE_LENGTH,
        unique=True,
        default=new_invite_code,
        help_text="Ученик даёт этот код родителю, чтобы связать аккаунты.",
    )
    invite_code_created_at = models.DateTimeField(
        "код создан", default=timezone.now, help_text=f"Код действует {INVITE_VALID_DAYS} дней."
    )
    created_at = models.DateTimeField("создан", auto_now_add=True)

    class Meta:
        verbose_name = "профиль ученика"
        verbose_name_plural = "профили учеников"

    def __str__(self):
        return str(self.user)

    @property
    def invite_code_expires_at(self):
        return self.invite_code_created_at + timedelta(days=INVITE_VALID_DAYS)

    def renew_invite_code(self):
        """Give the student a new code. The old one stops working at once."""
        self.invite_code = new_invite_code()
        self.invite_code_created_at = timezone.now()
        self.save(update_fields=["invite_code", "invite_code_created_at"])


class FamilyLink(models.Model):
    """A parent who may see this student's results. A parent can have several children."""

    parent = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="children_links",
        limit_choices_to={"role": "parent"},
        verbose_name="родитель",
    )
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="parent_links",
        limit_choices_to={"role": "student"},
        verbose_name="ученик",
    )
    created_at = models.DateTimeField("связаны", auto_now_add=True)

    class Meta:
        verbose_name = "связь родитель — ученик"
        verbose_name_plural = "связи родитель — ученик"
        constraints = [
            models.UniqueConstraint(fields=["parent", "student"], name="unique_family_link")
        ]

    def __str__(self):
        return f"{self.parent} → {self.student}"


class LoginLock(models.Model):
    """Wrong passwords per phone. Kept in the database, so a server restart doesn't reset it."""

    phone = models.CharField("телефон", max_length=20, unique=True)
    failures = models.PositiveSmallIntegerField("неудачных попыток", default=0)
    last_failure_at = models.DateTimeField("последняя неудачная попытка", default=timezone.now)

    class Meta:
        verbose_name = "блокировка входа"
        verbose_name_plural = "блокировки входа"

    def __str__(self):
        return f"{self.phone}: {self.failures}"
