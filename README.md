# RentGo - Online Araç Kiralama ve Rezervasyon Sistemi

RentGo, şubeli bir araç kiralama firmasının kiralama sürecini internete taşıyan full-stack bir web uygulamasıdır.
Müşteri şube ve tarih seçip müsait araçları görür, toplam fiyatı önceden öğrenir ve rezervasyon yapar; şube çalışanları
rezervasyonları onaylar, aracı fotoğrafla teslim eder ve iade alır; bireysel araç sahipleri araçlarını komisyon
karşılığında filoya ekletip kazanç elde eder.

Depo üç katmandan oluşur:

| Katman | Klasör | Teknoloji |
|---|---|---|
| Frontend (arayüz) | `frontend/` | React 18, Vite, Tailwind CSS 4 |
| Backend (REST API) | `apps/`, `config/` | Python, Django 5.2, Django REST Framework |
| Veritabanı | `scripts/` (başlatma), `apps/*/migrations` (şema) | PostgreSQL 17 |

- Site: `http://localhost:5180`
- API dokümantasyonu (Swagger UI): `http://localhost:8000/api/docs`, şema dosyası: `docs/openapi.yml`
- Örnek istekler: `api.http` (VS Code REST Client) ya da Postman'e `docs/openapi.yml` dosyasını import edin
- Test raporu: [`docs/test-raporu.md`](docs/test-raporu.md)

## Ekran görüntüleri

| Ana sayfa | Araç listesi ve filtreler |
|---|---|
| ![Ana sayfa](docs/ekran-goruntuleri/01-ana-sayfa.png) | ![Araç listesi ve filtreler](docs/ekran-goruntuleri/02-arac-listesi.png) |

| Araç detayı | Giriş |
|---|---|
| ![Araç detayı](docs/ekran-goruntuleri/03-arac-detayi.png) | ![Giriş](docs/ekran-goruntuleri/04-giris.png) |

| Kayıt | Rezervasyonlarım |
|---|---|
| ![Kayıt](docs/ekran-goruntuleri/05-kayit.png) | ![Rezervasyonlarım](docs/ekran-goruntuleri/06-rezervasyonlarim.png) |

| Şube paneli | Araç sahibi paneli |
|---|---|
| ![Şube paneli](docs/ekran-goruntuleri/07-sube-paneli.png) | ![Araç sahibi paneli](docs/ekran-goruntuleri/08-arac-sahibi.png) |

| Yönetim paneli | Araç yönetimi |
|---|---|
| ![Yönetim paneli](docs/ekran-goruntuleri/09-yonetim-paneli.png) | ![Araç yönetimi](docs/ekran-goruntuleri/10-arac-yonetimi.png) |

| API dokümantasyonu (Swagger) | Mobil görünüm |
|---|---|
| ![API dokümantasyonu](docs/ekran-goruntuleri/11-api-dokumani.png) | <img src="docs/ekran-goruntuleri/12-mobil.png" alt="Mobil görünüm" width="260"> |

### Kullanıcı rolleri

| Rol | Yapabildikleri |
|---|---|
| Ziyaretçi | Araçları, fiyatları, şubeleri ve yorumları görür; tarih ve şubeye göre müsait araç arar; iletişim formu gönderir |
| Müşteri | E-posta doğrulamalı kayıt, rezervasyon, ödeme, iptal, tamamlanan kiralamaya yorum, şubeye mesaj |
| Araç sahibi | Aracı için fotoğraflı başvuru, başvuru takibi, aracının kiralamaları ve komisyon sonrası kazancı |
| Personel | Tüm rezervasyonları onaylar / reddeder, aracı fotoğrafla teslim eder ve iade alır |
| Şube yöneticisi | Yalnızca kendi şubesinin rezervasyonları, mesajları ve araç sahibi başvuruları |
| Admin | Araç, kategori, şube, ek hizmet ve kupon yönetimi; kullanıcı rolleri; yorum ve mesaj yönetimi; pano |

### Kullanılan teknolojiler

| Alan | Teknoloji | Kullanım amacı |
|---|---|---|
| Backend | Django 5.2, Django REST Framework 3.18 | REST API, iş kuralları, ORM, admin paneli |
| Kimlik doğrulama | djangorestframework-simplejwt 5.5 | JWT access (15 dk) / refresh (7 gün), rotasyon ve kara liste |
| Veritabanı | PostgreSQL 17, psycopg 3 | Veriler, kısıtlar, satır kilidi (`select_for_update`) |
| API dokümanı | drf-spectacular 0.30 | OpenAPI 3 şeması ve Swagger arayüzü |
| Diğer backend | django-filter, django-cors-headers, django-environ, Pillow | Filtreleme, CORS, `.env` ayarları, görsel doğrulama |
| E-posta | Gmail SMTP | Kayıt doğrulama, iki adımlı giriş ve parola sıfırlama kodları |
| Frontend | React 18, React Router 7, Vite 8 | Tek sayfa uygulama, sayfa yönlendirme, geliştirme ve derleme |
| Stil | Tailwind CSS 4 + kendi tasarım değişkenleri (`frontend/src/index.css`) | Responsive ve tutarlı arayüz; hazır şablon yok |
| Veri ve formlar | axios, TanStack Query 5, react-hook-form, zod 4 | API çağrıları, önbellek, istemci tarafı doğrulama |
| Test | Django test runner, Vitest 5, Testing Library | Backend, frontend ve canlı API testleri |

## 1. Kurulum ve çalıştırma

### Hızlı başlangıç (Windows)
Kurulum bir kez yapıldıktan sonra proje klasöründeki **`baslat.bat`** dosyasına çift tıklamak yeterlidir
(PowerShell'den: `.\baslat.ps1`). Betik sırasıyla PostgreSQL'i başlatır, bekleyen migration'ları uygular, örnek veriyi
yükler, Django'yu (8000) ve Vite'ı (5180) ayrı pencerelerde açar ve tarayıcıda siteyi açar. Kapatmak için `durdur.ps1`.
Veritabanını komut satırında açmak için `scripts\veritabani.ps1`.

### İlk kurulum

Gereksinimler: Python 3.10+, Node.js 20.19+ (22 önerilir), PostgreSQL 14+.

```powershell
# 1) backend: sanal ortam ve bağımlılıklar
python -m venv .venv
.\.venv\Scripts\Activate.ps1          # Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt

# 2) ayarlar
copy .env.example .env                # sonra .env içinde SECRET_KEY, DATABASE_URL ve SEED_PASSWORD'ü düzenleyin

# 3) veritabanı
python manage.py migrate
python manage.py seed                 # örnek veri (örnek hesaplar dahil)

# 4) backend'i çalıştır
python manage.py runserver            # http://localhost:8000

# 5) frontend (ikinci bir terminalde)
cd frontend
copy .env.example .env                # VITE_API_URL=http://localhost:8000/api/v1
npm install
npm run dev                           # http://localhost:5180
```

`SECRET_KEY` üretmek için: `python -c "import secrets; print(secrets.token_urlsafe(60))"`

### Veritabanı (PostgreSQL)
`.env` içinde: `DATABASE_URL=postgres://KULLANICI:PAROLA@localhost:5432/VERITABANI`

```sql
CREATE USER rental WITH PASSWORD 'parola' CREATEDB;   -- CREATEDB: testler geçici veritabanı açar
CREATE DATABASE rental OWNER rental ENCODING 'UTF8' TEMPLATE template0;
```

### E-posta (doğrulama, giriş ve parola sıfırlama kodları)
Kayıt, giriş ve parola sıfırlamada kullanıcıya 6 haneli kod gönderilir. `.env` içinde `EMAIL_HOST_USER` boşsa e-posta gönderilmez,
Django'nun çalıştığı terminale yazdırılır (kod oradan okunur). Gerçek gönderim için Gmail örneği:

```
EMAIL_HOST_USER=<gmail-adresiniz>
EMAIL_HOST_PASSWORD=<Google Hesabı > Güvenlik > Uygulama şifreleri ile alınan 16 haneli şifre>
DEFAULT_FROM_EMAIL=RentGo <gmail-adresiniz>
```

Docker tercih ederseniz: `docker compose up -d` (PostgreSQL 16, kullanıcı/veritabanı/parola: `rental`).
Hızlı deneme için SQLite: `DATABASE_URL=sqlite:///db.sqlite3`.

> **Önemli:** Çift rezervasyonu engelleyen satır kilitleri (`select_for_update`) yalnızca PostgreSQL'de çalışır;
> SQLite'ta kilit yoktur. Üretim ve sunumda PostgreSQL kullanın.

> **Windows + Türkçe dil notu:** PostgreSQL installer'ı `initdb` aşamasında `locale name "Turkish_Türkiye.1254"
> contains non-ASCII characters` hatasıyla veritabanını oluşturamayabilir. Çözüm: `initdb ... --locale=C -E UTF8`
> ile veri dizinini elle oluşturmak.

### Örnek hesaplar (`python manage.py seed`)

Seed komutu her rol için örnek hesap açar: admin, personel, müşteri, dört şube yöneticisi ve araç sahibi. Hesapların ortak
parolası `.env` dosyasındaki `SEED_PASSWORD` değeridir; depoda parola bulunmaz. Hesap adresleri komut bitince terminale yazılır.

Seed ayrıca 4 kategori, 4 şube, 12 araç, 4 ek hizmet, 2 kupon (`HOSGELDIN10` %10, `INDIRIM200` 200 TL), 5 örnek yorum
ve şubelere gelmiş 5 örnek müşteri mesajı yükler. Araç sahibinin iki başvurusu vardır: Kadıköy şubesince onaylanıp filoya
eklenmiş bir Renault Clio (bir tamamlanmış, fotoğraflı ve bir onaylı kiralamasıyla) ve inceleme bekleyen bir Hyundai i20.
Komut tekrar çalıştırılabilir; kayıtları çoğaltmaz.

`example.com` adresli bu hesaplar e-posta alamayacağı için girişte e-posta kodu istemez. Kendi e-posta adresinizle
açtığınız hesaplarda kayıt doğrulaması ve her girişte e-posta kodu istenir.

### Testler

| Test grubu | Komut | Son sonuç |
|---|---|---|
| Backend (Django) | `python manage.py test` | 234 test, hepsi başarılı |
| Frontend (Vitest) | `cd frontend; npm test` | 163 test başarılı (11 canlı test bu çalıştırmada atlanır) |
| Canlı API sözleşmesi | `cd frontend; $env:LIVE_API='1'; $env:SEED_PASSWORD='SEED_PAROLANIZ'; npm run test:live` | 11 test başarılı (backend çalışıyor olmalı) |
| Kod denetimi / derleme | `cd frontend; npm run lint; npm run build` | 0 hata / derleme başarılı |

Tek uygulamanın testleri: `python manage.py test apps.reservations`. Testler kimlik doğrulama, e-posta kodları, yetki
kontrolleri, fiyat hesabı, tarih çakışması, durum geçişleri, CRUD, güvenlik ayarları, uçtan uca senaryo (kayıttan yoruma)
ve PostgreSQL'de gerçek eşzamanlılık testini kapsar. Test listesi, sonuçlar ve test sırasında bulunup düzeltilen hatalar:
[`docs/test-raporu.md`](docs/test-raporu.md).

### Dil desteği (Türkçe / İngilizce)

Site Türkçe açılır; üst menüdeki **TR | EN** düğmesiyle İngilizceye geçilir. Seçim tarayıcıda saklanır.

- Arayüz metinleri: `frontend/src/i18n/en.json` (anahtar Türkçe metindir). Kodda `tx('Giriş Yap')` ile kullanılır; karşılığı yoksa Türkçesi görünür. Eksik çeviri olursa frontend testi hata verir.
- Tarih ve fiyat biçimi seçilen dile göre değişir.
- API mesajları ve e-postalar: frontend her istekte `Accept-Language` başlığını gönderir; backend mesajı `apps/core/i18n.py` ile çevirir.
- Kullanıcıların yazdığı yorum ve mesajlar ile şube adları çevrilmez.

| İngilizce ana sayfa | İngilizce yönetim paneli |
|---|---|
| ![İngilizce ana sayfa](docs/ekran-goruntuleri/13-ingilizce-ana-sayfa.png) | ![İngilizce yönetim paneli](docs/ekran-goruntuleri/14-ingilizce-yonetim-paneli.png) |

### Bakım
- Süresi dolmuş JWT kayıtlarını temizlemek için (zamanlanmış görev önerilir): `python manage.py flushexpiredtokens`
- Şemayı yeniden üretmek için: `python manage.py spectacular --file docs/openapi.yml --validate --fail-on-warn`

## 2. Klasör yapısı

```
config/                  ayarlar (settings/base.py, dev.py, prod.py), kök urls.py
apps/
  accounts/              özel User modeli, JWT, e-posta kodları, permissions.py (IsAdmin, IsStaff, IsCustomer, ...)
  vehicles/              Category, Branch, Vehicle; müsaitlik araması (selectors.py)
  reservations/          Reservation, ExtraService, Payment, Coupon, ReservationPhoto; pricing.py + services.py
  reviews/               Review
  owners/                araç sahibi programı: VehicleApplication, komisyon ve kazanç
  core/                  ContactMessage, panolar, hata yöneticisi (exceptions.py), sayfalama, güvenlik middleware'i, seed
frontend/
  src/api/               axios istemcisi ve uç nokta fonksiyonları
  src/components/        ortak arayüz bileşenleri (ui/) ve sayfa parçaları
  src/pages/             sayfalar: public, auth, account, staff, manager, owner, admin
  src/routes/            adres tablosu ve rol korumaları (PrivateRoute, RoleRoute, GuestRoute)
  src/schemas/           zod doğrulama şemaları
docs/                    openapi.yml, test raporu, ekran görüntüleri
scripts/                 PostgreSQL başlat / durdur, veritabanı konsolu
baslat.bat, baslat.ps1   projeyi tek adımda çalıştırır; durdur.ps1 kapatır
api.http                 örnek istekler
```

Backend'de her uygulamada aynı katmanlar vardır: `models.py` (veri) · `serializers.py` (doğrulama/çıktı) ·
`services.py` (yazma ve iş kuralları) · `selectors.py` (okuma sorguları) · `views.py` (ince, HTTP katmanı) · `urls.py` ·
`tests.py`. Frontend ayrıntıları: [`frontend/README.md`](frontend/README.md).

## 3. API genel kuralları

**Taban adres:** `/api/v1` · **Biçim:** JSON (görsel yükleme hariç: `multipart/form-data`) · **Tarih:** `YYYY-AA-GG` · **Para:** string, 2 ondalık (`"1500.00"`)

**Kimlik doğrulama:** `POST /auth/login` → `access` (15 dk) + `refresh` (7 gün). Her istekte `Authorization: Bearer <access>`.
Access süresi dolunca (401) `POST /auth/refresh` ile yenileyin; refresh her kullanımda yenilenir (eskisi geçersiz olur).
Çıkışta `POST /auth/logout` refresh token'ı iptal eder.

**Sayfalama:** liste uçları `{"count": 12, "next": "...?page=2", "previous": null, "results": [...]}` döner.
`?page=2&page_size=20` (en fazla 100). Kategori, şube ve ek hizmet listeleri sayfasızdır (düz dizi).

**Filtre / sıralama / arama:** `?ordering=-daily_price`, `?search=toyota`, uca özgü filtreler aşağıda.

**Tek tip hata formatı:**
```json
{
  "detail": "Girilen bilgilerde hata var.",
  "code": "validation_error",
  "errors": { "email": ["Bu e-posta adresi zaten kayıtlı."], "birth_date": ["Kayıt için en az 18 yaşında olmalısınız."] }
}
```
Alan hataları `errors` içinde alan adına göre gelir (form alanlarının altında gösterin). Alana bağlı olmayan hatalar
`errors.non_field_errors` içindedir. Diğer hatalarda `errors` boş `{}` olur ve gösterilecek mesaj `detail`dir.

| Kod | Anlamı | `code` değerleri |
|---|---|---|
| 400 | Doğrulama hatası | `validation_error`, `parse_error`, `invalid_token`, `payment_failed` |
| 401 | Giriş gerekli / token geçersiz | `not_authenticated`, `token_not_valid`, `no_active_account` |
| 403 | Yetkiniz yok | `permission_denied` |
| 404 | Bulunamadı (başkasının rezervasyonu da 404 döner) | `not_found` |
| 409 | İş kuralı çakışması | `conflict`, `vehicle_unavailable`, `invalid_transition`, `already_paid`, `already_reviewed`, `protected`, `integrity_error`, `self_demotion` |
| 429 | Çok fazla istek | `throttled` |
| 500 | Sunucu hatası (ayrıntı verilmez) | `server_error` |

**Hız sınırları:** giriş dakikada 5, kayıt saatte 10, iletişim saatte 5 (IP başına). Genel: anonim 2000/saat, kullanıcı 5000/saat.

## 4. Endpoint tablosu

Yetki: **Herkes** (giriş gerekmez) · **Giriş** (herhangi bir kullanıcı) · **Müşteri** · **Staff** (personel veya admin) ·
**Şube** (şube yöneticisi: yalnızca kendi şubesi; admin de girer ve tüm şubeleri görür) · **Admin**

| Metot | Yol | Yetki | Açıklama |
|---|---|---|---|
| POST | `/auth/register` | Herkes | Müşteri hesabı oluştur (18+ yaş, ehliyet tarihi zorunlu) |
| POST | `/auth/verify-email` | Herkes | `{email, code}` → e-postayı doğrular, access/refresh + kullanıcı döner |
| POST | `/auth/resend-verification` | Herkes | Yeni doğrulama kodu gönderir (dakikada bir) |
| POST | `/auth/login` | Herkes | E-posta + parola → e-postaya giriş kodu + `202 {challenge}` (example.com hesapları: doğrudan 200 token; doğrulanmamış hesap: 403 `email_not_verified`) |
| POST | `/auth/login/verify` | Herkes | `{challenge, code}` → access/refresh + kullanıcı |
| POST | `/auth/login/resend` | Herkes | `{challenge}` → yeni giriş kodu (dakikada bir) |
| POST | `/auth/password-reset` | Herkes | `{email}` → parola sıfırlama kodu gönderir (hesap varlığı sızdırılmaz) |
| POST | `/auth/password-reset/confirm` | Herkes | `{email, code, new_password}` → parolayı değiştirir, tüm oturumları kapatır |
| POST | `/auth/refresh` | Herkes | Access token yenile |
| POST | `/auth/logout` | Giriş | Refresh token'ı iptal et (204) |
| GET, PATCH | `/auth/me` | Giriş | Profilim / profil güncelle |
| POST | `/auth/change-password` | Giriş | Parola değiştir (diğer oturumlar kapanır; bu cihaz için yeni access/refresh döner) |
| GET | `/vehicles` | Herkes | Liste: `brand, category, branch, body_type, transmission, fuel, status, year, seats, min_seats, min_price, max_price, search, ordering` |
| GET | `/vehicles/{id}` | Herkes | Detay (`avg_rating`, `review_count` dahil) |
| GET | `/vehicles/available` | Herkes | `start`, `end` zorunlu + `pickup_branch, category, body_type, transmission, fuel, seats, min_seats, min_price, max_price, ordering` |
| POST, PUT, PATCH, DELETE | `/vehicles`, `/vehicles/{id}` | Admin | Araç yönetimi (silme: aktif rezervasyon varsa 409) |
| GET | `/categories`, `/categories/{id}` | Herkes | Kategoriler |
| GET | `/branches`, `/branches/{id}` | Herkes | Şubeler (`?city=`) |
| GET | `/extra-services`, `/extra-services/{id}` | Herkes | Ek hizmetler (yalnızca aktifler) |
| POST, PUT, PATCH, DELETE | `/categories`, `/branches`, `/extra-services` (+`/{id}`) | Admin | Yönetim |
| POST | `/reservations/quote` | Giriş | Fiyat önizleme (kayıt oluşturmaz) |
| POST | `/reservations` | Müşteri | Rezervasyon oluştur (durum: Beklemede) |
| GET | `/reservations` | Giriş | Müşteri: kendi kayıtları; şube yöneticisi: kendi şubesininkiler; Staff/Admin: hepsi. Filtre: `status, statuses` (virgüllü, örn. `pending,approved`), `vehicle, start_from, start_to, end_from, end_to`. Yanıtta `has_review` |
| GET, PATCH | `/reservations/{id}` | Sahibi / Staff | Detay / değiştir (yalnızca Beklemede) |
| POST | `/reservations/{id}/cancel` | Sahibi / Staff | İptal (Beklemede veya Onaylandı iken) |
| POST | `/reservations/{id}/pay` | Sahibi | Ödeme (kart veya şubede nakit) |
| POST | `/reservations/{id}/approve` | Staff | Beklemede → Onaylandı |
| POST | `/reservations/{id}/reject` | Staff | Beklemede → İptal (`reason`) |
| POST | `/reservations/{id}/deliver` | Staff | Onaylandı → Teslim Edildi (araç Kirada). multipart: en az 1 `photos` zorunlu |
| POST | `/reservations/{id}/return` | Staff | Teslim Edildi → Tamamlandı (`return_km`, `damage_note`, en az 1 `photos`; araç Müsait) |
| POST | `/coupons/validate` | Giriş | Kupon kodunu doğrula |
| GET, POST, PUT, PATCH, DELETE | `/coupons`, `/coupons/{id}` | Admin | Kupon yönetimi |
| GET | `/vehicles/{id}/reviews` | Herkes | Araç yorumları |
| POST | `/vehicles/{id}/reviews` | Müşteri | Yorum (kiralamayı tamamlamış olmalı; kiralama başına 1) |
| DELETE | `/reviews/{id}` | Admin | Yorum sil |
| POST | `/contact` | Herkes | İletişim mesajı (şubesiz; genel kutuya, yalnızca admin görür) |
| GET, POST | `/messages` | Müşteri | Mesajlarım ve şubenin yanıtları (`?reservation=`) / şubeye mesaj (`reservation` verilirse alış şubesine gider) |
| GET | `/manager/dashboard` | Şube | Duruma göre rezervasyon sayıları, bugünkü teslim/iade, yanıt bekleyen mesaj |
| GET | `/manager/reservations`, `/manager/reservations/{id}` | Şube | Şubeden alınan veya şubeye iade edilecek rezervasyonlar (başka şubeninki 404) |
| POST | `/manager/reservations/{id}/approve`, `/reject`, `/deliver`, `/return` | Şube | Durum ilerletme (kurallar personelle aynı) |
| GET | `/manager/messages`, `/manager/messages/{id}` | Şube | Şubeye gelen mesajlar (`answered=true/false`, `search`) |
| POST | `/manager/messages/{id}/reply` | Şube | Yanıtla (bir kez; ikinci yanıt 409). Müşteri yanıtı hesabında görür |
| GET | `/manager/vehicle-applications`, `/manager/vehicle-applications/{id}` | Şube | Şubeye gelen araç sahibi başvuruları (`status`, `search`); sahibin iletişim bilgisi dahil |
| POST | `/manager/vehicle-applications/{id}/approve` | Şube | İncelemede → Onaylandı; araç bu şubede filoya eklenir (`note` isteğe bağlı) |
| POST | `/manager/vehicle-applications/{id}/reject` | Şube | İncelemede → Reddedildi (`reason` zorunlu, sahibe gösterilir) |
| POST | `/auth/register-owner` | Herkes | Araç sahibi hesabı (telefon zorunlu; doğum/ehliyet tarihi yok) |
| GET | `/owner/commission` | Herkes | Güncel komisyon oranı (%) |
| GET, POST | `/owner/applications` | Araç sahibi | Başvurularım / yeni başvuru (multipart, `photo` zorunlu) |
| POST | `/owner/applications/{id}/withdraw` | Araç sahibi | Başvuruyu geri çek (yalnızca İncelemede) |
| GET | `/owner/rentals` | Araç sahibi | Araçlarımın kiralamaları: bedel, komisyon, kalan, teslim/iade fotoğrafları (müşteri bilgisi yok) |
| GET | `/owner/summary` | Araç sahibi | Kazanç özeti: brüt, komisyon, net, beklenen; başvuru ve araç sayıları |
| GET | `/admin/dashboard` | Admin | Toplam araç, aktif rezervasyon, aylık gelir, en çok kiralanan araçlar |
| GET | `/admin/users`, `/admin/users/{id}` | Admin | Kullanıcılar (`role, is_active, search`) |
| PATCH | `/admin/users/{id}` | Admin | Rol değiştir / pasife al. `role: manager` için `branch` zorunlu |
| GET | `/admin/reservations`, `/admin/reservations/{id}` | Staff | Tüm rezervasyonlar (durum/tarih filtresi) |
| GET, DELETE | `/admin/contact-messages`, `/admin/contact-messages/{id}` | Admin | Tüm mesajlar (`branch, answered, search`) |
| POST | `/admin/contact-messages/{id}/reply` | Admin | Mesajı yanıtla |
| GET | `/admin/reviews`, `/admin/reviews/{id}` | Admin | Tüm yorumlar (`rating, vehicle, search`); silmek için `DELETE /reviews/{id}` |

## 5. İş kuralları

- **E-posta doğrulama:** kayıt (müşteri ve araç sahibi) hesabı açar ama oturum açmaz; e-postaya 6 haneli kod gider.
  Kod veritabanında düz metin değil, HMAC özeti olarak tutulur; 15 dakika geçerlidir, 5 hatalı denemeden sonra geçersiz olur.
  Yeni kod dakikada bir istenebilir ve öncekini geçersiz kılar. Kod doğrulanmadan giriş yapılamaz (403 `email_not_verified`);
  doğru kod girilince kullanıcı doğrudan giriş yapmış olur. Admin/personel hesapları ve örnek veriler doğrulanmış gelir.
- **İki adımlı giriş:** parola doğruysa oturum hemen açılmaz; e-postaya 6 haneli giriş kodu gider ve istemciye 15 dakika
  geçerli imzalı bir giriş bileti (`challenge`) verilir. Kod yalnızca bu biletle birlikte kabul edilir: e-postayı ele geçiren
  parolayı bilmeden, parolayı bilen e-postaya erişmeden giremez. Parola değişince eski biletler geçersizleşir.
  E-posta alamayan ayrılmış alan adlarındaki (`example.com`, RFC 2606) hesaplarda ikinci adım uygulanmaz; bu adreslerle
  kendi kendine kayıt olunamaz (kayıt doğrulaması gerekir). `LOGIN_CODE_REQUIRED=False` ile tamamen kapatılabilir.
  Parola değiştirilince diğer oturumlar kapanır, bu cihaz yeni token alır (yeniden kod istenmez).
- **Şifremi unuttum:** giriş sayfasındaki bağlantıyla e-postaya 6 haneli sıfırlama kodu gider (15 dakika, 5 deneme).
  Kayıtlı olmayan adres için de aynı yanıt döner; hesabın varlığı sızmaz. Sıfırlama kodu ayrı bir anahtarla özetlenir,
  giriş veya kayıt doğrulama kodu yerine kullanılamaz. Yeni parola kaydedilince tüm cihazlardaki oturumlar kapanır.
- **Fiyat sunucuda hesaplanır.** İstemci tutar gönderemez (gönderilse yok sayılır). Toplam = kademeli kira bedeli + ek hizmetler − kupon.
  Kademeli bedel: süre, günlük / haftalık (7 gün) / aylık (30 gün) paketlerin **en ucuz kombinasyonuyla** karşılanır
  (örn. 9 gün = 1 hafta + 2 gün; 6 günlük kiralamada haftalık paket günlük toplamdan ucuzsa o seçilir).
  Yanıtta `pricing_breakdown` ile paket dökümü gelir.
- **Müsaitlik:** Bakımda olmayan ve aralıkla çakışan *Onaylandı / Teslim Edildi* rezervasyonu olmayan araçlar.
  Sınır günleri çakışma sayılmaz (10'unda dönen araç 10'unda yeniden kiralanabilir).
  Beklemede olan talep aracı bloke etmez; çift rezervasyon **onay anında** kilit altında yeniden denetlenir (409).
- **Sürücü uygunluğu:** Yaş ve ehliyet süresi, kategorinin kurallarını kiralama **başlangıç tarihinde** sağlamalı.
- **Durum makinesi:** `Beklemede → Onaylandı → Teslim Edildi → Tamamlandı`; `Beklemede/Onaylandı → İptal`.
  Geçersiz geçiş 409 (`invalid_transition`). Teslimden sonra iptal edilemez.
- **Kupon:** aktif, tarih aralığında ve limiti dolmamış olmalı. Rezervasyonda sayaç artar, iptal/redde geri alınır.
- **Ödeme:** tutar sunucudaki toplamdır; kart numarası/CVV saklanmaz (yalnızca son 4 hane).
  Reddedilen kart 400 `payment_failed` döner ve kayıt `failed` olarak tutulur.
- **Şube yöneticisi:** her kullanıcı en fazla bir şubeye bağlıdır (`User.branch`). Bir rezervasyon, alış VEYA iade şubesi
  yöneticinin şubesiyse onu ilgilendirir. Müşterinin bir rezervasyon için yazdığı mesaj alış şubesine düşer.
  Kapsam sunucuda uygulanır: başka şubenin kaydı listede görünmez, doğrudan istenirse 404 döner.
- **Araç sahibi programı:** bireysel araç sahibi (`role: owner`) aracını en yakın şubeye başvurarak kiraya verir. Başvuruyu
  yalnızca o şubenin yöneticisi (veya admin) onaylar/reddeder. Onayda araç başvurudaki bilgiler, fiyat ve fotoğrafla o şubede
  filoya eklenir (haftalık = günlük × 6, aylık = günlük × 22). Aynı plaka için aynı anda tek açık başvuru olabilir; filodaki
  plakayla başvurulamaz. **Komisyon:** RentGo, kiralama bedeli (`base_price`; ek hizmetler hariç, kampanya indirimi öncesi)
  üzerinden başvuru anında sabitlenen oranda (`OWNER_COMMISSION_RATE`, varsayılan %20) komisyon alır; kalanı sahibe aittir.
  Kazanç yalnızca tamamlanan kiralamalardan sayılır. Araç sahibi müşteri rezervasyon listesini göremez ve araç kiralayamaz.
- **Teslim/iade fotoğrafı:** teslimde ve iadede aracın en az 1, en fazla 8 fotoğrafı zorunludur (jpg/png/webp, 5 MB).
  Fotoğraflar `ReservationPhoto` olarak saklanır; müşteri kendi rezervasyonunda, araç sahibi kendi aracının kiralamasında görür.
- **Silme koruması:** rezervasyonu olan araç/şube/kategori silinemez (409). Geçmiş kayıtlar bozulmasın diye aracı silmek yerine
  `status: "maintenance"` yapın.

## 6. Örnek istek / yanıtlar

**Giriş**
```http
POST /api/v1/auth/login
{ "email": "<e-posta>", "password": "<parola>" }
```
```json
{
  "refresh": "eyJ...", "access": "eyJ...",
  "user": { "id": 3, "email": "<e-posta>", "first_name": "Cem", "last_name": "Müşteri", "role": "customer", "...": "..." }
}
```
Hatalı giriş → `401 {"detail": "E-posta veya parola hatalı.", "code": "no_active_account", "errors": {}}`

**Müsait araç arama**
```http
GET /api/v1/vehicles/available?start=2026-11-10&end=2026-11-14&category=1&ordering=daily_price
```
```json
{
  "count": 3, "next": null, "previous": null, "message": null,
  "results": [ { "id": 2, "brand": "Renault", "model": "Clio", "plate": "34 ABC 102", "daily_price": "950.00",
                 "weekly_price": "5700.00", "monthly_price": "20900.00", "status": "available",
                 "category": { "id": 1, "name": "Ekonomi", "min_age": 18, "min_license_years": 0 },
                 "branch": { "id": 2, "name": "Kadıköy", "city": "İstanbul" }, "avg_rating": null, "review_count": 0, "...": "..." } ]
}
```
Sonuç yoksa `results: []` ve `message: "Seçtiğiniz tarih aralığı ... bulunamadı..."` döner.

**Fiyat önizleme**
```http
POST /api/v1/reservations/quote
{ "vehicle": 1, "pickup_branch": 1, "return_branch": 2, "start_date": "2026-11-10", "end_date": "2026-11-19",
  "extras": [{ "extra_service": 1, "quantity": 1 }], "coupon_code": "HOSGELDIN10" }
```
```json
{
  "days": 9,
  "base_price": "8800.00",
  "pricing_breakdown": [ { "unit": "weekly", "count": 1, "unit_price": "6600.00", "subtotal": "6600.00" },
                         { "unit": "daily",  "count": 2, "unit_price": "1100.00", "subtotal": "2200.00" } ],
  "extras_price": "720.00",
  "extras": [ { "extra_service": 1, "name": "Bebek koltuğu", "quantity": 1, "unit_price": "80.00", "line_total": "720.00" } ],
  "subtotal": "9520.00", "coupon_code": "HOSGELDIN10", "discount_amount": "952.00", "total_price": "8568.00"
}
```
`POST /reservations` aynı gövdeyle `201` ve rezervasyon nesnesini döner (`status: "pending"`, `is_paid: false`).

**Araç dolu** → `409 {"detail": "Araç seçilen tarihlerde müsait değil.", "code": "vehicle_unavailable", "errors": {}}`

**Yaş/ehliyet yetersiz** → `400 {"detail": "Girilen bilgilerde hata var.", "code": "validation_error",
"errors": {"non_field_errors": ["'Premium' kategorisi için en az 25 yaşında olmalısınız."]}}`

**Ödeme**
```http
POST /api/v1/reservations/12/pay
{ "method": "card", "card_number": "4242 4242 4242 4242", "card_expiry": "12/30", "card_cvv": "123" }
```
```json
{ "id": 7, "reservation": 12, "amount": "8568.00", "method": "card", "status": "success",
  "card_last4": "4242", "transaction_ref": "RG-9F2C41AB07D3E5A19C60", "paid_at": "2026-11-01T10:15:00Z" }
```

**Görsel yükleme (Admin):** `PATCH /vehicles/{id}` ile `multipart/form-data`, alan adı `image` (jpg/png/webp, en fazla 5 MB).
Yanıttaki `image` alanı tam URL'dir. Görseller geliştirmede `http://localhost:8000/media/...` adresinden sunulur.

## 7. Güvenlik özeti

- Parolalar Django PBKDF2 hasher'ı ile saklanır; güçlü parola politikası zorunludur.
- JWT access 15 dk; refresh token rotasyonu ve kara liste (çıkış / parola değişimi / pasife alma ile iptal).
- E-posta doğrulamalı kayıt, e-posta koduyla iki adımlı giriş ve e-posta koduyla parola sıfırlama. Kodlar HMAC özeti
  olarak saklanır, 15 dakika geçerlidir, 5 hatalı denemede geçersiz olur.
- Giriş ve hata mesajları hesap varlığını sızdırmaz; giriş/kayıt/iletişim uçlarında hız sınırı vardır.
- Tüm doğrulama sunucuda yapılır; serializer alan beyaz listeleri aşırı alan gönderimini (over-posting) engeller.
- Yalnızca ORM / parametreli sorgu kullanılır (SQL injection); görseller uzantı, boyut ve gerçek içerik bakımından doğrulanır.
- CORS yalnızca `CORS_ALLOWED_ORIGINS` listesindeki adreslere açıktır; güvenlik başlıkları ve `no-store` önbellek başlığı eklenir.
- Üretim ayarları (`DJANGO_SETTINGS_MODULE=config.settings.prod`): `DEBUG=False`, zorunlu `ALLOWED_HOSTS`,
  HTTPS yönlendirmesi, HSTS, güvenli çerezler; zayıf `SECRET_KEY` veya `*` host ile uygulama hiç açılmaz.
  Ters proxy arkasında `NUM_PROXIES` ayarlanmalıdır (aksi halde sahte `X-Forwarded-For` ile hız sınırı atlatılabilir).
- Hız sınırı sayaçları yerel önbellekte tutulur; birden fazla sunucuda Redis gibi paylaşımlı bir önbelleğe taşıyın.
- Kayıt ekranı "e-posta zaten kayıtlı" mesajı verir (kullanıcı deneyimi için kabul edilmiş bir ödünleşim).
