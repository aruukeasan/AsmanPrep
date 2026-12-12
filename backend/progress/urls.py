"""Addresses under /api/."""

from django.urls import path

from . import views

urlpatterns = [
    path("results/", views.save_result, name="results-save"),
    path("progress/", views.progress, name="progress-mine"),
    path("progress/<int:student_id>/", views.progress, name="progress-student"),
]
