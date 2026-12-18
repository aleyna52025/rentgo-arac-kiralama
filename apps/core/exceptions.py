import logging

from django.core.exceptions import PermissionDenied as DjangoPermissionDenied
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError
from django.db.models import ProtectedError, RestrictedError
from django.http import Http404, JsonResponse
from rest_framework import exceptions, status
from rest_framework.response import Response
from rest_framework.views import exception_handler

from .i18n import translate, translate_errors

logger = logging.getLogger(__name__)


class ConflictError(exceptions.APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "İşlem mevcut durumla çakışıyor."
    default_code = "conflict"


def _body(detail, code, errors=None):
    return {"detail": translate(detail), "code": code, "errors": translate_errors(errors or {})}


def _flatten(data):
    if isinstance(data, dict):
        return {k: (v if isinstance(v, list) else [v]) for k, v in data.items()}
    if isinstance(data, list):
        return {"non_field_errors": [str(m) for m in data]}
    return {"non_field_errors": [str(data)]}


TOKEN_MESSAGE = "Oturumunuz geçersiz veya süresi dolmuş. Lütfen yeniden giriş yapın."


def _message_and_code(exc):
    detail, code = exc.detail, exc.get_codes()
    if isinstance(detail, dict):
        inner = detail.get("detail", "")
        code = getattr(inner, "code", None) or (code.get("detail") if isinstance(code, dict) else "error")
        detail = str(inner)
    elif isinstance(detail, list):
        detail = " ".join(str(d) for d in detail)
        code = code[0] if isinstance(code, list) and code else "error"
    if code in ("token_not_valid", "token_not_valid_for_any_token_type"):
        detail = TOKEN_MESSAGE
    return str(detail), (code if isinstance(code, str) else "error")


def api_exception_handler(exc, context):
    if isinstance(exc, DjangoValidationError):
        exc = exceptions.ValidationError(exc.message_dict if hasattr(exc, "error_dict") else exc.messages)
    elif isinstance(exc, Http404):
        exc = exceptions.NotFound("Kayıt bulunamadı.")
    elif isinstance(exc, DjangoPermissionDenied):
        exc = exceptions.PermissionDenied()

    if isinstance(exc, (ProtectedError, RestrictedError)):
        return Response(
            _body("Bu kayıt başka kayıtlar (ör. rezervasyonlar) tarafından kullanıldığı için silinemez.", "protected"),
            status=status.HTTP_409_CONFLICT,
        )
    if isinstance(exc, IntegrityError):
        logger.warning("IntegrityError: %s", exc)
        return Response(
            _body("Veri bütünlüğü kuralı ihlal edildi (ör. benzersiz alan tekrarı).", "integrity_error"),
            status=status.HTTP_409_CONFLICT,
        )

    response = exception_handler(exc, context)
    if response is None:
        logger.exception("Beklenmeyen hata", exc_info=exc)
        return Response(
            _body("Sunucuda beklenmeyen bir hata oluştu.", "server_error"),
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    if isinstance(exc, exceptions.ValidationError):
        body = _body("Girilen bilgilerde hata var.", "validation_error", _flatten(exc.detail))
    else:
        detail, code = _message_and_code(exc)
        body = _body(detail, code)
    response.data = body
    return response


def json_404(request, exception=None):
    return JsonResponse(_body("İstenen adres bulunamadı.", "not_found"), status=404)


def json_500(request):
    return JsonResponse(_body("Sunucuda beklenmeyen bir hata oluştu.", "server_error"), status=500)
