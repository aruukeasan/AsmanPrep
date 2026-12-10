from django.http import JsonResponse
from django.views.decorators.http import require_GET

from .api import site_content


@require_GET
def content(request):
    """GET /api/content/ — questions, tutors, groups and packages for the website."""
    response = JsonResponse(site_content(), json_dumps_params={"ensure_ascii": False})
    # Browsers may reuse the answer for a minute, so the server isn't asked on every page load.
    response["Cache-Control"] = "public, max-age=60"
    return response
