from django.contrib.auth.models import AbstractUser
from django.db import models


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

    class Meta:
        verbose_name = "пользователь"
        verbose_name_plural = "пользователи"

    def __str__(self):
        return self.get_full_name() or self.username
