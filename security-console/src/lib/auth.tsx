import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type TestRole = 'viewer' | 'tester' | 'lead'

const STORAGE_KEY = 'security-console-session'

type Session = {
  email: string
  role: TestRole
}

const defaultAllowlist: Record<string, TestRole> = {
  'viewer@test.local': 'viewer',
  'tester@test.local': 'tester',
  'lead@test.local': 'lead',
}

function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as Session
  } catch {
    return null
  }
}

const AuthContext = createContext<{
  session: Session | null
  signIn: (email: string) => boolean
  signOut: () => void
  canEdit: boolean
  canRun: boolean
  canDelete: boolean
} | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => loadSession())

  const signIn = useCallback((email: string) => {
    const role = defaultAllowlist[email.trim().toLowerCase()]
    if (!role) return false
    const next = { email: email.trim().toLowerCase(), role }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setSession(next)
    return true
  }, [])

  const signOut = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setSession(null)
  }, [])

  const value = useMemo(() => {
    const role = session?.role
    return {
      session,
      signIn,
      signOut,
      canEdit: role === 'tester' || role === 'lead',
      canRun: role === 'tester' || role === 'lead',
      canDelete: role === 'lead',
    }
  }, [session, signIn, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth outside provider')
  return ctx
}

export function getAuthHeaders(): Record<string, string> {
  const session = loadSession()
  if (!session) {
    return { 'x-test-actor': 'anonymous@test.local', 'x-test-role': 'viewer' }
  }
  return {
    'x-test-actor': session.email,
    'x-test-role': session.role,
  }
}