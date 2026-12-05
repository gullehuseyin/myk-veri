import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type DashboardData } from '../lib/api'

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ping, setPing] = useState<string | null>(null)

  useEffect(() => {
    api
      .dashboard()
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'yüklenemedi'))
  }, [])

  async function checkStaging() {
    setPing('Kontrol ediliyor…')
    try {
      const r = await api.pingStaging()
      setPing(r.ok ? `Staging yanıt verdi (${r.status})` : `Ulaşılamadı (${r.error ?? r.status})`)
    } catch (e) {
      setPing(e instanceof Error ? e.message : 'ping hatası')
    }
  }

  if (error) {
    return (
      <div className="panel danger">
        <h1>Dashboard</h1>
        <p>API bağlantısı yok: {error}. BFF çalışıyor mu?</p>
      </div>
    )
  }

  if (!data) return <p className="muted">Yükleniyor…</p>

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Son taramalar ve staging durumu</p>
        </div>
        <Link className="btn" to="/packages">
          Paket çalıştır
        </Link>
      </header>

      <div className="grid cards">
        <article className="card">
          <h2>Açık bulgu</h2>
          <p className="stat">{data.openFindings}</p>
          <Link to="/findings">Bulgulara git →</Link>
        </article>
        <article className="card">
          <h2>Staging</h2>
          <p className={`status ${data.staging.configured ? 'ok' : 'warn'}`}>
            {data.staging.configured ? 'Yapılandırıldı' : 'Yapılandırılmadı'}
          </p>
          <p className="muted mono">{data.staging.maskedUrl ?? '—'}</p>
          <button type="button" className="btn ghost" onClick={checkStaging}>
            Bağlantıyı dene
          </button>
          {ping && <p className="small muted">{ping}</p>}
        </article>
      </div>

      <section className="panel">
        <h2>Son taramalar</h2>
        {data.recentScans.length === 0 ? (
          <p className="muted">Henüz çalıştırma yok.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Paket</th>
                <th>Sonuç</th>
                <th>Özet</th>
                <th>Tarih</th>
              </tr>
            </thead>
            <tbody>
              {data.recentScans.map((s) => (
                <tr key={s.id}>
                  <td>{s.packageName}</td>
                  <td>
                    <span className={`pill outcome-${s.outcome}`}>{s.outcome}</span>
                  </td>
                  <td>{s.summary}</td>
                  <td className="mono small">{new Date(s.finishedAt).toLocaleString('tr-TR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}