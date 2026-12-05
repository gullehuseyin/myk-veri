import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'

const links = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/packages', label: 'Kontrol paketleri' },
  { to: '/findings', label: 'Bulgular' },
  { to: '/audit', label: 'Audit günlüğü' },
  { to: '/settings', label: 'Ayarlar' },
]

export function Layout() {
  const { session, signIn, signOut } = useAuth()

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">QA</span>
          <div>
            <strong>Güvenlik test konsolu</strong>
            <p className="muted">Staging MVP</p>
          </div>
        </div>
        <nav>
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => (isActive ? 'nav active' : 'nav')}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <SessionBox session={session} signIn={signIn} signOut={signOut} />
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}

function SessionBox({
  session,
  signIn,
  signOut,
}: {
  session: { email: string; role: string } | null
  signIn: (email: string) => boolean
  signOut: () => void
}) {
  if (session) {
    return (
      <div className="session-box">
        <p className="muted small">Oturum</p>
        <p>
          {session.email} <span className="pill">{session.role}</span>
        </p>
        <button type="button" className="btn ghost" onClick={signOut}>
          Çıkış
        </button>
      </div>
    )
  }

  return (
    <form
      className="session-box"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        const email = String(fd.get('email') ?? '')
        if (!signIn(email)) {
          alert('E-posta allowlist dışında. Örnek: tester@test.local')
        }
      }}
    >
      <p className="muted small">MVP allowlist girişi</p>
      <input name="email" placeholder="tester@test.local" className="input" />
      <button type="submit" className="btn">
        Giriş
      </button>
    </form>
  )
}