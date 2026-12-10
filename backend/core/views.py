from django.http import JsonResponse


def health(request):
    """A tiny page that answers "ok", so we (and the hosting) can check the server is alive."""
    return JsonResponse({"status": "ok", "service": "asmanprep-backend"})
