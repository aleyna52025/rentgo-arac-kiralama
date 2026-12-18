class ApiSecurityHeadersMiddleware:
    NO_STORE_PREFIXES = ("/api/v1/auth/", "/api/v1/admin/", "/api/v1/reservations")

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        response.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        response.setdefault("X-Content-Type-Options", "nosniff")
        if request.path.startswith(self.NO_STORE_PREFIXES):
            response["Cache-Control"] = "no-store"
        return response
