"""Addresses under /api/auth/."""

from django.urls import path

from . import views

urlpatterns = [
    path("me/", views.me, name="auth-me"),
    path("login/", views.login_view, name="auth-login"),
    path("logout/", views.logout_view, name="auth-logout"),
    path("register/student/", views.register_student, name="auth-register-student"),
    path("register/parent/", views.register_parent, name="auth-register-parent"),
    path("link-child/", views.link_child, name="auth-link-child"),
    path("invite-code/renew/", views.renew_invite_code, name="auth-invite-renew"),
    path("parents/<int:parent_id>/remove/", views.remove_parent, name="auth-remove-parent"),
]
