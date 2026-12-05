import cors from 'cors'
import express from 'express'
import {
  appendAudit,
  appendScan,
  listAudit,
  listFindings,
  listScans,
  saveFindings,
  type Finding,
  type Severity,
} from './store.ts'
import { assertStagingBaseUrl, maskStagingUrl } from './stagingGuard.ts'
import { CONTROL_PACKAGES } from './controlPackages.ts'

const PORT = Number(process.env.PORT ?? 8787)

function stagingGuardRelaxed(): boolean {
  const v = process.env.STAGING_GUARD_RELAXED?.trim().toLowerCase()
  return v === '1' || v === 'true' || v === 'yes'
}

function getStagingConfig() {
  return assertStagingBaseUrl(process.env.STAGING_BASE_URL, {
    relaxed: stagingGuardRelaxed(),
  })
}

const app = express()
app.use(cors({ origin: true }))
app.use(express.json())

app.use((req, _res, next) => {
  const actor = (req.headers['x-test-actor'] as string) || 'anonymous@test.local'
  const role = (req.headers['x-test-role'] as string) || 'viewer'
  ;(req as express.Request & { testActor: string; testRole: string }).testActor =
    actor
  ;(req as express.Request & { testActor: string; testRole: string }).testRole =
    role
  next()
})

type AuthedRequest = express.Request & { testActor: string; testRole: string }

function requireRole(req: AuthedRequest, roles: string[]) {
  return roles.includes(req.testRole)
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'security-console-bff' })
})

app.get('/api/settings', (_req, res) => {
  const staging = getStagingConfig()
  res.json({
    stagingBaseUrl: staging.ok ? maskStagingUrl(staging.normalized) : null,
    stagingConfigured: staging.ok,
    stagingError: staging.ok ? null : staging.reason,
    allowlistHint: stagingGuardRelaxed()
      ? 'Relaxed guard: use read-only QA on production hosts'
      : 'Set STAGING_BASE_URL to a staging/test host only',
  })
})

app.get('/api/dashboard', async (_req, res) => {
  const [scans, findings, staging] = await Promise.all([
    listScans(),
    listFindings(),
    Promise.resolve(getStagingConfig()),
  ])
  const openFindings = findings.filter((f) => f.status === 'open').length
  res.json({
    staging: {
      configured: staging.ok,
      maskedUrl: staging.ok ? maskStagingUrl(staging.normalized) : null,
      reachable: staging.ok ? 'unknown' : 'blocked',
    },
    openFindings,
    recentScans: scans.slice(0, 5),
  })
})

app.get('/api/packages', (_req, res) => {
  res.json(CONTROL_PACKAGES)
})

app.post('/api/packages/:id/run', async (req: AuthedRequest, res) => {
  if (!requireRole(req, ['tester', 'lead'])) {
    res.status(403).json({ error: 'tester or lead role required' })
    return
  }

  const pkg = CONTROL_PACKAGES.find((p) => p.id === req.params.id)
  if (!pkg) {
    res.status(404).json({ error: 'package not found' })
    return
  }

  const staging = getStagingConfig()
  const body = req.body as {
    mode?: string
    checklist?: Record<string, boolean>
  }

  let outcome: 'pass' | 'fail' | 'partial' = 'pass'
  let summary = ''

  if (pkg.mode === 'mock') {
    summary = pkg.mockSummary ?? 'Mock run completed'
    if (!staging.ok) {
      outcome = 'partial'
      summary += ` (staging offline: ${staging.reason})`
    }
  } else {
    const items = pkg.checklist ?? []
    const answers = body.checklist ?? {}
    const missing = items.filter((i) => i.required && !answers[i.id])
    outcome = missing.length ? 'fail' : 'partial'
    const checked = items.filter((i) => answers[i.id]).length
    summary = `Checklist ${checked}/${items.length}; required missing: ${missing.length}`
  }

  const finishedAt = new Date().toISOString()
  const scan = {
    id: crypto.randomUUID(),
    packageId: pkg.id,
    packageName: pkg.name,
    startedAt: finishedAt,
    finishedAt,
    outcome,
    summary,
  }
  await appendScan(scan)
  await appendAudit({
    actor: req.testActor,
    role: req.testRole,
    action: 'package.run',
    detail: `${pkg.id} → ${outcome}`,
  })

  res.json({ scan, stagingOk: staging.ok })
})

app.get('/api/staging/ping', async (_req, res) => {
  const staging = getStagingConfig()
  if (!staging.ok) {
    res.status(400).json({ error: staging.reason })
    return
  }
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)
    const r = await fetch(`${staging.normalized}/health`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    clearTimeout(timeout)
    res.json({ ok: r.ok, status: r.status, url: maskStagingUrl(staging.normalized) })
  } catch (e) {
    res.json({
      ok: false,
      status: 0,
      url: maskStagingUrl(staging.normalized),
      error: e instanceof Error ? e.message : 'fetch failed',
    })
  }
})

app.get('/api/findings', async (_req, res) => {
  const findings = await listFindings()
  res.json(findings)
})

app.post('/api/findings', async (req: AuthedRequest, res) => {
  if (!requireRole(req, ['tester', 'lead'])) {
    res.status(403).json({ error: 'tester or lead role required' })
    return
  }

  const { title, severity, steps, screenshotUrl, status } = req.body as {
    title?: string
    severity?: Severity
    steps?: string
    screenshotUrl?: string
    status?: Finding['status']
  }

  if (!title?.trim()) {
    res.status(400).json({ error: 'title required' })
    return
  }

  const now = new Date().toISOString()
  const finding: Finding = {
    id: crypto.randomUUID(),
    title: title.trim(),
    severity: severity ?? 'medium',
    steps: steps ?? '',
    screenshotUrl: screenshotUrl ?? '',
    status: status ?? 'open',
    createdAt: now,
    updatedAt: now,
  }

  const all = await listFindings()
  all.unshift(finding)
  await saveFindings(all)
  await appendAudit({
    actor: req.testActor,
    role: req.testRole,
    action: 'finding.create',
    detail: finding.id,
  })

  res.status(201).json(finding)
})

app.patch('/api/findings/:id', async (req: AuthedRequest, res) => {
  if (!requireRole(req, ['tester', 'lead'])) {
    res.status(403).json({ error: 'tester or lead role required' })
    return
  }

  const all = await listFindings()
  const idx = all.findIndex((f) => f.id === req.params.id)
  if (idx === -1) {
    res.status(404).json({ error: 'not found' })
    return
  }

  const patch = req.body as Partial<Finding>
  const updated: Finding = {
    ...all[idx],
    ...patch,
    id: all[idx].id,
    updatedAt: new Date().toISOString(),
  }
  all[idx] = updated
  await saveFindings(all)
  await appendAudit({
    actor: req.testActor,
    role: req.testRole,
    action: 'finding.update',
    detail: updated.id,
  })

  res.json(updated)
})

app.delete('/api/findings/:id', async (req: AuthedRequest, res) => {
  if (!requireRole(req, ['lead'])) {
    res.status(403).json({ error: 'lead role required' })
    return
  }

  const all = await listFindings()
  const next = all.filter((f) => f.id !== req.params.id)
  if (next.length === all.length) {
    res.status(404).json({ error: 'not found' })
    return
  }
  await saveFindings(next)
  await appendAudit({
    actor: req.testActor,
    role: req.testRole,
    action: 'finding.delete',
    detail: req.params.id,
  })
  res.status(204).end()
})

app.get('/api/audit', async (req: AuthedRequest, res) => {
  if (!requireRole(req, ['viewer', 'tester', 'lead'])) {
    res.status(403).json({ error: 'forbidden' })
    return
  }
  const log = await listAudit()
  res.json(log)
})

app.listen(PORT, () => {
  const staging = getStagingConfig()
  console.log(`BFF listening on http://127.0.0.1:${PORT}`)
  if (!staging.ok) {
    console.warn(`STAGING_BASE_URL: ${staging.reason}`)
  } else {
    console.log(`STAGING_BASE_URL ok: ${maskStagingUrl(staging.normalized)}`)
  }
})