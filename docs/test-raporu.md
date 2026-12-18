# RentGo — Test Raporu

Rapor tarihi: 17.12.2026. Ortam: Windows 11, Python 3.10, Django 5.2, PostgreSQL 17, Node 24, Vitest 5.

## 1. Özet

| Test grubu | Araç | Test sayısı | Sonuç | Süre |
|---|---|---|---|---|
| Backend: birim, API, entegrasyon, güvenlik, uçtan uca | Django test çatısı + DRF APITestCase | 228 | 228 başarılı, 0 hata | 327 sn |
| Frontend: bileşen, sayfa ve yardımcı fonksiyon | Vitest + Testing Library | 156 | 156 başarılı, 0 hata | 43 sn |
| Canlı API sözleşmesi (çalışan backend'e karşı) | Vitest + gerçek HTTP | 11 | 11 başarılı, 0 hata | 18 sn |
| Kod denetimi | oxlint | — | 0 hata | — |
| Üretim derlemesi | vite build | — | Başarılı | — |
| Tarayıcıda akış denemesi | Edge (headless) ile gerçek arayüz | 4 akış | Başarılı | — |

Son çalıştırmada **hiçbir test başarısız olmadı**. Frontend'de 11 canlı API testi normal çalıştırmada atlanır, ayrı komutla çalıştırılır (bölüm 6).

## 2. Test yaklaşımı

| Tür | Ne işe yarar |
|---|---|
| Birim testi | Tek bir fonksiyonun tek başına doğru çalıştığını ölçer. Örnek: fiyat algoritması 6 gün için haftalık paketi seçiyor mu? |
| API testi | Bir uç noktaya gerçek HTTP isteği gönderip durum kodunu ve JSON yanıtını kontrol eder. Örnek: girişsiz */auth/me* → 401. |
| Entegrasyon testi | View, serializer, servis ve veritabanını birlikte çalıştırır; kayıt gerçekten veritabanına yazılıyor mu bakar. |
| Uçtan uca (E2E) test | Kayıt → e-posta doğrulama → arama → rezervasyon → ödeme → onay → teslim → iade → yorum zincirini tek testte yürütür. |
| Eşzamanlılık testi | İki iş parçacığı aynı anda aynı aracı onaylamaya çalışır; satır kilidi sayesinde yalnızca biri başarılı olmalıdır. |
| Güvenlik testi | SQL injection, sahte token, fazla alan gönderimi (overposting), hız sınırı, güvenlik başlıkları, CORS. |
| Arayüz testi | React bileşenleri sanal tarayıcıda (jsdom) çizilir; kullanıcı gibi yazılır ve tıklanır, ekrandaki sonuç kontrol edilir. |
| Sözleşme testi | Frontend'in beklediği JSON biçimini çalışan gerçek backend'e karşı doğrular; iki taraf birbirinden habersiz değişirse yakalar. |

### Testler nasıl çalıştırılır

```powershell
# Backend (proje kök klasöründe, sanal ortam açıkken)
python manage.py test                    # tüm testler
python manage.py test apps.reservations  # tek uygulama
python manage.py test -v 2               # her testin adını yazdırır

# Frontend (frontend klasöründe)
npm test                                 # Vitest, tüm testler
npm run lint                             # kod denetimi
npm run build                            # üretim derlemesi

# Canlı API sözleşmesi (backend çalışırken)
$env:LIVE_API='1'; $env:SEED_PASSWORD='SEED_PAROLANIZ'; npm run test:live
```

## 3. Değerlendirme ölçütü: 9. Test ve Hata Yönetimi

| Ölçüt (puan) | Projedeki karşılığı |
|---|---|
| Temel testler yapılmış mı? (1) | 228 backend + 156 frontend testi. Giriş, kayıt, araç listeleme, rezervasyon, ödeme, iptal, yorum, yönetim ekranları; tümü başarılı (bölüm 4 ve 5). |
| Form/input hataları test edilmiş mi? (1) | Zayıf parola, eşleşmeyen parola, 18 yaş altı, gelecekteki ehliyet tarihi, eksik alan, hatalı kart, geçmiş tarih, bitişin başlangıçtan önce olması, hatalı kod biçimi, bozuk JSON. Hem sunucuda hem formda (zod) test edildi (bölüm 7). |
| API test edilmiş mi? (1) | Her uç nokta APITestCase ile gerçek HTTP isteğiyle test edildi; ayrıca çalışan sunucuya karşı 11 canlı sözleşme testi ve *api.http* dosyası var (bölüm 4 ve 6). |
| Hatalı durumlar yönetilmiş mi? (1) | Tüm hatalar tek JSON biçiminde (detail, code, errors) ve doğru durum koduyla döner: 400, 401, 403, 404, 405, 409, 415, 429, 500. Hepsinin testi var (bölüm 7). |
| Test sonuçları dokümante edilmiş mi? (1) | Bu rapor, README'deki Testler bölümü ve test sırasında bulunup düzeltilen hataların kaydı (bölüm 8). |

## 4. Backend testleri (228)

| Dosya | Test grubu | Ne test ediliyor | Sayı | Sonuç |
|---|---|---|---|---|
| accounts/tests.py | Kayıt | Müşteri kaydının doğrulama kuralları ve parolanın hash'lenerek saklanması. | 9 | Başarılı |
| accounts/tests.py | Giriş | E-posta + parola ile giriş, hata mesajları ve hız sınırı. | 4 | Başarılı |
| accounts/tests.py | Token akışı | Access/refresh token yenileme, çıkışta kara listeye alma. | 3 | Başarılı |
| accounts/tests.py | Profil | Kendi profilini görme ve güncelleme. | 3 | Başarılı |
| accounts/tests.py | Parola değiştirme | Giriş yapmış kullanıcının parola değiştirmesi. | 3 | Başarılı |
| accounts/tests.py | İzin sınıfları | Rol bazlı izin sınıflarının doğru karar vermesi. | 2 | Başarılı |
| accounts/tests.py | E-posta doğrulama | Kayıttan sonra e-postaya gelen 6 haneli kodla hesabın doğrulanması. | 9 | Başarılı |
| accounts/tests.py | İki adımlı giriş | Parola doğruysa e-postaya giriş kodu gönderilmesi ve imzalı giriş bileti. | 12 | Başarılı |
| accounts/tests.py | Şifremi unuttum | E-postaya gelen kodla parola sıfırlama. | 9 | Başarılı |
| core/test_admin_lists.py | Yönetim listeleri | Admin'in mesaj ve yorum listeleri, filtreler, silme. | 6 | Başarılı |
| core/test_branch_manager.py | Şube yöneticisi: rezervasyonlar | Şube yöneticisinin yalnızca kendi şubesini görmesi ve yönetmesi. | 13 | Başarılı |
| core/test_branch_manager.py | Mesajlaşma | Müşteri–şube mesajları ve iletişim formu. | 7 | Başarılı |
| core/test_branch_manager.py | Kullanıcı–şube ataması | Şube yöneticisi rolü için şube zorunluluğu. | 1 | Başarılı |
| core/test_branch_manager.py | Yorum işareti | Rezervasyonda müşterinin yorum yapıp yapmadığı bilgisi. | 1 | Başarılı |
| core/test_e2e.py | Uçtan uca akış | Kayıttan yoruma kadar gerçek kullanıcı senaryosu. | 2 | Başarılı |
| core/test_e2e.py | API dokümanı | Swagger / OpenAPI şemasının erişilebilir ve eksiksiz olması. | 1 | Başarılı |
| core/test_security.py | Hata biçimi | Tüm hataların aynı JSON biçiminde ve doğru durum koduyla dönmesi. | 10 | Başarılı |
| core/test_security.py | Enjeksiyon ve girdi | SQL injection denemeleri ve bozuk girdiler. | 5 | Başarılı |
| core/test_security.py | Fazla alan gönderimi | İstemcinin yetkisi olmayan alanları (rol, fiyat, durum) değiştirememesi. | 4 | Başarılı |
| core/test_security.py | Token güvenliği | Sahte, bozuk veya yanlış türdeki token'ların reddedilmesi. | 6 | Başarılı |
| core/test_security.py | Güvenlik başlıkları ve CORS | HTTP güvenlik başlıkları, önbellek ve CORS ayarları. | 4 | Başarılı |
| core/test_security.py | Canlı ortam ayarları | Güvensiz canlı ortam ayarlarıyla uygulamanın açılmaması. | 1 | Başarılı |
| owners/tests.py | Komisyon hesabı | Araç sahibi kazancında komisyon paylaşımı ve yuvarlama. | 1 | Başarılı |
| owners/tests.py | Araç sahibi kaydı | Araç sahibi hesabı açma kuralları. | 3 | Başarılı |
| owners/tests.py | Araç sahibi başvurusu | Aracı kiraya verme başvurusunun kuralları. | 7 | Başarılı |
| owners/tests.py | Başvuru incelemesi | Şube yöneticisinin araç sahibi başvurusunu onaylaması / reddetmesi. | 4 | Başarılı |
| owners/tests.py | Araç sahibi yetkileri | Araç sahibi rolünün sınırları. | 2 | Başarılı |
| owners/tests.py | Kazanç | Araç sahibinin kiralama ve kazanç ekranı. | 3 | Başarılı |
| reservations/test_concurrency.py | Eşzamanlılık | Aynı anda gelen iki onayda çift rezervasyonun engellenmesi (gerçek iki iş parçacığı). | 1 | Başarılı |
| reservations/tests.py | Fiyat algoritması | Günlük / haftalık / aylık paketlerin en ucuz birleşimi ve indirim. | 5 | Başarılı |
| reservations/tests.py | Fiyat teklifi ve rezervasyon | Fiyat önizleme ve rezervasyon oluşturma kuralları. | 10 | Başarılı |
| reservations/tests.py | Kupon | Kupon doğrulama, kullanım limiti, yönetimi. | 4 | Başarılı |
| reservations/tests.py | Rezervasyon erişimi | Kim hangi rezervasyonu görebilir ve hangi işlemi yapabilir. | 6 | Başarılı |
| reservations/tests.py | Rezervasyon yaşam döngüsü | Onay, teslim, iade, iptal ve fotoğraf kuralları (durum makinesi). | 17 | Başarılı |
| reservations/tests.py | Ödeme | Kartla / nakit ödeme, tekrar ödeme engeli, kart bilgisinin saklanmaması. | 5 | Başarılı |
| reservations/tests.py | Araç yorumları | Kiralama sonrası yorum ve puan kuralları. | 5 | Başarılı |
| reservations/tests.py | İletişim formu | Herkese açık iletişim formunun doğrulaması ve hız sınırı. | 1 | Başarılı |
| reservations/tests.py | Yönetici | Admin panosu, kullanıcı yönetimi, rezervasyon listeleri. | 4 | Başarılı |
| vehicles/test_api.py | Araç API'si (CRUD) | Araç, kategori, şube ve ek hizmet uçlarının CRUD işlemleri. | 18 | Başarılı |
| vehicles/test_availability.py | Müsait araç arama | Tarih çakışması, filtreler ve sıralama. | 13 | Başarılı |
| vehicles/tests.py | Veritabanı kısıtları | UNIQUE, CHECK ve PROTECT kısıtlarının veritabanında çalışması. | 4 | Başarılı |

Toplam: **228 test, 326.6 saniye, sonuç OK**. Tek tek test listesi Ek A'dadır.

## 5. Frontend testleri (156)

| Dosya (src/…) | Ne test ediliyor | Sayı | Sonuç |
|---|---|---|---|
| App.test.jsx | Duman testi: ana sayfa ve tüm sayfaların açılması, menü, yönlendirmeler, 404 sayfası. | 13 | Başarılı |
| api/client.test.js | axios istemcisi: token ekleme, 401 gelince otomatik token yenileme, eşzamanlı isteklerin kuyruğu. | 8 | Başarılı |
| api/contract.live.test.js | Gerçek backend'e karşı API sözleşmesi (yalnızca LIVE_API=1 ile çalışır). | 11 | Atlandı (bölüm 6) |
| context/AuthProvider.test.jsx | Oturum durumu: giriş, çıkış, sayfa yenilenince oturumun geri yüklenmesi. | 11 | Başarılı |
| routes/routes.test.jsx | Korumalı sayfalar: girişsiz kullanıcı ve yanlış rol yönlendirmeleri. | 11 | Başarılı |
| schemas/schemas.test.js | Form doğrulama şemaları (zod): kayıt, giriş, kart, tarih kuralları. | 12 | Başarılı |
| utils/errors.test.js | API hatalarının kullanıcıya gösterilen Türkçe mesaja çevrilmesi. | 8 | Başarılı |
| utils/format.test.js | Tarih, para ve gün sayısı biçimlendirme. | 8 | Başarılı |
| utils/nearestBranch.test.js | Konuma göre en yakın şubenin bulunması. | 4 | Başarılı |
| components/booking/BookingPanel.test.jsx | Ana sayfadaki rezervasyon paneli: şube, tarih ve saat seçimi, hatalı tarih. | 7 | Başarılı |
| components/home/FleetShowcase.autoplay.test.jsx | Filo vitrininin otomatik kayması. | 2 | Başarılı |
| components/home/FleetShowcase.test.jsx | Filo vitrini: kategori sekmeleri, oklar, hareket azaltma ayarı. | 6 | Başarılı |
| pages/account/Account.test.jsx | Hesabım: rezervasyonlarım, iptal, yorum, profil. | 8 | Başarılı |
| pages/account/Booking.test.jsx | Rezervasyon akışı: tarih, ek hizmet, özet, ödeme, reddedilen kart. | 5 | Başarılı |
| pages/admin/Panels.test.jsx | Yönetici ve personel ekranları. | 5 | Başarılı |
| pages/auth/Auth.test.jsx | Giriş, kayıt, e-posta doğrulama ve giriş kodu ekranları. | 20 | Başarılı |
| pages/auth/ForgotPassword.test.jsx | Şifremi unuttum: e-posta adımı, kod ve yeni parola adımı. | 6 | Başarılı |
| pages/manager/Manager.test.jsx | Şube paneli: rezervasyonlar, teslim / iade, mesajlar, başvurular. | 8 | Başarılı |
| pages/public/Vehicles.test.jsx | Araç listesi: filtreler, sıralama, boş sonuç. | 7 | Başarılı |
| pages/owner/Owner.test.jsx | Araç sahibi: başvuru formu, başvurularım, kazanç. | 5 | Başarılı |
| components/ui/PhotoPicker.test.jsx | Fotoğraf seçici: önizleme, silme, adet sınırı. | 2 | Başarılı |

Tek tek test başlıkları Ek B'dedir.

## 6. Canlı testler

### 6.1 API sözleşmesi (çalışan backend'e karşı, 11/11 başarılı)

1. herkese açık okuma uçları beklenen biçimde döner
2. tek aracın müsaitliği: plakayla arama yöntemi (araç detay sayfası bunu kullanır)
3. örnek yorumlar: puan ortalaması ve yazar biçimi ("Ad S.")
4. koltuk filtresi (min_seats) çalışır
5. müsaitlik araması: sonuç + message alanı; hatalı tarih alan bazlı hata verir
6. yanlış parola: tek tip hata formatı
7. müşteri akışı: giriş, profil, rezervasyon listesi, fiyat önizleme
8. müşteri yönetim uçlarına giremez (403 / tek tip hata)
9. süresi dolmuş access token otomatik yenilenir ve refresh token döndürülür (rotasyon)
10. çıkıştan sonra refresh token geçersizdir
11. personel: tüm rezervasyonlar; admin: dashboard, kullanıcılar, yorumlar, mesajlar

### 6.2 Tarayıcıda akış denemeleri

| Akış | Adımlar | Sonuç |
|---|---|---|
| E-posta doğrulama | Kayıt → yanlış kod (hata mesajı) → doğru kod → giriş yapılmış ana sayfa | Başarılı |
| İki adımlı giriş | Parola → e-postaya gelen kod ekranı → giriş; biletsiz kod sayfası reddedilir | Başarılı |
| Şifremi unuttum | Giriş ekranındaki e-posta taşınır → kod + yeni parola → girişe dönüş → yeni parolayla giriş | Başarılı |
| Rezervasyon | Tarih → ek hizmet → özet → ödeme → şube onayı | Başarılı |

## 7. Hatalı durumlar ve beklenen yanıtlar

Tüm hatalar aynı biçimde döner: `{"detail": "…", "code": "…", "errors": {alan: [mesaj]}}`.

| Durum / girdi | Beklenen yanıt | Testi |
|---|---|---|
| Bozuk JSON gövdesi | 400, tek tip hata | `malformed_json_is_400_unified` |
| Kayıtta eksik alanlar | 400, her alan için ayrı mesaj | `missing_fields_reported_per_field` |
| Zayıf parola / parolalar eşleşmiyor | 400, password alanında mesaj | `weak_password_rejected`, `password_mismatch` |
| 18 yaş altı veya gelecekteki ehliyet tarihi | 400, birth_date / license_date | `underage_rejected`, `future_license_rejected` |
| Aynı e-postayla ikinci kayıt | 400, email alanında mesaj | `duplicate_email_case_insensitive` |
| Yanlış parola ve kayıtsız e-posta | 401, ikisinde de aynı mesaj | `wrong_password_and_unknown_email_same_message` |
| Token olmadan korumalı uç | 401, tek tip hata | `me_requires_auth_with_unified_error` |
| Değiştirilmiş / sahte token | 401 | `tampered_and_garbage_tokens_rejected` |
| Müşteri yönetim ucuna girmeye çalışır | 403 | `customer_cannot_use_staff_actions` |
| Başka şubenin rezervasyonu | 404 (varlığı bile gösterilmez) | `other_branch_reservation_is_404` |
| İzin verilmeyen yöntem (ör. rezervasyonda DELETE) | 405 | `method_not_allowed_405`, `put_and_delete_not_allowed` |
| JSON yerine düz metin gönderme | 415 | `unsupported_media_type_415` |
| Onaylı rezervasyonla çakışan tarih | 409, code: conflict (tarih çakışması) | `overlap_with_approved_conflicts_pending_does_not` |
| Geçersiz durum geçişi (ör. iptalden sonra teslim) | 409 | `invalid_transitions_409` |
| Aynı rezervasyonu ikinci kez ödeme | 409 | `double_payment_conflict` |
| Rezervasyonu olan aracı silme | 409 | `delete_vehicle_with_active_reservation_conflict` |
| Reddedilen kart | 400, code: payment_failed; ödeme başarısız olarak kaydedilir | `declined_card_recorded_as_failed` |
| Dakikada 5'ten fazla giriş denemesi | 429, kaç saniye sonra denenebileceği yazılır | `login_throttled_after_5_attempts` |
| Geçersiz filtre değeri (ör. min_seats=abc) | 400 | `invalid_filter_value_is_400_unified` |
| SQL injection metni ( ' OR 1=1 -- ) | Etkisiz; normal boş sonuç veya 400 | `sql_injection_strings_are_inert` |
| Beklenmeyen sunucu hatası | 500, ayrıntı gizlenir, sunucu günlüğüne yazılır | `unexpected_error_hides_details_and_logs` |
| Yanlış e-posta kodu 5 kez | Kod geçersiz olur, yeni kod istenir | `wrong_code_counts_attempts_then_locks` |

## 8. Bulunan ve düzeltilen hatalar

| # | Bulunan hata | Nasıl fark edildi | Düzeltme | Bunu koruyan test |
|---|---|---|---|---|
| 1 | Aynı araca aynı anda gelen iki onay isteği çift rezervasyona yol açabilirdi. | Eşzamanlılık testi (iki iş parçacığı) | Onay sırasında araç satırı kilitlenir (select_for_update) ve çakışma yeniden kontrol edilir. | only_one_of_two_concurrent_approvals_wins, approve_rechecks_conflict |
| 2 | Örnek veri komutu tekrar çalıştırılınca yorumlar çoğalıyordu (5 yerine 25). | Veri kontrolü | Komut, var olan kaydı tekrar oluşturmayacak şekilde düzenlendi. | seed_is_idempotent_and_users_work |
| 3 | Kayıttan sonraki 60 saniye içinde "Şifremi unuttum" kodu gönderilmiyordu (doğrulama koduyla aynı bekleme süresi). | Parola sıfırlama testi | Kodlara amaç alanı (purpose) eklendi; bekleme süresi ve kod amaç bazında ayrıldı. | reset_code_is_not_an_email_verification_code, repeated_request_within_cooldown_sends_one_mail |
| 4 | Doğum tarihi klavyeyle yazılırken yıl 0001'e dönüşebiliyordu. | Kullanıcı denemesi | Tarih alanı yazma sırasında bozulmayacak şekilde düzeltildi. | Auth.test.jsx: klavyeyle yazılan doğum tarihi bozulmadan kabul edilir |
| 5 | Kart reddedildikten sonra "tekrar dene" yapılınca rezervasyon ikinci kez oluşturulabiliyordu. | Ödeme ekranı denemesi | Oluşan rezervasyon tutuluyor; tekrar denemede yalnızca ödeme gönderiliyor. | Booking.test.jsx: kart reddedilirse rezervasyon tekrar oluşturulmaz |
| 6 | Giriş ekranındaki "Şifremi unuttum" bağlantısı, kullanıcının sonradan yazdığı e-postayı taşımıyordu. | Tarayıcıda akış denemesi | E-posta, bağlantıya tıklandığı anda okunuyor. | Tarayıcı akış denemesi (bölüm 6) |

## 9. Sınırlar ve notlar

- Eşzamanlılık testi gerçek satır kilidi gerektirdiği için PostgreSQL üzerinde çalıştırılır (proje veritabanı zaten PostgreSQL).
- Canlı API sözleşmesi testleri için backend'in çalışıyor olması gerekir; bu yüzden normal *npm test* çalıştırmasında atlanır ve ayrıca çalıştırılır.
- Testler sırasında gerçek e-posta gönderilmez: Django test çalıştırıcısı e-postaları bellekte tutar, testler kodu oradan okur.
- Testler her çalıştırmada boş bir test veritabanı (*test_rental*) oluşturur ve sonunda siler; asıl veriler etkilenmez.
- Testler şu an elle çalıştırılıyor; GitHub Actions ile her gönderimde otomatik çalıştırma (CI) ileride eklenebilir.

## Ek A — Backend test listesi

### Kayıt (`RegisterTests`, accounts) — 9 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_register_success_and_password_hashed` | Kayıt başarılı olur; parola veritabanında düz metin değil, hash olarak durur. | OK |
| `test_role_cannot_be_set_by_client` | İstemci kayıt olurken kendine rol (ör. admin) veremez. | OK |
| `test_duplicate_email_case_insensitive` | Aynı e-postayla (büyük/küçük harf fark etmeksizin) ikinci hesap açılamaz. | OK |
| `test_underage_rejected` | 18 yaşından küçük kayıt olamaz. | OK |
| `test_license_before_age_18_rejected` | 18 yaşından önce alınmış ehliyet tarihi reddedilir. | OK |
| `test_future_license_rejected` | Gelecekteki ehliyet tarihi reddedilir. | OK |
| `test_weak_password_rejected` | Zayıf parola reddedilir. | OK |
| `test_password_mismatch` | Parola ve tekrarı eşleşmezse kayıt olmaz. | OK |
| `test_missing_fields_reported_per_field` | Eksik alanlar alan bazında ayrı ayrı bildirilir. | OK |

### Giriş (`LoginTests`, accounts) — 4 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_login_returns_tokens_and_user` | Doğru bilgilerle giriş access/refresh token ve kullanıcı bilgisini döner. | OK |
| `test_wrong_password_and_unknown_email_same_message` | Yanlış parola ve kayıtlı olmayan e-posta aynı mesajı verir (hesap varlığı sızmaz). | OK |
| `test_inactive_user_cannot_login` | Pasife alınmış kullanıcı giriş yapamaz. | OK |
| `test_login_throttled_after_5_attempts` | Dakikada 5 denemeden sonra giriş 429 ile engellenir. | OK |

### Token akışı (`TokenFlowTests`, accounts) — 3 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_refresh_does_not_share_login_throttle` | Token yenileme, giriş hız sınırına takılmaz. | OK |
| `test_refresh_and_logout_blacklists` | Token yenileme çalışır; çıkışta refresh token kara listeye girer. | OK |
| `test_logout_requires_auth_and_valid_token` | Çıkış için giriş ve geçerli token gerekir. | OK |

### Profil (`MeTests`, accounts) — 3 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_me_requires_auth_with_unified_error` | Profil girişsiz istenirse tek tip 401 hatası döner. | OK |
| `test_get_and_patch_me` | Kullanıcı profilini görür ve günceller. | OK |
| `test_patch_me_validates_age` | Profil güncellemede yaş kuralı denetlenir. | OK |

### Parola değiştirme (`ChangePasswordTests`, accounts) — 3 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_change_password_success_invalidates_refresh` | Parola değişince eski refresh token'lar geçersiz olur. | OK |
| `test_wrong_old_password` | Mevcut parola yanlışsa parola değişmez. | OK |
| `test_weak_new_password` | Yeni parola zayıfsa reddedilir. | OK |

### İzin sınıfları (`PermissionClassTests`, accounts) — 2 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_role_permissions` | IsAdmin, IsStaff, IsCustomer gibi izinler rollere göre doğru karar verir. | OK |
| `test_owner_or_staff_object_permission` | Kayda yalnızca sahibi veya personel erişebilir. | OK |

### E-posta doğrulama (`EmailVerificationTests`, accounts) — 9 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_register_sends_code_and_blocks_login` | Kayıtta e-postaya kod gider; doğrulamadan giriş yapılamaz (403). | OK |
| `test_wrong_password_still_401_for_unverified` | Doğrulanmamış hesapta yanlış parola yine 401 verir. | OK |
| `test_verify_returns_tokens_and_allows_login` | Doğru kod hesabı doğrular, token döner, giriş açılır. | OK |
| `test_wrong_code_counts_attempts_then_locks` | Yanlış kod deneme hakkını azaltır; 5 denemeden sonra kod geçersiz olur. | OK |
| `test_expired_code` | Süresi dolmuş kod reddedilir. | OK |
| `test_resend_cooldown_and_new_code_replaces_old` | Yeni kod 60 saniyede bir istenebilir; yeni kod eskisini geçersiz kılar. | OK |
| `test_resend_does_not_reveal_accounts` | Kod yeniden gönderme, hesabın var olup olmadığını belli etmez. | OK |
| `test_unknown_email_and_bad_format` | Kayıtlı olmayan e-posta ve hatalı kod biçimi reddedilir. | OK |
| `test_admin_created_users_are_verified` | Admin'in oluşturduğu hesaplar doğrulanmış sayılır. | OK |

### İki adımlı giriş (`TwoStepLoginTests`, accounts) — 12 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_login_sends_code_instead_of_tokens` | Parola doğruysa token yerine e-postaya giriş kodu gider (202). | OK |
| `test_code_with_challenge_logs_in_once` | Kod + giriş bileti ile giriş yapılır; aynı kod ikinci kez kullanılamaz. | OK |
| `test_wrong_password_sends_nothing` | Yanlış parolada e-posta gönderilmez. | OK |
| `test_code_alone_or_forged_challenge_rejected` | Biletsiz kod veya sahte bilet reddedilir. | OK |
| `test_challenge_invalid_after_password_change_or_expiry` | Parola değişince veya süre dolunca giriş bileti geçersiz olur. | OK |
| `test_expired_challenge` | Süresi dolmuş giriş bileti reddedilir. | OK |
| `test_attempt_limit` | Giriş kodunda 5 deneme sınırı uygulanır. | OK |
| `test_resend_with_challenge` | Giriş kodu bilet ile yeniden gönderilebilir. | OK |
| `test_quick_second_login_reuses_valid_code` | Kısa sürede tekrar giriş denenirse geçerli kod yeniden kullanılır, e-posta yağmuru olmaz. | OK |
| `test_reserved_domain_accounts_skip_second_step` | example.com gibi e-posta alamayan adreslerde ikinci adım atlanır. | OK |
| `test_can_be_disabled_by_setting` | İkinci adım ayarla kapatılabilir. | OK |
| `test_new_registration_then_every_login_needs_code` | Yeni kayıtlı kullanıcı her girişte kod girer. | OK |

### Şifremi unuttum (`PasswordResetTests`, accounts) — 9 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_request_sends_code` | Parola sıfırlama isteği e-postaya kod gönderir. | OK |
| `test_unknown_email_gets_same_answer_and_no_mail` | Kayıtlı olmayan adrese aynı yanıt verilir, e-posta gönderilmez. | OK |
| `test_reset_changes_password_and_revokes_sessions` | Doğru kodla parola değişir, eski parola çalışmaz, açık oturumlar kapanır, kod tek kullanımlıktır. | OK |
| `test_wrong_code_counts_attempts_and_keeps_password` | Yanlış kod deneme hakkını azaltır, parola değişmez. | OK |
| `test_weak_password_rejected_without_burning_code` | Zayıf yeni parola reddedilir ama kod yanmaz. | OK |
| `test_unknown_email_confirm_fails_like_expired_code` | Kayıtlı olmayan e-postayla onay, süresi dolmuş kod gibi reddedilir. | OK |
| `test_reset_code_is_not_an_email_verification_code` | Sıfırlama kodu kayıt doğrulama kodu yerine kullanılamaz. | OK |
| `test_reset_verifies_unconfirmed_email` | Doğrulanmamış hesap parola sıfırlayınca doğrulanmış sayılır. | OK |
| `test_repeated_request_within_cooldown_sends_one_mail` | Art arda isteklerde yalnızca bir e-posta gider. | OK |

### Yönetim listeleri (`AdminListsTests`, core) — 6 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_contact_messages_admin_only` | İletişim mesajlarını yalnızca admin görür. | OK |
| `test_contact_message_retrieve_and_delete` | Admin mesajı görüntüler ve siler. | OK |
| `test_contact_messages_are_read_only_except_delete` | Mesajlar silme dışında değiştirilemez. | OK |
| `test_admin_reviews_list_filters_and_access` | Yorum listesi filtreleri ve erişim kontrolü çalışır. | OK |
| `test_admin_reviews_no_n_plus_one_and_delete_works` | Yorum listesi sabit sayıda sorguyla gelir (N+1 yok); silme çalışır. | OK |
| `test_seat_filters_and_ordering` | Koltuk sayısı filtresi ve sıralama çalışır. | OK |

### Şube yöneticisi: rezervasyonlar (`ManagerReservationTests`, core) — 13 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_manager_sees_only_own_branch_pickups_and_returns` | Şube yöneticisi yalnızca kendi şubesinden alınan / şubesine dönen rezervasyonları görür. | OK |
| `test_other_branch_reservation_is_404` | Başka şubenin rezervasyonu istenirse 404 döner. | OK |
| `test_general_reservations_endpoint_is_also_scoped_for_manager` | Genel rezervasyon ucu da şube yöneticisi için şubeyle sınırlıdır. | OK |
| `test_status_filter` | Durum filtresi çalışır. | OK |
| `test_multi_status_filter` | Birden fazla durumla filtre çalışır. | OK |
| `test_full_lifecycle_by_branch_manager` | Şube yöneticisi onay → teslim → iade akışını tamamlar. | OK |
| `test_reject_with_reason` | Ret gerekçesiyle kaydedilir. | OK |
| `test_manager_cannot_use_staff_or_admin_endpoints` | Şube yöneticisi personel / admin uçlarını kullanamaz. | OK |
| `test_customer_and_staff_cannot_use_manager_endpoints` | Müşteri ve personel şube yöneticisi uçlarını kullanamaz. | OK |
| `test_manager_without_branch_is_denied` | Şubesi atanmamış yönetici reddedilir. | OK |
| `test_admin_sees_all_branches` | Admin tüm şubeleri görür. | OK |
| `test_dashboard_counts_are_branch_scoped` | Şube panosundaki sayılar yalnızca o şubeye aittir. | OK |
| `test_me_returns_branch_for_manager` | Profil yanıtı yöneticinin şubesini içerir. | OK |

### Mesajlaşma (`MessageTests`, core) — 7 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_customer_message_goes_to_reservation_pickup_branch` | Müşteri mesajı rezervasyonun alış şubesine gider. | OK |
| `test_customer_cannot_attach_someone_elses_reservation` | Müşteri mesaja başkasının rezervasyonunu ekleyemez. | OK |
| `test_message_validation` | Mesaj alanları doğrulanır. | OK |
| `test_manager_sees_only_own_branch_messages_and_replies` | Yönetici yalnızca şubesinin mesajlarını görür ve yanıtlar. | OK |
| `test_answered_filter` | Yanıtlandı / yanıtlanmadı filtresi çalışır. | OK |
| `test_public_contact_form_unchanged_and_lands_in_general_inbox` | Herkese açık iletişim formu genel kutuya düşer. | OK |
| `test_staff_and_managers_cannot_post_customer_messages` | Personel ve yönetici müşteri adına mesaj gönderemez. | OK |

### Kullanıcı–şube ataması (`AdminUserBranchTests`, core) — 1 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_making_a_manager_requires_branch_and_other_roles_clear_it` | Yönetici yapmak için şube zorunlu; başka role geçince şube temizlenir. | OK |

### Yorum işareti (`HasReviewFlagTests`, core) — 1 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_reservation_reports_whether_customer_reviewed` | Rezervasyon yanıtı müşterinin yorum yapıp yapmadığını gösterir. | OK |

### Uçtan uca akış (`FullFlowTests`, core) — 2 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_register_to_review` | Kayıt → e-posta doğrulama → arama → fiyat → rezervasyon → ödeme → onay → teslim → iade → yorum. | OK |
| `test_seed_is_idempotent_and_users_work` | Örnek veri komutu tekrar çalışınca kayıt çoğaltmaz; hazır hesaplar giriş yapar. | OK |

### API dokümanı (`SchemaTests`, core) — 1 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_docs_and_schema_public_and_complete` | Swagger ve OpenAPI şeması açılır ve tüm uçları içerir. | OK |

### Hata biçimi (`ErrorFormatTests`, core) — 10 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_malformed_json_is_400_unified` | Bozuk JSON 400 ve tek tip hata döner. | OK |
| `test_unsupported_media_type_415` | Desteklenmeyen içerik türü 415 döner. | OK |
| `test_method_not_allowed_405` | İzin verilmeyen HTTP yöntemi 405 döner. | OK |
| `test_401_403_404_formats` | 401, 403 ve 404 hataları aynı biçimdedir. | OK |
| `test_invalid_page_is_404_unified` | Geçersiz sayfa numarası tek tip 404 döner. | OK |
| `test_throttled_429_unified` | Hız sınırı aşımı tek tip 429 döner. | OK |
| `test_validation_messages_are_turkish_and_per_field` | Doğrulama mesajları Türkçe ve alan bazındadır. | OK |
| `test_unexpected_error_hides_details_and_logs` | Beklenmeyen hatada ayrıntı gizlenir (500), sunucu günlüğüne yazılır. | OK |
| `test_integrity_error_maps_to_409` | Veritabanı bütünlük hatası 409'a çevrilir. | OK |
| `test_django_level_json_handlers` | API dışı 404 / 500 da JSON döner. | OK |

### Enjeksiyon ve girdi (`InjectionAndInputTests`, core) — 5 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_sql_injection_strings_are_inert` | SQL injection metinleri arama ve filtrelerde etkisizdir. | OK |
| `test_login_with_injection_fails_cleanly` | Girişte SQL injection denemesi temiz biçimde başarısız olur. | OK |
| `test_huge_and_weird_ids_never_500` | Çok büyük veya garip id'ler hiçbir zaman 500 vermez. | OK |
| `test_page_size_capped` | Sayfa boyutu en fazla 100 ile sınırlıdır. | OK |
| `test_throttle_cannot_be_bypassed_with_spoofed_forwarded_for` | Sahte X-Forwarded-For başlığıyla hız sınırı atlatılamaz. | OK |

### Fazla alan gönderimi (`OverpostingTests`, core) — 4 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_registration_ignores_privileged_fields` | Kayıtta yetkili alanlar (rol, is_staff) yok sayılır. | OK |
| `test_profile_update_cannot_change_role` | Profil güncellemeyle rol değiştirilemez. | OK |
| `test_reservation_ignores_status_price_owner` | Rezervasyonda istemcinin gönderdiği durum, fiyat ve sahip yok sayılır. | OK |
| `test_customer_cannot_modify_vehicle_fields_via_patch` | Müşteri PATCH ile araç bilgisi değiştiremez. | OK |

### Token güvenliği (`TokenSecurityTests`, core) — 6 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_tampered_and_garbage_tokens_rejected` | Değiştirilmiş veya anlamsız token reddedilir. | OK |
| `test_invalid_token_message_is_clean_turkish_not_dict_repr` | Geçersiz token mesajı temiz Türkçe bir cümledir. | OK |
| `test_login_failure_code_and_message` | Başarısız giriş doğru kod ve mesajla döner. | OK |
| `test_refresh_token_cannot_be_used_as_access` | Refresh token, access token yerine kullanılamaz. | OK |
| `test_deactivated_user_token_stops_working` | Pasife alınan kullanıcının token'ı çalışmaz. | OK |
| `test_password_never_in_any_response` | Parola hiçbir yanıtta yer almaz. | OK |

### Güvenlik başlıkları ve CORS (`HeadersAndCorsTests`, core) — 4 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_security_headers` | Güvenlik başlıkları (nosniff, X-Frame-Options vb.) gönderilir. | OK |
| `test_auth_and_private_responses_not_cacheable` | Giriş ve kişisel yanıtlar önbelleğe alınmaz (no-store). | OK |
| `test_cors_only_allowed_origins` | CORS yalnızca izin verilen adreslere açıktır. | OK |
| `test_only_json_renderer_no_browsable_api` | API yalnızca JSON döner; tarayıcı arayüzü kapalıdır. | OK |

### Canlı ortam ayarları (`ProdSettingsTests`, core) — 1 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_rejects_weak_secret_and_wildcard_hosts` | Zayıf SECRET_KEY veya * host ile canlı ayar açılmaz. | OK |

### Komisyon hesabı (`CommissionSplitTests`, owners) — 1 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_split_adds_up_and_rounds_commission` | Komisyon + sahip payı toplamı tutar; yuvarlama doğrudur. | OK |

### Araç sahibi kaydı (`OwnerRegisterTests`, owners) — 3 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_register_creates_owner_without_license_fields` | Araç sahibi kaydı ehliyet bilgisi istemez. | OK |
| `test_phone_required_and_validated` | Telefon zorunludur ve biçimi denetlenir. | OK |
| `test_commission_is_public` | Güncel komisyon oranı herkese açıktır. | OK |

### Araç sahibi başvurusu (`ApplicationTests`, owners) — 7 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_owner_submits_application` | Araç sahibi fotoğraflı başvuru yapar. | OK |
| `test_commission_rate_is_snapshot_at_application_time` | Komisyon oranı başvuru anındaki değerle sabitlenir. | OK |
| `test_validation` | Başvuru alanları doğrulanır. | OK |
| `test_plate_already_in_fleet_is_rejected` | Filoda olan plakayla başvurulamaz. | OK |
| `test_one_open_application_per_plate` | Aynı plaka için aynı anda tek açık başvuru olabilir. | OK |
| `test_owner_sees_only_own_applications` | Araç sahibi yalnızca kendi başvurularını görür. | OK |
| `test_withdraw_only_while_pending` | Başvuru yalnızca incelemedeyken geri çekilebilir. | OK |

### Başvuru incelemesi (`ReviewTests`, owners) — 4 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_manager_sees_only_own_branch_with_owner_contact` | Yönetici yalnızca şubesine gelen başvuruları, sahibin iletişim bilgisiyle görür. | OK |
| `test_approve_adds_vehicle_to_fleet` | Onaylanan başvurudaki araç filoya eklenir. | OK |
| `test_reject_requires_reason_and_owner_sees_it` | Ret gerekçe ister; araç sahibi gerekçeyi görür. | OK |
| `test_manager_summary_counts_pending_applications` | Şube özeti bekleyen başvuruları sayar. | OK |

### Araç sahibi yetkileri (`PermissionTests`, owners) — 2 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_role_boundaries` | Araç sahibi rolünün erişebildiği ve erişemediği uçlar. | OK |
| `test_owner_cannot_see_or_book_reservations` | Araç sahibi müşteri rezervasyonlarını göremez ve araç kiralayamaz. | OK |

### Kazanç (`EarningsTests`, owners) — 3 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_rentals_and_summary` | Kiralamalar ve kazanç özeti doğru hesaplanır. | OK |
| `test_other_owner_sees_nothing` | Başka araç sahibi bu verileri göremez. | OK |
| `test_owner_sees_delivery_photos_of_own_vehicle` | Araç sahibi kendi aracının teslim fotoğraflarını görür. | OK |

### Eşzamanlılık (`DoubleBookingRaceTests`, reservations) — 1 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_only_one_of_two_concurrent_approvals_wins` | Aynı araca çakışan iki onay aynı anda gelirse yalnızca biri başarılı olur (8 tur). | OK |

### Fiyat algoritması (`PricingTests`, reservations) — 5 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_tiers` | Günlük / haftalık / aylık fiyat kademeleri doğru seçilir. | OK |
| `test_overshoot_when_package_cheaper` | Paket daha ucuzsa (ör. 6 gün için haftalık) paket seçilir. | OK |
| `test_price_never_decreases_with_days` | Gün sayısı arttıkça toplam fiyat hiç azalmaz. | OK |
| `test_breakdown_sums_to_total` | Fiyat dökümünün toplamı toplam fiyata eşittir. | OK |
| `test_discount_percent_fixed_and_cap` | Yüzde ve sabit indirim doğru; indirim ara toplamı aşamaz. | OK |

### Fiyat teklifi ve rezervasyon (`QuoteAndCreateTests`, reservations) — 10 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_quote_computes_server_side` | Fiyat teklifi sunucuda hesaplanır. | OK |
| `test_create_and_response` | Rezervasyon oluşturulur ve 201 ile döner. | OK |
| `test_client_cannot_set_price_or_status` | İstemci fiyat veya durum belirleyemez. | OK |
| `test_auth_and_role` | Rezervasyon için giriş ve müşteri rolü gerekir. | OK |
| `test_date_rules` | Geçmiş tarih, bitişin başlangıçtan önce olması gibi tarih kuralları. | OK |
| `test_maintenance_vehicle_rejected` | Bakımdaki araç kiralanamaz. | OK |
| `test_pickup_must_be_vehicle_branch` | Alış şubesi aracın bulunduğu şube olmalıdır. | OK |
| `test_age_and_license_rules` | Kategoriye göre yaş ve ehliyet süresi kuralları. | OK |
| `test_overlap_with_approved_conflicts_pending_does_not` | Onaylı rezervasyonla çakışma 409 verir; beklemedeki talep aracı kapatmaz. | OK |
| `test_invalid_extras_and_dupes` | Geçersiz veya tekrarlanan ek hizmet reddedilir. | OK |

### Kupon (`CouponTests`, reservations) — 4 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_validate_endpoint` | Kupon doğrulama ucu çalışır. | OK |
| `test_inactive_expired_future_and_limit` | Pasif, süresi geçmiş, henüz başlamamış veya limiti dolmuş kupon reddedilir. | OK |
| `test_usage_counted_and_released_on_cancel` | Kupon kullanımı sayılır; iptalde geri alınır. | OK |
| `test_admin_only_crud` | Kupon CRUD işlemlerini yalnızca admin yapar. | OK |

### Rezervasyon erişimi (`AccessControlTests`, reservations) — 6 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_customer_sees_only_own` | Müşteri yalnızca kendi rezervasyonlarını görür. | OK |
| `test_staff_sees_all` | Personel tüm rezervasyonları görür. | OK |
| `test_customer_cannot_use_staff_actions` | Müşteri onay / teslim gibi personel işlemlerini yapamaz. | OK |
| `test_put_and_delete_not_allowed` | Rezervasyonda PUT ve DELETE kapalıdır (silinmez, iptal edilir). | OK |
| `test_list_has_no_n_plus_one` | Rezervasyon listesi sabit sayıda sorguyla gelir. | OK |
| `test_filters` | Liste filtreleri çalışır. | OK |

### Rezervasyon yaşam döngüsü (`LifecycleTests`, reservations) — 17 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_full_happy_path` | Beklemede → Onaylandı → Teslim Edildi → Tamamlandı akışı. | OK |
| `test_invalid_transitions_409` | Geçersiz durum geçişleri 409 verir. | OK |
| `test_cannot_cancel_after_delivery` | Teslimden sonra iptal edilemez. | OK |
| `test_cannot_approve_twice` | Aynı rezervasyon iki kez onaylanamaz. | OK |
| `test_approve_rechecks_conflict` | Onay anında çakışma yeniden denetlenir. | OK |
| `test_deliver_requires_start_date_and_available_vehicle` | Teslim için başlangıç günü gelmiş ve araç müsait olmalıdır. | OK |
| `test_reject_sets_reason_and_cancels` | Ret gerekçeyi kaydeder ve rezervasyonu iptal eder. | OK |
| `test_return_updates_vehicle_mileage` | İade aracın kilometresini günceller. | OK |
| `test_return_km_cannot_be_below_recorded_mileage` | İade kilometresi kayıtlı kilometreden düşük olamaz. | OK |
| `test_return_validation` | İade alanları doğrulanır. | OK |
| `test_deliver_and_return_require_photos` | Teslim ve iadede fotoğraf zorunludur. | OK |
| `test_photo_must_be_a_real_image` | Fotoğraf gerçekten bir resim olmalıdır. | OK |
| `test_at_most_eight_photos` | En fazla 8 fotoğraf yüklenebilir. | OK |
| `test_customer_sees_photos_of_own_reservation` | Müşteri kendi rezervasyonunun fotoğraflarını görür. | OK |
| `test_customer_cancel_own` | Müşteri kendi rezervasyonunu iptal eder. | OK |
| `test_patch_pending_recomputes_price` | Beklemedeki rezervasyon değişince fiyat yeniden hesaplanır. | OK |
| `test_patch_not_pending_conflict_and_self_overlap_ok` | Beklemede olmayan rezervasyon değiştirilemez; kendi tarihleriyle çakışma sayılmaz. | OK |

### Ödeme (`PaymentTests`, reservations) — 5 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_success_amount_from_server_and_no_card_stored` | Ödeme tutarı sunucudan gelir; kart numarası saklanmaz. | OK |
| `test_double_payment_conflict` | İkinci kez ödeme 409 verir. | OK |
| `test_declined_card_recorded_as_failed` | Reddedilen kart başarısız ödeme olarak kaydedilir. | OK |
| `test_card_validation` | Kart bilgileri doğrulanır. | OK |
| `test_cash_and_cancelled_and_staff_cannot_pay_for_others` | Nakit ödeme; iptal edilmiş rezervasyon ödenemez; başkası adına ödeme yapılamaz. | OK |

### Araç yorumları (`ReviewTests`, reservations) — 5 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_public_list` | Araç yorumları herkese açıktır. | OK |
| `test_requires_completed_rental_of_that_vehicle` | Yorum için o aracın tamamlanmış kiralaması gerekir. | OK |
| `test_one_review_per_rental_and_rating_average` | Kiralama başına bir yorum; puan ortalaması doğru. | OK |
| `test_rating_validation_and_other_vehicle` | Puan 1–5 aralığında olmalı; başka aracın kiralamasıyla yorum yapılamaz. | OK |
| `test_only_admin_can_delete` | Yorumu yalnızca admin silebilir. | OK |

### İletişim formu (`ContactTests`, reservations) — 1 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_public_post_validation_and_throttle` | İletişim formu doğrulanır ve hız sınırına tabidir. | OK |

### Yönetici (`AdminTests`, reservations) — 4 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_dashboard` | Admin panosu doğru sayıları döner. | OK |
| `test_admin_users` | Kullanıcı listeleme ve rol değiştirme. | OK |
| `test_admin_cannot_demote_self_and_deactivation_blocks_login` | Admin kendi yetkisini düşüremez; pasife alınan kullanıcı giremez. | OK |
| `test_admin_reservations_filters_and_access` | Admin rezervasyon listesi filtreleri ve erişimi. | OK |

### Araç API'si (CRUD) (`VehicleApiTests`, vehicles) — 18 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_public_can_list_and_retrieve` | Herkes araçları listeler ve detayını görür (GET). | OK |
| `test_list_is_paginated_and_nested` | Liste sayfalıdır; kategori ve şube bilgisi iç içe gelir. | OK |
| `test_list_query_count_is_constant` | Araç listesi sabit sayıda sorguyla gelir. | OK |
| `test_filter_ordering_search` | Filtre, sıralama ve arama çalışır. | OK |
| `test_write_requires_admin` | Araç ekleme / değiştirme / silme yalnızca admin içindir. | OK |
| `test_admin_crud_vehicle` | Admin aracı oluşturur, okur, günceller (PUT/PATCH) ve siler. | OK |
| `test_validation_errors` | Hatalı araç bilgileri alan bazında reddedilir. | OK |
| `test_cannot_overpost_id_or_created_at` | id veya oluşturma tarihi gibi alanlar gönderilerek değiştirilemez. | OK |
| `test_mileage_is_exposed_and_admin_can_set_it` | Kilometre bilgisi görünür; admin ayarlayabilir. | OK |
| `test_mileage_validation_and_ordering` | Kilometre doğrulanır ve sıralamada kullanılabilir. | OK |
| `test_image_upload_valid_and_invalid` | Geçerli görsel yüklenir; geçersiz dosya reddedilir. | OK |
| `test_delete_vehicle_with_active_reservation_conflict` | Aktif rezervasyonu olan araç silinemez (409). | OK |
| `test_delete_vehicle_with_history_conflict_via_protect` | Geçmiş kiralaması olan araç veritabanı koruması (PROTECT) ile silinemez. | OK |
| `test_delete_branch_and_category_conflicts` | Kullanılan şube ve kategori silinemez. | OK |
| `test_delete_unused_branch_and_category_ok` | Kullanılmayan şube ve kategori silinir. | OK |
| `test_category_rules_validation` | Kategori kuralları (yaş, ehliyet yılı) doğrulanır. | OK |
| `test_extra_services_visibility_and_write` | Ek hizmet görünürlüğü ve yazma yetkisi. | OK |
| `test_unknown_url_returns_json_404` | Bilinmeyen adres JSON 404 döner. | OK |

### Müsait araç arama (`AvailabilityTests`, vehicles) — 13 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_no_reservations_all_available` | Rezervasyon yoksa tüm araçlar müsaittir. | OK |
| `test_overlapping_approved_and_delivered_excluded` | Onaylı ve teslim edilmiş çakışan rezervasyonu olan araç listelenmez. | OK |
| `test_boundary_days_are_not_conflicts` | Sınır günleri çakışma sayılmaz (10'unda dönen araç 10'unda kiralanabilir). | OK |
| `test_non_blocking_statuses_ignored` | Beklemede, iptal, tamamlandı durumları aracı kapatmaz. | OK |
| `test_maintenance_excluded` | Bakımdaki araç listelenmez. | OK |
| `test_filters` | Liste filtreleri çalışır. | OK |
| `test_ordering` | Sıralama çalışır. | OK |
| `test_invalid_filter_value_is_400_unified` | Geçersiz filtre değeri tek tip 400 döner. | OK |
| `test_empty_result_has_message` | Sonuç yoksa açıklayıcı mesaj döner. | OK |
| `test_date_validation` | Arama tarihleri doğrulanır. | OK |
| `test_public_access_and_pagination` | Arama herkese açıktır ve sayfalıdır. | OK |
| `test_single_query_for_availability` | Müsaitlik tek sorguyla hesaplanır. | OK |
| `test_available_route_not_shadowed_by_detail` | /vehicles/available adresi araç detay adresiyle karışmaz. | OK |

### Veritabanı kısıtları (`ModelConstraintTests`, vehicles) — 4 test

| Test | Açıklama | Sonuç |
|---|---|---|
| `test_plate_unique` | Plaka veritabanında benzersizdir (UNIQUE). | OK |
| `test_price_must_be_positive` | Fiyat sıfırdan büyük olmalıdır (CHECK). | OK |
| `test_end_must_be_after_start` | Bitiş tarihi başlangıçtan sonra olmalıdır (CHECK). | OK |
| `test_vehicle_with_reservation_cannot_be_deleted` | Rezervasyonu olan araç veritabanında silinemez (PROTECT). | OK |

## Ek B — Frontend test listesi

### App.test.jsx — 13 test

| Grup | Test | Sonuç |
|---|---|---|
| App (duman testi) | ana sayfa: hero, rezervasyon paneli, filo vitrini, menü ve alt bilgi | OK |
| App (duman testi) | araç listesi ve detay sayfası çizilir | OK |
| App (duman testi) | /giris sayfası açılır | OK |
| App (duman testi) | /kayit sayfası açılır | OK |
| App (duman testi) | /sss sayfası açılır | OK |
| App (duman testi) | /iletisim sayfası açılır | OK |
| App (duman testi) | /hakkimizda sayfası açılır | OK |
| App (duman testi) | /kiralama-kosullari sayfası açılır | OK |
| App (duman testi) | /kvkk sayfası açılır | OK |
| App (duman testi) | /gizlilik sayfası açılır | OK |
| App (duman testi) | olmayan adres 404 sayfasını gösterir | OK |
| App (duman testi) | misafir yönetim paneline girmeye çalışırsa giriş sayfasına yönlendirilir | OK |
| App (duman testi) | bileşen vitrini (/_ui) tüm ortak bileşenlerle hatasız çizilir | OK |

### api/client.test.js — 8 test

| Grup | Test | Sonuç |
|---|---|---|
| axios istemcisi: token yenileme | Authorization başlığını access token ile ekler | OK |
| axios istemcisi: token yenileme | 401 alınca refresh ile yeniler, isteği tekrar dener ve rotasyonlu yeni refresh token kaydeder | OK |
| axios istemcisi: token yenileme | aynı anda gelen 3 istek TEK refresh isteği paylaşır (kuyruk) | OK |
| axios istemcisi: token yenileme | refresh reddedilirse oturumu kapatır, olay yayınlar ve orijinal 401 hatasını fırlatır | OK |
| axios istemcisi: token yenileme | refresh sırasında ağ hatası olursa token'ları silmez (oturum düşmez) | OK |
| axios istemcisi: token yenileme | giriş isteğindeki 401 (yanlış parola) refresh denemesini tetiklemez | OK |
| axios istemcisi: token yenileme | refresh token yoksa yenileme denemez | OK |
| axios istemcisi: token yenileme | istek en fazla bir kez yeniden denenir (sonsuz döngü yok) | OK |

### api/contract.live.test.js — 11 test

| Grup | Test | Sonuç |
|---|---|---|
| API sözleşmesi (gerçek backend) | herkese açık okuma uçları beklenen biçimde döner | Atlandı |
| API sözleşmesi (gerçek backend) | tek aracın müsaitliği: plakayla arama yöntemi (araç detay sayfası bunu kullanır) | Atlandı |
| API sözleşmesi (gerçek backend) | örnek yorumlar: puan ortalaması ve yazar biçimi ("Ad S.") | Atlandı |
| API sözleşmesi (gerçek backend) | koltuk filtresi (min_seats) çalışır | Atlandı |
| API sözleşmesi (gerçek backend) | müsaitlik araması: sonuç + message alanı; hatalı tarih alan bazlı hata verir | Atlandı |
| API sözleşmesi (gerçek backend) | yanlış parola: tek tip hata formatı | Atlandı |
| API sözleşmesi (gerçek backend) | müşteri akışı: giriş, profil, rezervasyon listesi, fiyat önizleme | Atlandı |
| API sözleşmesi (gerçek backend) | müşteri yönetim uçlarına giremez (403 / tek tip hata) | Atlandı |
| API sözleşmesi (gerçek backend) | süresi dolmuş access token otomatik yenilenir ve refresh token döndürülür (rotasyon) | Atlandı |
| API sözleşmesi (gerçek backend) | çıkıştan sonra refresh token geçersizdir | Atlandı |
| API sözleşmesi (gerçek backend) | personel: tüm rezervasyonlar; admin: dashboard, kullanıcılar, yorumlar, mesajlar | Atlandı |

### context/AuthProvider.test.jsx — 11 test

| Grup | Test | Sonuç |
|---|---|---|
| AuthProvider | refresh token yoksa doğrudan misafirdir ve ağ isteği yapmaz | OK |
| AuthProvider | sayfa yenilendiğinde refresh token ile oturumu geri yükler | OK |
| AuthProvider | refresh reddedilirse misafir olur ve token'ı temizler | OK |
| AuthProvider | ağ hatasında (yanıt yok) misafir görünür ama refresh token silinmez | OK |
| AuthProvider | login token'ları saklar ve kullanıcıyı ayarlar | OK |
| AuthProvider | register hesabı açar ama oturum açmaz (önce e-posta doğrulanmalı) | OK |
| AuthProvider | verifyEmail doğru kodda token'ları saklar ve oturum açar | OK |
| AuthProvider | logout sunucuda refresh token'ı iptal eder ve yerel oturumu kapatır | OK |
| AuthProvider | sunucu çıkışı başarısız olsa bile yerel oturum kapanır | OK |
| AuthProvider | axios interceptor oturum kapatma olayı yayınlayınca misafir olur | OK |
| AuthProvider | iki adımlı girişte login oturum açmaz; verifyLogin açar | OK |

### routes/routes.test.jsx — 11 test

| Grup | Test | Sonuç |
|---|---|---|
| PrivateRoute | misafiri giriş sayfasına yönlendirir | OK |
| PrivateRoute | oturum geri yüklenirken içeriği göstermez, yükleniyor gösterir | OK |
| PrivateRoute | giriş yapmış kullanıcıyı içeri alır | OK |
| RoleRoute | yetkisiz rol hata sayfası görmez, kendi ana sayfasına yönlendirilir | OK |
| RoleRoute | admin müşteri sayfasına girerse yönetim paneline gider | OK |
| RoleRoute | yetkili rolü içeri alır | OK |
| RoleRoute | misafir önce girişe yönlendirilir | OK |
| GuestRoute | giriş yapmış müşteriyi giriş sayfasından ana sayfaya gönderir | OK |
| GuestRoute | giriş yapmış yöneticiyi yönetim paneline gönderir | OK |
| GuestRoute | şube yöneticisi girişten sonra müşteri sayfasına değil kendi paneline gider | OK |
| GuestRoute | girişten sonra, önce gitmek istenen sayfaya geri döner | OK |

### schemas/schemas.test.js — 12 test

| Grup | Test | Sonuç |
|---|---|---|
| registerSchema | geçerli kayıt kabul edilir | OK |
| registerSchema | 18 yaşından küçük reddedilir | OK |
| registerSchema | gelecekteki ehliyet tarihi reddedilir | OK |
| registerSchema | ehliyet, 18. yaş gününden önce olamaz | OK |
| registerSchema | tüm hatalar AYNI ANDA döner: boş tarih alanı diğer kontrolleri engellemez | OK |
| registerSchema | telefon isteğe bağlı ama girilirse biçimi denetlenir | OK |
| searchSchema | geçerli arama kabul edilir | OK |
| searchSchema | bitiş başlangıçtan sonra olmalı | OK |
| searchSchema | geçmiş başlangıç, bitiş boşken de bildirilir | OK |
| searchSchema | 365 günden uzun kiralama reddedilir | OK |
| searchSchema | farklı iade şubesi seçilmişse zorunludur | OK |
| contactSchema | kısa mesaj reddedilir | OK |

### utils/errors.test.js — 8 test

| Grup | Test | Sonuç |
|---|---|---|
| parseApiError | backend formatını çözer: detail, code, alan hataları | OK |
| parseApiError | ağ hatasını (yanıt yok) anlaşılır mesaja çevirir | OK |
| parseApiError | JSON olmayan 500 yanıtında iç ayrıntı göstermez | OK |
| parseApiError | tek string olarak gelen alan hatasını diziye çevirir | OK |
| handleApiError | alan hatalarını forma yazar, toast göstermez | OK |
| handleApiError | formda olmayan alan ve non_field_errors için toast gösterir | OK |
| handleApiError | alan hatası yoksa genel mesajı (detail) toast ile gösterir | OK |
| handleApiError | silent: true ise toast göstermez | OK |

### utils/format.test.js — 8 test

| Grup | Test | Sonuç |
|---|---|---|
| tarih yardımcıları | toApiDate yerel günü korur (UTC kayması yok) | OK |
| tarih yardımcıları | fromApiDate / toApiDate gidiş-dönüş tutarlıdır | OK |
| tarih yardımcıları | formatDate Türkçe ay adı üretir | OK |
| formatPrice | backend string tutarını TL olarak gösterir | OK |
| formatPrice | boş değerde tire döner | OK |
| cleanParams | boş değerleri ayıklar, 0 ve false korunur | OK |
| sayfalama | pageCountOf DRF count değerinden sayfa sayısı üretir | OK |
| sayfalama | pageWindow ilk/son sayfayı ve boşlukları gösterir | OK |

### utils/nearestBranch.test.js — 4 test

| Grup | Test | Sonuç |
|---|---|---|
| nearestBranch | Ankara Kızılay için Esenboğa şubesini önerir | OK |
| nearestBranch | Üsküdar için Kadıköy şubesini önerir | OK |
| nearestBranch | koordinatı olmayan şubelerle sonuç döndürmez | OK |
| nearestBranch | mesafe hesabı makul (İstanbul–Ankara ≈ 350 km) | OK |

### components/booking/BookingPanel.test.jsx — 7 test

| Grup | Test | Sonuç |
|---|---|---|
| BookingPanel (rezervasyon paneli) | boş gönderimde şube ve tarih hatalarını gösterir, göndermez | OK |
| BookingPanel (rezervasyon paneli) | takvim geçmiş tarihi hiç kabul etmez (yazılsa bile boş kalır) | OK |
| BookingPanel (rezervasyon paneli) | paylaşılan bağlantıdan gelen geçmiş tarih gönderimde reddedilir | OK |
| BookingPanel (rezervasyon paneli) | başlangıç seçilince bitişi 3 gün sonrasına önerir | OK |
| BookingPanel (rezervasyon paneli) | geçerli aramada API biçiminde (YYYY-AA-GG) gönderir; aynı yere iade ve sürücü yaşı varsayılır | OK |
| BookingPanel (rezervasyon paneli) | "aynı yere iade" kapatılınca iade yeri zorunlu olur | OK |
| BookingPanel (rezervasyon paneli) | URL’den gelen başlangıç değerleriyle dolu açılır | OK |

### components/home/FleetShowcase.autoplay.test.jsx — 2 test

| Grup | Test | Sonuç |
|---|---|---|
| FleetShowcase otomatik oynatma (hareket açık) | etkin çubuk dolunca (animationend) sıradaki araca kendiliğinden geçer | OK |
| FleetShowcase otomatik oynatma (hareket açık) | fare üzerine gelince oynatma durur, ayrılınca devam eder | OK |

### components/home/FleetShowcase.test.jsx — 6 test

| Grup | Test | Sonuç |
|---|---|---|
| FleetShowcase (filo vitrini) › hareket azaltma açıkken (anlık geçiş) | yalnızca görseli olan araçları gösterir; ilkinin bilgilerini ve km değerini yazar | OK |
| FleetShowcase (filo vitrini) › hareket azaltma açıkken (anlık geçiş) | sonraki / önceki okları araçları döngüsel değiştirir | OK |
| FleetShowcase (filo vitrini) › hareket azaltma açıkken (anlık geçiş) | klavye ok tuşları ve çubuk (sekme) tıklaması çalışır | OK |
| FleetShowcase (filo vitrini) › hareket azaltma açıkken (anlık geçiş) | yalnızca etkin slayt ekran okuyucuya açıktır ve görsel alt metni taşır | OK |
| FleetShowcase (filo vitrini) › hareket azaltma açıkken (anlık geçiş) | hareket azaltma tercihinde otomatik oynatma yoktur (çubuk animasyonsuz) | OK |
| FleetShowcase (filo vitrini) | görseli olan araç yoksa bölüm hiç çizilmez | OK |

### pages/account/Account.test.jsx — 8 test

| Grup | Test | Sonuç |
|---|---|---|
| Rezervasyonlarım | aktif rezervasyonları listeler; sekme değişince durum süzgeci değişir | OK |
| Rezervasyonlarım | rezervasyon yoksa araçlara yönlendirir | OK |
| Rezervasyon detayı | şube yanıtını gösterir ve yeni mesajı rezervasyona bağlı gönderir | OK |
| Rezervasyon detayı | kısa mesajı göndermez | OK |
| Rezervasyon detayı | tamamlanan kiralama için yorum gönderir | OK |
| Rezervasyon detayı | yorum yapılmışsa formu göstermez; iptal edilmiş rezervasyonda gerekçeyi gösterir | OK |
| Rezervasyon detayı | beklemedeki rezervasyonu onayla iptal eder | OK |
| Rezervasyon detayı | başkasının rezervasyonu (404) için anlaşılır mesaj verir | OK |

### pages/account/Booking.test.jsx — 5 test

| Grup | Test | Sonuç |
|---|---|---|
| Rezervasyon akışı | tarihler bağlantıdan gelir; müsaitlik ve sunucu fiyatı gösterilir | OK |
| Rezervasyon akışı | araç doluysa devam edilemez | OK |
| Rezervasyon akışı | ek hizmet ve kupon fiyat isteğine eklenir; kartla ödeme sonrası onay gösterilir | OK |
| Rezervasyon akışı | kart reddedilirse rezervasyon tekrar oluşturulmaz; nakit ile tamamlanır | OK |
| Rezervasyon akışı | sunucunun kural hatasını (yaş) gösterir | OK |

### pages/admin/Panels.test.jsx — 5 test

| Grup | Test | Sonuç |
|---|---|---|
| Yönetim ve personel ekranları | kategori ekler; sunucunun alan hatasını ilgili alanın altında gösterir | OK |
| Yönetim ve personel ekranları | kullanıcıyı şube yöneticisi yapar (şube seçimiyle) | OK |
| Yönetim ve personel ekranları | personel bekleyen talebi onaylar | OK |
| Profilim | bilgileri API biçiminde kaydeder | OK |
| Profilim | parolayı değiştirir ve bu cihaz için yeni token'ı saklar | OK |

### pages/auth/Auth.test.jsx — 20 test

| Grup | Test | Sonuç |
|---|---|---|
| Login | boş formda alan hatalarını gösterir ve giriş denemez | OK |
| Login | geçersiz e-postayı istemcide reddeder | OK |
| Login | başarılı girişte e-postayı kırpıp login çağırır | OK |
| Login | yanlış parolada sunucu mesajını form üstünde gösterir | OK |
| Login | hız sınırı (429) mesajını gösterir | OK |
| Login | parola göster/gizle düğmesi çalışır | OK |
| Register | boş formda zorunlu alan hatalarını ve KVKK onayını ister | OK |
| Register | 18 yaşından küçükleri istemcide uyarır | OK |
| Register | klavyeyle yazılan doğum tarihi bozulmadan kabul edilir (yıl 0001 hatası yok) | OK |
| Register | takvim gelecekteki ehliyet tarihini kabul etmez | OK |
| Register | parolalar eşleşmezse uyarır ve parola gücünü gösterir | OK |
| parola gücü | kısa parola zayıf, karma uzun parola güçlü | OK |
| E-posta doğrulama akışı | kayıt sonrası doğrulama ekranına gider | OK |
| E-posta doğrulama akışı | doğrulanmamış hesapla girişte yeni kod ister ve doğrulama ekranına gider | OK |
| E-posta doğrulama akışı | kod 6 haneye ulaşınca doğrular; yanlış kodda sunucu mesajını gösterir | OK |
| E-posta doğrulama akışı | yeniden gönder: bekleme süresi dolunca kod ister | OK |
| İki adımlı giriş | parola doğruysa kod ekranına bilet ve dönüş sayfasıyla gider | OK |
| İki adımlı giriş | bilet yoksa giriş sayfasına döner | OK |
| İki adımlı giriş | kodu biletle doğrular, yeniden gönderir | OK |
| İki adımlı giriş | bilet süresi dolduysa girişe geri gönderir | OK |

### pages/auth/ForgotPassword.test.jsx — 6 test

| Grup | Test | Sonuç |
|---|---|---|
| Şifremi unuttum | giriş sayfasındaki bağlantı yazılan e-postayla sıfırlama sayfasına gider | OK |
| Şifremi unuttum | e-posta boş veya geçersizse istek göndermez | OK |
| Şifremi unuttum | giriş sayfasından gelen e-postayı doldurur, kodu ister ve kod adımına geçer | OK |
| Şifremi unuttum | parolalar eşleşmezse sunucuya gitmez | OK |
| Şifremi unuttum | doğru kodla parolayı değiştirir ve girişe e-postayla döner | OK |
| Şifremi unuttum | yanlış kodu ve zayıf parolayı sunucu mesajıyla gösterir | OK |

### pages/manager/Manager.test.jsx — 8 test

| Grup | Test | Sonuç |
|---|---|---|
| Şube paneli | özet: şube adını ve dikkat gerektiren sayıları gösterir | OK |
| Şube paneli | rezervasyonlar: bekleyeni onaylar, gerekçeyle reddeder | OK |
| Şube paneli | rezervasyonlar: durum sekmesi API süzgecine geçer; kiradaki araç kilometreyle iade alınır | OK |
| Şube paneli | rezervasyonlar: teslim fotoğrafsız tamamlanamaz, fotoğraflarla gönderilir | OK |
| Şube paneli | rezervasyonlar: fotoğrafı olan kaydın fotoğrafları açılır | OK |
| Şube paneli | araç başvuruları: bekleyenleri listeler, notla onaylar, gerekçesiz reddetmez | OK |
| Şube paneli | mesajlar: varsayılan olarak yanıt bekleyenleri getirir ve yanıt gönderir | OK |
| Şube paneli | mesajlar: yanıtlanan mesajda yanıtlayanı gösterir, yanıt kutusu çıkmaz | OK |

### pages/public/Vehicles.test.jsx — 7 test

| Grup | Test | Sonuç |
|---|---|---|
| Araç listesi sayfası | URL’deki filtreleri API’ye aktarır (paylaşılabilir bağlantı) | OK |
| Araç listesi sayfası | araç kartlarını ve fiyatları gösterir | OK |
| Araç listesi sayfası | tarih seçiliyse yalnızca müsait araç ucunu kullanır ve tarihi detay bağlantısına taşır | OK |
| Araç listesi sayfası | filtre seçilince URL güncellenir ve sayfa 1’e döner | OK |
| Araç listesi sayfası | sonuç yoksa anlaşılır mesaj verir ve filtreleri temizletir | OK |
| Araç listesi sayfası | müsait araç yoksa sunucunun mesajını gösterir | OK |
| Araç listesi sayfası | hata durumunda sunucunun tarih hatasını gösterir ve tekrar dene sunar | OK |

### pages/owner/Owner.test.jsx — 5 test

| Grup | Test | Sonuç |
|---|---|---|
| Araç sahibi | tanıtım sayfası: kazanç hesabı komisyonu düşer, kayıt sonrası yeni başvuruya gider | OK |
| Araç sahibi | özet: net ve beklenen kazancı gösterir | OK |
| Araç sahibi | başvurular: ret gerekçesini gösterir, incelemedekini geri çeker | OK |
| Araç sahibi | yeni başvuru: zorunlu alanları denetler, fotoğrafla gönderir | OK |
| Araç sahibi | kiralamalar: komisyon ve kazancı gösterir, müşteri bilgisi yoktur | OK |

### components/ui/PhotoPicker.test.jsx — 2 test

| Grup | Test | Sonuç |
|---|---|---|
| PhotoPicker | görsel olmayan dosyayı reddeder, sınırı aşmaz | OK |
| PhotoPicker | 5 MB üstü dosyayı almaz | OK |
