# RentGo - Frontend

Online Araç Kiralama ve Rezervasyon Sistemi arayüzü. React 18 + Vite + Tailwind CSS 4 (JavaScript).
Backend (Django REST Framework + JWT) üst klasörde (`../`) çalışır; arayüz verilerin tamamını onun API'sinden alır.
Test hesapları, API uç noktaları ve projeyi tek adımda çalıştırma: [ana README](../README.md).

## Ekranlar

| Bölüm | Adresler |
|---|---|
| Herkese açık | `/` ana sayfa, `/araclar` arama ve filtre, `/araclar/:id` araç detayı, kampanyalar, şubeler, kurumsal, SSS, iletişim |
| Hesap | `/giris`, `/giris/kod` (iki adımlı giriş), `/kayit`, `/eposta-dogrula`, `/sifremi-unuttum` |
| Müşteri | `/rezervasyon/:aracId` (fiyat teklifi ve rezervasyon), `/hesabim/...` rezervasyonlar, ödeme, mesajlar, profil |
| Personel / şube yöneticisi | `/personel`, `/sube/...` onay, fotoğraflı teslim ve iade, mesajlar, araç sahibi başvuruları |
| Araç sahibi | `/arac-sahibi/...` başvurular, kiralamalar, kazanç |
| Admin | `/yonetim/...` pano, araç, kategori, şube, ek hizmet, kupon, kullanıcı, yorum ve mesaj yönetimi |

## Kurulum ve çalıştırma

```powershell
# 1) Backend'i başlatın (proje kök klasöründen)
powershell -ExecutionPolicy Bypass -File .\scripts\start-db.ps1     # yerel PostgreSQL
.\.venv\Scripts\python manage.py runserver                  # http://localhost:8000

# 2) Frontend
cd frontend
copy .env.example .env        # VITE_API_URL=http://localhost:8000/api/v1
npm install
npm run dev                   # http://localhost:5180
```

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Üretim derlemesi (`dist/`) |
| `npm run lint` | oxlint |
| `npm test` | Birim ve bileşen testleri (Vitest) |
| `npm run test:live` | Gerçek backend'e karşı sözleşme testi (`LIVE_API=1` ile; backend çalışıyor olmalı) |

Geliştirme modunda `http://localhost:5180/_ui` adresinde tasarım sisteminin canlı vitrini vardır.

## Mimari notlar

- **API tek yerde:** sayfalar axios çağırmaz; yalnızca `src/api/*` içindeki fonksiyonlar kullanılır.
- **Token saklama:** access token yalnızca bellekte, refresh token localStorage'da (`src/api/tokenStore.js` içinde gerekçesiyle).
  401'de refresh token ile otomatik yenileme yapılır; eşzamanlı istekler tek bir yenileme isteğini paylaşır
  (backend refresh'i her kullanımda değiştirir).
- **Hata biçimi:** backend `{detail, code, errors}` döner; `src/utils/errors.js` alan hatalarını form alanlarına,
  genel hataları toast'a yazar.
- **Fiyat:** istemci tarafında hesaplanmaz, her zaman sunucudan (`/reservations/quote`) gelir.
- **Tasarım token'ları:** `src/index.css` (vurgu rengi kırmızı `#d4002a`, anlamsal renkler, boşluk ve yazı ölçüleri tek yerde).
- **İstemci doğrulaması:** `src/schemas/*` zod şemaları react-hook-form'a bağlıdır; aynı kurallar backend'de yeniden denetlenir.
- **Rol koruması:** `src/routes/RoleRoute.jsx` yetkisiz kullanıcıyı kendi paneline yönlendirir; asıl yetki kontrolü backend'dedir.

## Testler

`npm test`: 21 test dosyasında 156 test (11 canlı sözleşme testi bu çalıştırmada atlanır). Canlı testler:
`$env:LIVE_API='1'; $env:SEED_PASSWORD='SEED_PAROLANIZ'; npm run test:live` (11 test). Ayrıntılar: [`../docs/test-raporu.md`](../docs/test-raporu.md).
