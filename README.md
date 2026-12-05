# myk veri

Bu klasörde yerel çalışma dosyalarınız durur. Güvenlik / QA test konsolu MVP’si **`security-console/`** altındadır.

## Güvenlik konsolunu yerelde çalıştırma

```bash
cd "/Users/gulle.tr/grok/myk veri/security-console"
cp .env.example .env
# .env dosyasında STAGING_BASE_URL değerini staging/test API adresinize ayarlayın (üretim URL’si kullanmayın)
npm install
npm run dev
```

- Arayüz: http://127.0.0.1:5173  
- BFF (API): http://127.0.0.1:8787 (`/api` Vite proxy üzerinden)

Kaynak: [gullehuseyin/test](https://github.com/gullehuseyin/test) dal `cursor/security-test-console-mvp-091d` → `security-console/`

Ayrıntılı güvenlik ve ortam notları için: `security-console/README.md`