import re

from django.utils.translation import get_language

LABELS = {
    "Beklemede": "Pending", "Onaylandı": "Approved", "Teslim Edildi": "Picked Up", "Tamamlandı": "Completed",
    "İptal": "Cancelled", "İncelemede": "Under review", "Reddedildi": "Rejected", "Geri çekildi": "Withdrawn",
    "Ekonomi": "Economy", "Konfor": "Comfort", "Teslim": "Hand-over", "İade": "Return",
    "onayla": "approve", "reddet": "reject", "iptal et": "cancel", "teslim et": "hand over", "iade al": "take back",
    "Günlük fiyat": "The daily price", "Haftalık fiyat": "The weekly price", "Aylık fiyat": "The monthly price",
}

MESSAGES = {
    "Bu işlem için yönetici yetkisi gerekir.":
        "This action requires administrator permission.",
    "Bu işlem için personel yetkisi gerekir.":
        "This action requires staff permission.",
    "Bu işlem için şube yöneticisi yetkisi gerekir.":
        "This action requires branch manager permission.",
    "Bu işlem yalnızca müşteri hesaplarıyla yapılabilir.":
        "This action is only available to customer accounts.",
    "Bu işlem yalnızca araç sahibi hesaplarıyla yapılabilir.":
        "This action is only available to car owner accounts.",
    "Bu kayda erişim yetkiniz yok.":
        "You do not have access to this record.",
    "Geçerli bir doğum tarihi giriniz.":
        "Enter a valid date of birth.",
    "Ehliyet tarihi, 18. yaş gününden önce olamaz.":
        "The licence date cannot be before the 18th birthday.",
    "Bu e-posta adresi zaten kayıtlı.":
        "This email address is already registered.",
    "Parolalar eşleşmiyor.":
        "The passwords do not match.",
    "Geçerli bir cep telefonu girin (örn. 0532 123 45 67).":
        "Enter a valid mobile number (e.g. 0532 123 45 67).",
    "Mevcut parola hatalı.":
        "The current password is incorrect.",
    "E-posta veya parola hatalı.":
        "Incorrect email or password.",
    "Kod 6 haneli olmalıdır.":
        "The code must be 6 digits.",
    "Şube yöneticisi için şube seçilmelidir.":
        "A branch must be selected for a branch manager.",
    "E-posta adresinizi doğrulamadan giriş yapamazsınız. E-postanıza gönderilen kodu girin.":
        "You cannot log in before verifying your email address. Enter the code sent to your email.",
    "Kod hatalı veya süresi dolmuş.":
        "The code is wrong or has expired.",
    "Bu e-posta adresi zaten doğrulanmış. Giriş yapabilirsiniz.":
        "This email address is already verified. You can log in.",
    "Kodun süresi dolmuş. Yeni kod isteyin.":
        "The code has expired. Request a new one.",
    "Çok fazla hatalı deneme yapıldı. Yeni kod isteyin.":
        "Too many wrong attempts. Request a new code.",
    "Kod hatalı. Yeni kod isteyin.":
        "Wrong code. Request a new one.",
    "Giriş oturumunun süresi doldu. Lütfen tekrar giriş yapın.":
        "The login session has expired. Please log in again.",
    "E-posta şu anda gönderilemedi. Lütfen biraz sonra tekrar deneyin.":
        "The email could not be sent right now. Please try again shortly.",
    "Hesabınız doğrulanmamışsa e-postanıza yeni bir kod gönderildi.":
        "If your account is not verified, a new code has been sent to your email.",
    "Yeni giriş kodu e-postanıza gönderildi.":
        "A new login code has been sent to your email.",
    "Bu e-posta adresine kayıtlı bir hesap varsa parola sıfırlama kodu gönderildi.":
        "If an account is registered with this email address, a password reset code has been sent.",
    "Parolanız değiştirildi. Yeni parolanızla giriş yapabilirsiniz.":
        "Your password has been changed. You can log in with your new password.",
    "Refresh token geçersiz veya süresi dolmuş.":
        "The refresh token is invalid or has expired.",
    "Kendi yönetici yetkinizi kaldıramaz veya hesabınızı pasife alamazsınız.":
        "You cannot remove your own administrator role or deactivate your account.",
    "İşlem mevcut durumla çakışıyor.":
        "The action conflicts with the current state.",
    "Oturumunuz geçersiz veya süresi dolmuş. Lütfen yeniden giriş yapın.":
        "Your session is invalid or has expired. Please log in again.",
    "Kayıt bulunamadı.":
        "Record not found.",
    "Bu kayıt başka kayıtlar (ör. rezervasyonlar) tarafından kullanıldığı için silinemez.":
        "This record cannot be deleted because other records (e.g. reservations) use it.",
    "Veri bütünlüğü kuralı ihlal edildi (ör. benzersiz alan tekrarı).":
        "A data integrity rule was violated (e.g. a duplicate unique field).",
    "Sunucuda beklenmeyen bir hata oluştu.":
        "An unexpected server error occurred.",
    "Girilen bilgilerde hata var.":
        "There is an error in the submitted information.",
    "İstenen adres bulunamadı.":
        "The requested address was not found.",
    "Mesaj en az 10 karakter olmalıdır.":
        "The message must be at least 10 characters.",
    "Rezervasyon bulunamadı.":
        "Reservation not found.",
    "Konu en az 3 karakter olmalıdır.":
        "The subject must be at least 3 characters.",
    "Yanıt boş olamaz.":
        "The reply cannot be empty.",
    "Bu mesaj zaten yanıtlanmış.":
        "This message has already been answered.",
    "Geçerli bir şube seçin.":
        "Select a valid branch.",
    "Geçerli bir kategori seçin.":
        "Select a valid category.",
    "Ret gerekçesi zorunludur.":
        "A rejection reason is required.",
    "Bu plakalı araç zaten RentGo filosunda kayıtlı.":
        "A car with this plate is already in the RentGo fleet.",
    "Bu plaka için incelemede veya onaylı bir başvuru zaten var.":
        "There is already a pending or approved application for this plate.",
    "Bu plakalı araç zaten filoda kayıtlı.":
        "A car with this plate is already in the fleet.",
    "Aynı ek hizmet birden fazla kez eklenemez.":
        "The same extra cannot be added more than once.",
    "Kart numarası geçersiz.":
        "The card number is invalid.",
    "Son kullanma tarihi AA/YY biçiminde olmalıdır.":
        "The expiry date must be in MM/YY format.",
    "Kartın son kullanma tarihi geçmiş.":
        "The card has expired.",
    "CVV 3 veya 4 haneli olmalıdır.":
        "The CVV must be 3 or 4 digits.",
    "Bitiş tarihi başlangıçtan önce olamaz.":
        "The end date cannot be before the start date.",
    "Günlük ücret 0'dan büyük olmalıdır.":
        "The daily fee must be greater than 0.",
    "İndirim değeri 0'dan büyük olmalıdır.":
        "The discount value must be greater than 0.",
    "Yüzde indirim 100'den büyük olamaz.":
        "A percentage discount cannot exceed 100.",
    "Kupon kodu geçersiz.":
        "The coupon code is invalid.",
    "Bu kupon aktif değil.":
        "This coupon is not active.",
    "Bu kuponun geçerlilik süresi dolmuş veya henüz başlamamış.":
        "This coupon has expired or is not valid yet.",
    "Bu kuponun kullanım limiti dolmuş.":
        "This coupon has reached its usage limit.",
    "Rezervasyon için profilinizde doğum ve ehliyet tarihi olmalıdır.":
        "Your profile must include your date of birth and licence date to make a reservation.",
    "Araç seçilen tarihlerde müsait değil.":
        "The car is not available on the selected dates.",
    "Başlangıç tarihi geçmişte olamaz.":
        "The start date cannot be in the past.",
    "Bitiş tarihi başlangıç tarihinden sonra olmalıdır.":
        "The end date must be after the start date.",
    "Bitiş tarihi başlangıçtan sonra olmalıdır.":
        "The end date must be after the start date.",
    "Araç şu anda bakımda olduğu için kiralanamaz.":
        "The car is currently under maintenance and cannot be rented.",
    "Araç seçilen alış şubesinde bulunmuyor.":
        "The car is not at the selected pick-up branch.",
    "Yalnızca 'Beklemede' durumundaki rezervasyon değiştirilebilir.":
        "Only a 'Pending' reservation can be changed.",
    "Araç bakımda olduğu için rezervasyon onaylanamaz.":
        "The reservation cannot be approved because the car is under maintenance.",
    "Teslim tarihi henüz gelmedi.":
        "The pick-up date has not arrived yet.",
    "Araç şu anda müsait değil (kirada veya bakımda).":
        "The car is not available right now (on rent or under maintenance).",
    "Yalnızca rezervasyon sahibi ödeme yapabilir.":
        "Only the owner of the reservation can pay.",
    "İptal edilmiş rezervasyon için ödeme yapılamaz.":
        "A cancelled reservation cannot be paid for.",
    "Bu rezervasyon için ödeme zaten yapılmış.":
        "This reservation has already been paid for.",
    "Ödeme reddedildi. Kart bilgilerinizi kontrol edin.":
        "The payment was declined. Check your card details.",
    "Rezervasyonlarda kullanılmış kupon silinemez; pasife alın.":
        "A coupon used in reservations cannot be deleted; deactivate it instead.",
    "Puan 1 ile 5 arasında olmalıdır.":
        "The rating must be between 1 and 5.",
    "Yalnızca bu aracı kiralayıp teslim etmiş müşteriler yorum yapabilir.":
        "Only customers who have rented and returned this car can leave a review.",
    "Tamamlanan tüm kiralamalarınız için zaten yorum yaptınız.":
        "You have already reviewed all your completed rentals.",
    "Minimum yaş 18 ile 80 arasında olmalıdır.":
        "The minimum age must be between 18 and 80.",
    "Minimum ehliyet yılı 50'den büyük olamaz.":
        "The minimum licence years cannot exceed 50.",
    "Plaka biçimi geçersiz (örn. 34 ABC 123).":
        "Invalid plate format (e.g. 34 ABC 123).",
    "Bu plaka ile kayıtlı bir araç zaten var.":
        "A car with this plate already exists.",
    "Koltuk sayısı 1 ile 20 arasında olmalıdır.":
        "The number of seats must be between 1 and 20.",
    "Haftalık fiyat, 7 günlük toplamdan (günlük x 7) yüksek olamaz.":
        "The weekly price cannot exceed the 7-day total (daily x 7).",
    "Aylık fiyat, 30 günlük toplamdan (günlük x 30) yüksek olamaz.":
        "The monthly price cannot exceed the 30-day total (daily x 30).",
    "Bu aracın aktif rezervasyonu olduğu için silinemez.":
        "This car cannot be deleted because it has an active reservation.",
    "Bu şubeye bağlı aktif rezervasyonlar olduğu için silinemez.":
        "This branch cannot be deleted because it has active reservations.",
    "Bu şubede kayıtlı araçlar var; önce araçları başka şubeye taşıyın.":
        "There are cars registered at this branch; move them to another branch first.",
    "Bu kategoriye bağlı araçlar var; kategori silinemez.":
        "There are cars in this category; it cannot be deleted.",
    "Yalnızca jpg, png veya webp yüklenebilir.":
        "Only jpg, png or webp files can be uploaded.",
    "Görsel en fazla 5 MB olabilir.":
        "The image can be at most 5 MB.",
    "Dosya geçerli bir görsel değil.":
        "The file is not a valid image.",
    "Görsel içeriği desteklenmeyen bir biçimde.":
        "The image content is in an unsupported format.",
    "Seçtiğiniz tarih aralığı ve kriterlere uygun müsait araç bulunamadı. Tarihleri veya filtreleri değiştirmeyi deneyin.":
        "No available cars were found for your dates and criteria. Try changing the dates or filters.",
    "RentGo doğrulama kodunuz: {code}":
        "Your RentGo verification code: {code}",
    "RentGo giriş kodunuz: {code}":
        "Your RentGo login code: {code}",
    "RentGo parola sıfırlama kodunuz: {code}":
        "Your RentGo password reset code: {code}",
}

PATTERNS = [(re.compile(pattern), english) for pattern, english in (
    (r"Kayıt için en az (\d+) yaşında olmalısınız\.", "You must be at least {0} years old to sign up."),
    (r"Yeni kod istemek için (\d+) saniye bekleyin\.", "Wait {0} seconds before requesting a new code."),
    (r"Kod hatalı\. (\d+) deneme hakkınız kaldı\.", "Wrong code. You have {0} attempts left."),
    (r"'(.+)' kategorisi için en az (\d+) yaşında olmalısınız\.", "You must be at least {1} years old for the '{0}' category."),
    (r"'(.+)' kategorisi için ehliyetiniz en az (\d+) yıllık olmalıdır\.",
     "You must have held your licence for at least {1} years for the '{0}' category."),
    (r"Kiralama süresi en fazla (\d+) gün olabilir\.", "The rental period can be at most {0} days."),
    (r"'(.+)' durumundaki rezervasyon için '(.+)' işlemi yapılamaz\.", "'{1}' is not possible for a reservation with the status '{0}'."),
    (r"(.+) için aracın en az bir fotoğrafını ekleyin\.", "{0}: add at least one photo of the car."),
    (r"En fazla (\d+) fotoğraf yüklenebilir\.", "At most {0} photos can be uploaded."),
    (r"Dönüş kilometresi aracın kayıtlı kilometresinden \((.+) km\) küçük olamaz\.",
     "The return mileage cannot be lower than the recorded mileage ({0} km)."),
    (r"'(.+)' durumundaki başvuru .+namaz\.", "This is not possible for an application with the status '{0}'."),
    (r"(.+) 0'dan büyük olmalıdır\.", "{0} must be greater than 0."),
    (r"Yıl 1990 ile (\d+) arasında olmalıdır\.", "The year must be between 1990 and {0}."),
)]


def is_english():
    return (get_language() or "").startswith("en")


def translate(text):
    """Türkçe mesajı, istek İngilizce ise (Accept-Language: en) İngilizceye çevirir; karşılığı yoksa aynen döner."""
    if not text or not is_english():
        return text
    text = str(text)
    if text in MESSAGES:
        return MESSAGES[text]
    for pattern, english in PATTERNS:
        match = pattern.fullmatch(text)
        if match:
            return english.format(*(LABELS.get(g, g) for g in match.groups()))
    return text


def translate_errors(value):
    if isinstance(value, dict):
        return {k: translate_errors(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [translate_errors(v) for v in value]
    return translate(value) if isinstance(value, str) else value
