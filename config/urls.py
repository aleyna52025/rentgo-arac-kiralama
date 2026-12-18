from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

handler404 = "apps.core.exceptions.json_404"
handler500 = "apps.core.exceptions.json_500"

urlpatterns = [
    path(settings.ADMIN_URL, admin.site.urls),
    path("api/v1/auth/", include("apps.accounts.urls")),
    path("api/v1/", include("apps.vehicles.urls")),
    path("api/v1/", include("apps.reservations.urls")),
    path("api/v1/", include("apps.reviews.urls")),
    path("api/v1/", include("apps.owners.urls")),
    path("api/v1/", include("apps.core.urls")),
]

if settings.ENABLE_DOCS:
    urlpatterns += [
        path("api/schema", SpectacularAPIView.as_view(), name="schema"),
        path("api/docs", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    ]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
