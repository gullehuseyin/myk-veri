# Güvenlik / QA test konsolu (MVP)

Yetkili test kullanıcıları için **yalnızca staging** hedefleyen denetlenebilir bir konsol. Üretim ortamına gizli erişim veya sabitlenmiş prod URL’leri yoktur.

## Kurulum

```bash
cd security-console
cp .env.example .env
# .env içinde STAGING_BASE_URL değerini staging/test sunucunuza ayarlayın
npm install
npm run dev
```

- UI: Vite (varsayılan `http://127.0.0.1:5173`)
- BFF API: `http://127.0.0.1:8787` (Vite `/api` proxy)

## Ortam değişkenleri

| Değişken | Açıklama |
|----------|----------|
| `STAGING_BASE_URL` | Staging API kök URL’si. **Zorunlu** staging guard kurallarına uymalıdır. |
| `PORT` | BFF dinleme portu (varsayılan `8787`) |
| `STAGING_API_KEY` | (Sonraki faz) Sunucu tarafı secret; repoya eklenmez |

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

1. **Staging-only:** `STAGING_BASE_URL` üretim benzeri ana bilgisayar adlarını reddeder (`server/stagingGuard.ts`). Prod URL’leri kaynak kodda, yorumlarda veya dokümantasyonda örnek olarak bile **kullanmayın**.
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