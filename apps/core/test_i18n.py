from django.core import mail
from django.core.cache import cache
from django.utils import translation
from django.utils.crypto import get_random_string
from rest_framework.test import APITestCase

from apps.core.i18n import translate

EN = {"HTTP_ACCEPT_LANGUAGE": "en"}


class LanguageTests(APITestCase):
    def setUp(self):
        cache.clear()

    def login(self, **headers):
        return self.client.post("/api/v1/auth/login", {"email": "yok@rentgo.test", "password": "yanlis-parola"}, format="json", **headers)

    def test_default_language_is_turkish(self):
        self.assertEqual(self.login().data["detail"], "E-posta veya parola hatalı.")
        self.assertEqual(self.login(HTTP_ACCEPT_LANGUAGE="tr").data["detail"], "E-posta veya parola hatalı.")

    def test_english_error_and_language_does_not_leak(self):
        self.assertEqual(self.login(**EN).data["detail"], "Incorrect email or password.")
        self.assertEqual(self.login().data["detail"], "E-posta veya parola hatalı.")

    def test_field_errors_in_english(self):
        res = self.client.post("/api/v1/auth/login", {}, format="json", **EN)
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.data["detail"], "There is an error in the submitted information.")
        self.assertEqual([str(m) for m in res.data["errors"]["email"]], ["This field is required."])

    def test_not_found_in_english(self):
        self.assertEqual(self.client.get("/api/v1/vehicles/999999", **EN).data["detail"], "Record not found.")

    def test_dynamic_messages(self):
        with translation.override("en"):
            self.assertEqual(
                translate("'Teslim Edildi' durumundaki rezervasyon için 'iptal et' işlemi yapılamaz."),
                "'cancel' is not possible for a reservation with the status 'Picked Up'.")
            self.assertEqual(translate("Kod hatalı. 3 deneme hakkınız kaldı."), "Wrong code. You have 3 attempts left.")
            self.assertEqual(translate("Teslim için aracın en az bir fotoğrafını ekleyin."), "Hand-over: add at least one photo of the car.")
            self.assertEqual(translate("Karşılığı olmayan metin"), "Karşılığı olmayan metin")
        with translation.override("tr"):
            self.assertEqual(translate("Kayıt bulunamadı."), "Kayıt bulunamadı.")

    def register(self, email, **headers):
        password = get_random_string(20)
        payload = {"email": email, "password": password, "password2": password, "first_name": "Deniz",
                   "last_name": "Kaya", "phone": "0532 123 45 67", "birth_date": "1995-05-10", "license_date": "2015-05-10"}
        res = self.client.post("/api/v1/auth/register", payload, format="json", **headers)
        self.assertEqual(res.status_code, 201, res.data)
        return mail.outbox[-1]

    def test_verification_mail_language(self):
        english = self.register("en@rentgo.test", **EN)
        self.assertIn("Your RentGo verification code:", english.subject)
        self.assertIn("Hello Deniz", english.body)
        self.assertIn('lang="en"', english.alternatives[0][0])
        turkish = self.register("tr@rentgo.test")
        self.assertIn("RentGo doğrulama kodunuz:", turkish.subject)
        self.assertIn("Merhaba Deniz", turkish.body)
