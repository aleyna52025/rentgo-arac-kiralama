import io

from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image


def image_file(name="arac.png", color=(200, 30, 40), size=(32, 20), fmt="PNG"):
    buf = io.BytesIO()
    Image.new("RGB", size, color).save(buf, fmt)
    content_type = "image/png" if fmt == "PNG" else "image/jpeg"
    return SimpleUploadedFile(name, buf.getvalue(), content_type=content_type)


def temp_media(cls):
    import shutil
    import tempfile

    from django.test import override_settings

    tmp = tempfile.mkdtemp(prefix="rentgo-test-media-")
    cls = override_settings(MEDIA_ROOT=tmp)(cls)
    original = cls.tearDownClass.__func__

    def tearDownClass(klass):
        original(klass)
        shutil.rmtree(tmp, ignore_errors=True)

    cls.tearDownClass = classmethod(tearDownClass)
    return cls
