import { useEffect, useState } from 'react'
import { api, type ControlPackage, type ScanRun } from '../lib/api'
import { useAuth } from '../lib/auth'

export function PackagesPage() {
  const { canRun } = useAuth()
  const [packages, setPackages] = useState<ControlPackage[]>([])
  const [checklists, setChecklists] = useState<Record<string, Record<string, boolean>>>({})
  const [lastRun, setLastRun] = useState<ScanRun | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    api.packages().then(setPackages).catch((e) => setError(e.message))
  }, [])

  async function runPackage(pkg: ControlPackage) {
    if (!canRun) {
      alert('Paket çalıştırmak için tester veya lead rolü gerekir.')
      return
    }
    setBusy(pkg.id)
    setError(null)
    try {
      const { scan } = await api.runPackage(pkg.id, {
        checklist: checklists[pkg.id] ?? {},
      })
      setLastRun(scan)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'çalıştırma hatası')
    } finally {
      setBusy(null)
    }
  }

  function toggleCheck(pkgId: string, itemId: string) {
    setChecklists((prev) => ({
      ...prev,
      [pkgId]: { ...prev[pkgId], [itemId]: !prev[pkgId]?.[itemId] },
    }))
  }

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <h1>Kontrol paketleri</h1>
          <p className="muted">Mock otomasyon veya manuel checklist</p>
        </div>
      </header>

      {error && <div className="panel danger">{error}</div>}

      {lastRun && (
        <div className="panel success">
          Son çalıştırma: <strong>{lastRun.packageName}</strong> — {lastRun.outcome} —{' '}
          {lastRun.summary}
        </div>
      )}

      <div className="stack gap">
        {packages.map((pkg) => (
          <article key={pkg.id} className="panel">
            <div className="row between">
              <div>
                <h2>{pkg.name}</h2>
                <p className="muted">{pkg.description}</p>
                <span className="pill">{pkg.mode === 'mock' ? 'Mock' : 'Checklist'}</span>
              </div>
              <button
                type="button"
                className="btn"
                disabled={!canRun || busy === pkg.id}
                onClick={() => runPackage(pkg)}
              >
                {busy === pkg.id ? 'Çalışıyor…' : 'Çalıştır'}
              </button>
            </div>
            {pkg.mode === 'mock' && pkg.mockSummary && (
              <p className="mono small">{pkg.mockSummary}</p>
            )}
            {pkg.checklist && (
              <ul className="checklist">
                {pkg.checklist.map((item) => (
                  <li key={item.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={!!checklists[pkg.id]?.[item.id]}
                        onChange={() => toggleCheck(pkg.id, item.id)}
                        disabled={!canRun}
                      />
                      {item.label}
                      {item.required && <span className="pill warn">zorunlu</span>}
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </div>
  )
}