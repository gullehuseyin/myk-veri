import { getAuthHeaders } from './auth'

const API_BASE = import.meta.env.VITE_API_BASE ?? ''

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...init?.headers,
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error((err as { error?: string }).error ?? 'request failed')
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export type DashboardData = {
  staging: {
    configured: boolean
    maskedUrl: string | null
    reachable: string
  }
  openFindings: number
  recentScans: ScanRun[]
}

export type ScanRun = {
  id: string
  packageId: string
  packageName: string
  startedAt: string
  finishedAt: string
  outcome: 'pass' | 'fail' | 'partial'
  summary: string
}

export type Finding = {
  id: string
  title: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  steps: string
  screenshotUrl: string
  status: 'open' | 'closed'
  createdAt: string
  updatedAt: string
}

export type AuditEntry = {
  id: string
  at: string
  actor: string
  role: string
  action: string
  detail?: string
}

export type ControlPackage = {
  id: string
  name: string
  description: string
  mode: 'mock' | 'checklist'
  mockSummary?: string
  checklist?: { id: string; label: string; required: boolean }[]
}

export type SettingsData = {
  stagingBaseUrl: string | null
  stagingConfigured: boolean
  stagingError: string | null
  allowlistHint: string
}

export const api = {
  dashboard: () => request<DashboardData>('/api/dashboard'),
  settings: () => request<SettingsData>('/api/settings'),
  packages: () => request<ControlPackage[]>('/api/packages'),
  runPackage: (id: string, body: object) =>
    request<{ scan: ScanRun }>(`/api/packages/${id}/run`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  findings: () => request<Finding[]>('/api/findings'),
  createFinding: (body: Partial<Finding>) =>
    request<Finding>('/api/findings', { method: 'POST', body: JSON.stringify(body) }),
  updateFinding: (id: string, body: Partial<Finding>) =>
    request<Finding>(`/api/findings/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteFinding: (id: string) =>
    request<void>(`/api/findings/${id}`, { method: 'DELETE' }),
  audit: () => request<AuditEntry[]>('/api/audit'),
  pingStaging: () =>
    request<{ ok: boolean; status: number; error?: string }>('/api/staging/ping'),
}