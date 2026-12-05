import { useEffect, useState } from 'react'
import { api, type AuditEntry } from '../lib/api'

export function AuditPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .audit()
      .then(setEntries)
      .catch((e) => setError(e.message))
  }, [])

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <h1>Audit günlüğü</h1>
          <p className="muted">Salt okunur — paket çalıştırma ve bulgu işlemleri</p>
        </div>
      </header>

      {error && <div className="panel danger">{error}</div>}

      <section className="panel">
        {entries.length === 0 ? (
          <p className="muted">Kayıt yok.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Zaman</th>
                <th>Aktör</th>
                <th>Rol</th>
                <th>Eylem</th>
                <th>Detay</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className="mono small">{new Date(e.at).toLocaleString('tr-TR')}</td>
                  <td>{e.actor}</td>
                  <td>
                    <span className="pill">{e.role}</span>
                  </td>
                  <td className="mono">{e.action}</td>
                  <td>{e.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}