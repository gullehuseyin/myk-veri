import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
export const DATA_DIR = join(__dirname, '..', 'data')

async function ensureDataDir() {
  await mkdir(DATA_DIR, { recursive: true })
}

async function readJson<T>(name: string, fallback: T): Promise<T> {
  await ensureDataDir()
  const path = join(DATA_DIR, name)
  try {
    const raw = await readFile(path, 'utf-8')
    return JSON.parse(raw) as T
  } catch {
    await writeFile(path, JSON.stringify(fallback, null, 2), 'utf-8')
    return fallback
  }
}

async function writeJson<T>(name: string, data: T): Promise<void> {
  await ensureDataDir()
  const path = join(DATA_DIR, name)
  await writeFile(path, JSON.stringify(data, null, 2), 'utf-8')
}

export type Severity = 'low' | 'medium' | 'high' | 'critical'
export type FindingStatus = 'open' | 'closed'

export interface Finding {
  id: string
  title: string
  severity: Severity
  steps: string
  screenshotUrl: string
  status: FindingStatus
  createdAt: string
  updatedAt: string
}

export interface AuditEntry {
  id: string
  at: string
  actor: string
  role: string
  action: string
  detail?: string
}

export interface ScanRun {
  id: string
  packageId: string
  packageName: string
  startedAt: string
  finishedAt: string
  outcome: 'pass' | 'fail' | 'partial'
  summary: string
}

const defaultFindings: Finding[] = [
  {
    id: 'seed-1',
    title: 'Örnek: Yanlış yapılandırılmış çerez bayrağı',
    severity: 'medium',
    steps: '1. Staging oturum aç\n2. Set-Cookie başlıklarını incele',
    screenshotUrl: '',
    status: 'open',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
]

export async function listFindings(): Promise<Finding[]> {
  return readJson<Finding[]>('findings.json', defaultFindings)
}

export async function saveFindings(findings: Finding[]): Promise<void> {
  await writeJson('findings.json', findings)
}

export async function listAudit(): Promise<AuditEntry[]> {
  return readJson<AuditEntry[]>('audit.json', [])
}

export async function appendAudit(
  entry: Omit<AuditEntry, 'id' | 'at'>,
): Promise<AuditEntry> {
  const log = await listAudit()
  const full: AuditEntry = {
    ...entry,
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
  }
  log.unshift(full)
  await writeJson('audit.json', log)
  return full
}

export async function listScans(): Promise<ScanRun[]> {
  return readJson<ScanRun[]>('scans.json', [])
}

export async function appendScan(scan: ScanRun): Promise<void> {
  const scans = await listScans()
  scans.unshift(scan)
  await writeJson('scans.json', scans.slice(0, 50))
}