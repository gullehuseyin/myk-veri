import { useEffect, useState } from 'react'
import { api, type SettingsData } from '../lib/api'

export function SettingsPage() {
  const [settings, setSettings] = useState<SettingsData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .settings()
      .then(setSettings)
      .catch((e) => setError(e.message))
  }, [])

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <h1>Ayarlar</h1>
          <p className="muted">Yalnızca staging uç noktası — üretim URL’leri reddedilir</p>
        </div>
      </header>

      {error && <div className="panel danger">{error}</div>}

      <section className="panel stack">
        <h2>STAGING_BASE_URL</h2>
        {!settings ? (
          <p className="muted">Yükleniyor…</p>
        ) : (
          <>
            <p className={`status ${settings.stagingConfigured ? 'ok' : 'warn'}`}>
              {settings.stagingConfigured ? 'Geçerli staging URL' : 'Yapılandırılmadı veya reddedildi'}
            </p>
            <dl className="kv">
              <dt>Görünen adres</dt>
              <dd className="mono">{settings.stagingBaseUrl ?? '—'}</dd>
              <dt>Sunucu notu</dt>
              <dd>{settings.allowlistHint}</dd>
              {settings.stagingError && (
                <>
                  <dt>Hata</dt>
                  <dd className="danger-text">{settings.stagingError}</dd>
                </>
              )}
            </dl>
            <p className="muted small">
              Ortam değişkenini BFF sürecinde ayarlayın (ör.{' '}
              <code>STAGING_BASE_URL=https://api.staging.example.test</code>). Prod benzeri
              ana bilgisayar adları kod tarafından engellenir; bu depoda üretim kimlik
              bilgisi veya URL sabitlemesi kullanmayın.
            </p>
          </>
        )}
      </section>
    </div>
  )
}