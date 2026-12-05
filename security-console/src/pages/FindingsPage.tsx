import { useEffect, useState, type FormEvent } from 'react'
import { api, type Finding } from '../lib/api'
import { useAuth } from '../lib/auth'

const emptyForm = {
  title: '',
  severity: 'medium' as Finding['severity'],
  steps: '',
  screenshotUrl: '',
  status: 'open' as Finding['status'],
}

export function FindingsPage() {
  const { canEdit, canDelete } = useAuth()
  const [findings, setFindings] = useState<Finding[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState<Finding | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function reload() {
    const list = await api.findings()
    setFindings(list)
  }

  useEffect(() => {
    reload().catch((e) => setError(e.message))
  }, [])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!canEdit) {
      alert('Bulgu eklemek için tester/lead rolü gerekir')
      return
    }
    setError(null)
    try {
      if (editing) {
        await api.updateFinding(editing.id, form)
        setEditing(null)
      } else {
        await api.createFinding(form)
      }
      setForm(emptyForm)
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'kayıt hatası')
    }
  }

  async function remove(id: string) {
    if (!canDelete) return
    if (!confirm('Bulgu silinsin mi?')) return
    await api.deleteFinding(id)
    await reload()
  }

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <h1>Bulgular</h1>
          <p className="muted">JSON dosya deposu (MVP) — staging API sonraki faz</p>
        </div>
      </header>

      {error && <div className="panel danger">{error}</div>}

      {canEdit && (
        <form className="panel stack" onSubmit={onSubmit}>
          <h2>{editing ? 'Bulgu düzenle' : 'Yeni bulgu'}</h2>
          <input
            className="input"
            placeholder="Başlık"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <div className="row gap">
            <select
              className="input"
              value={form.severity}
              onChange={(e) =>
                setForm({ ...form, severity: e.target.value as Finding['severity'] })
              }
            >
              <option value="low">Düşük</option>
              <option value="medium">Orta</option>
              <option value="high">Yüksek</option>
              <option value="critical">Kritik</option>
            </select>
            <select
              className="input"
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as Finding['status'] })
              }
            >
              <option value="open">Açık</option>
              <option value="closed">Kapatıldı</option>
            </select>
          </div>
          <textarea
            className="input"
            rows={3}
            placeholder="Adımlar"
            value={form.steps}
            onChange={(e) => setForm({ ...form, steps: e.target.value })}
          />
          <input
            className="input"
            placeholder="Ekran görüntüsü URL"
            value={form.screenshotUrl}
            onChange={(e) => setForm({ ...form, screenshotUrl: e.target.value })}
          />
          <div className="row gap">
            <button type="submit" className="btn">
              {editing ? 'Güncelle' : 'Kaydet'}
            </button>
            {editing && (
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setEditing(null)
                  setForm(emptyForm)
                }}
              >
                İptal
              </button>
            )}
          </div>
        </form>
      )}

      <section className="panel">
        <table className="table">
          <thead>
            <tr>
              <th>Başlık</th>
              <th>Şiddet</th>
              <th>Durum</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {findings.map((f) => (
              <tr key={f.id}>
                <td>
                  <strong>{f.title}</strong>
                  <p className="muted small">{f.steps.slice(0, 80)}</p>
                </td>
                <td>
                  <span className={`pill sev-${f.severity}`}>{f.severity}</span>
                </td>
                <td>{f.status}</td>
                <td className="row gap nowrap">
                  {canEdit && (
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => {
                        setEditing(f)
                        setForm({
                          title: f.title,
                          severity: f.severity,
                          steps: f.steps,
                          screenshotUrl: f.screenshotUrl,
                          status: f.status,
                        })
                      }}
                    >
                      Düzenle
                    </button>
                  )}
                  {canDelete && (
                    <button type="button" className="btn danger" onClick={() => remove(f.id)}>
                      Sil
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}