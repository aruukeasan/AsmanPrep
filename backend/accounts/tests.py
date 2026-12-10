from django.test import TestCase

from .models import User


class UserModelTests(TestCase):
    def test_new_user_is_a_student_by_default(self):
        user = User.objects.create_user(username="aiperi", password="test-pass-123")
        self.assertEqual(user.role, User.Role.STUDENT)

    def test_name_shows_full_name_when_set(self):
        user = User(username="aiperi", first_name="Айпери", last_name="Токтогулова")
        self.assertEqual(str(user), "Айпери Токтогулова")

    def test_superuser_is_team_member(self):
        admin = User.objects.create_superuser(username="boss", password="test-pass-123")
        self.assertEqual(admin.role, User.Role.STAFF)
