# Güvenlik / QA test konsolu (MVP)

Yetkili test kullanıcıları için denetlenebilir bir konsol. Varsayılan örnek yapılandırma `https://runwayakademi.com.tr` hedefler; bu **geçici** bir canlı-site okuma testidir.

## Kurulum

```bash
cd security-console
cp .env.example .env
# Gerekirse STAGING_BASE_URL ve STAGING_GUARD_RELAXED değerlerini düzenleyin
npm install
npm run dev
```

- UI: Vite (varsayılan `http://127.0.0.1:5173`)
- BFF API: `http://127.0.0.1:8787` (Vite `/api` proxy)

## Ortam değişkenleri

| Değişken | Açıklama |
|----------|----------|
| `STAGING_BASE_URL` | BFF’nin hedeflediği site/API kök URL’si (örnek: `https://runwayakademi.com.tr`). |
| `STAGING_GUARD_RELAXED` | `true` ise staging hostname deseni zorunluluğu kalkar; yalnızca kontrollü, **salt okunur** prod QA için kullanın. |
| `PORT` | BFF dinleme portu (varsayılan `8787`) |
| `STAGING_API_KEY` | (Sonraki faz) Sunucu tarafı secret; repoya eklenmez |

### Canlı site (prod) testi — salt okunur

`.env.example` şu an canlı kök URL kullanır. Bu modda:

- Yalnızca **okuma** amaçlı kontroller yapın (dashboard, staging ping, bulguları yerel kayıt).
- Kontrol paketi **çalıştırma**, bulgu **oluşturma/güncelleme/silme** gibi yazma işlemlerini canlı ortama karşı kullanmayın; MVP rolleri geliştirme içindir.
- Gerçek staging ortamı hazır olduğunda `STAGING_BASE_URL`’i staging host’una alın ve `STAGING_GUARD_RELAXED=false` yapın (veya satırı kaldırın).

## MVP kimlik

Tarayıcıda basit e-posta allowlist:

- `viewer@test.local` — okuma
- `tester@test.local` — paket çalıştırma, bulgu CRUD
- `lead@test.local` — bulgu silme

## Modüller

- **Dashboard** — açık bulgu sayısı, son taramalar, staging durumu
- **Kontrol paketleri** — mock veya checklist çalıştırma (audit’e yazılır)
- **Bulgular** — `data/findings.json` üzerinde CRUD
- **Audit günlüğü** — salt okunur `data/audit.json`
- **Ayarlar** — yalnızca maskelenmiş `STAGING_BASE_URL` gösterimi

## Güvenlik sınırları (özet)

1. **URL guard:** `STAGING_BASE_URL` için `server/stagingGuard.ts` bariz üretim desenlerini reddeder; staging dışı host için `STAGING_GUARD_RELAXED=true` gerekir. Relaxed modda **salt okunur** QA kuralına uyun; API anahtarı veya gizli bilgi repoya eklenmez.
2. **Kimlik bilgisi yok:** Bu repoda API anahtarı, SSH veya veritabanı bağlantı dizesi yoktur.
3. **Audit:** Paket çalıştırma ve bulgu oluşturma/güncelleme/silme işlemleri append-only audit günlüğüne kaydedilir.
4. **Roller:** MVP’de istemci başlıkları (`x-test-*`) geliştirme içindir; gerçek dağıtımda SSO veya private app identity ile değiştirilmelidir.
5. **Veri:** Bulgular yerel JSON dosyasındadır; PII içermemelidir. Sandbox veri inceleme sonraki fazdadır.

## Komutlar

```bash
npm run dev          # BFF + UI
npm run build        # UI derlemesi
npm run guard:test   # staging URL guard smoke test
```

## Sonraki faz

- Gerçek ürün staging API proxy’si (sunucu tarafı `STAGING_API_KEY`)
- Otomatik DAST entegrasyonu
- CI secret scan tetikleme