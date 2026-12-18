import os
import re
from datetime import date

from django.core.exceptions import ValidationError

MAX_IMAGE_BYTES = 5 * 1024 * 1024
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}


def validate_year(value):
    if not 1990 <= value <= date.today().year + 1:
        raise ValidationError(f"Yıl 1990 ile {date.today().year + 1} arasında olmalıdır.")


def validate_plate(value):
    if not re.fullmatch(r"\d{2}\s?[A-Za-z]{1,3}\s?\d{2,4}", value):
        raise ValidationError("Plaka biçimi geçersiz (örn. 34 ABC 123).")


def validate_image(f):
    from PIL import Image

    ext = os.path.splitext(f.name)[1].lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
        raise ValidationError("Yalnızca jpg, png veya webp yüklenebilir.")
    if f.size > MAX_IMAGE_BYTES:
        raise ValidationError("Görsel en fazla 5 MB olabilir.")
    try:
        f.seek(0)
        img = Image.open(f)
        img.verify()
        fmt = img.format
    except Exception:
        raise ValidationError("Dosya geçerli bir görsel değil.")
    finally:
        f.seek(0)
    if fmt not in ALLOWED_IMAGE_FORMATS:
        raise ValidationError("Görsel içeriği desteklenmeyen bir biçimde.")
