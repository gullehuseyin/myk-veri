/**
 * Staging-only URL guard. Production-looking hosts are rejected.
 * Never hardcode production API URLs in this project.
 */

const FORBIDDEN_SUBSTRINGS = [
  'production',
  '.prod.',
  'prod-api',
  'api.production',
  'live-api',
] as const

const ALLOWED_HINTS = [
  'localhost',
  '127.0.0.1',
  'staging',
  '.test.',
  '-test.',
  'test.',
  '.local',
  'sandbox',
] as const

export type StagingGuardResult =
  | { ok: true; normalized: string }
  | { ok: false; reason: string }

export type StagingGuardOptions = {
  /** Skip hostname staging hints; still blocks obvious prod patterns. Use only for read-only prod QA. */
  relaxed?: boolean
}

export function assertStagingBaseUrl(
  raw: string | undefined,
  options: StagingGuardOptions = {},
): StagingGuardResult {
  if (!raw || !raw.trim()) {
    return { ok: false, reason: 'STAGING_BASE_URL is not set' }
  }

  let parsed: URL
  try {
    parsed = new URL(raw.trim())
  } catch {
    return { ok: false, reason: 'STAGING_BASE_URL is not a valid URL' }
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'STAGING_BASE_URL must use http or https' }
  }

  const host = parsed.hostname.toLowerCase()
  const full = parsed.href.toLowerCase()

  for (const bad of FORBIDDEN_SUBSTRINGS) {
    if (host.includes(bad) || full.includes(bad)) {
      return {
        ok: false,
        reason: `STAGING_BASE_URL looks like production (blocked: "${bad}")`,
      }
    }
  }

  if (/^prod[^a-z]/.test(host) || host.startsWith('prod.')) {
    return { ok: false, reason: 'STAGING_BASE_URL hostname looks like production' }
  }

  const allowed =
    options.relaxed || ALLOWED_HINTS.some((hint) => host.includes(hint))
  if (!allowed) {
    return {
      ok: false,
      reason:
        'STAGING_BASE_URL must target staging (hostname should include staging, test, localhost, sandbox, or .local)',
    }
  }

  return { ok: true, normalized: parsed.href.replace(/\/$/, '') }
}

export function maskStagingUrl(url: string): string {
  try {
    const u = new URL(url)
    return `${u.protocol}//${u.hostname}${u.port ? `:${u.port}` : ''}${u.pathname === '/' ? '' : u.pathname}`
  } catch {
    return '(invalid URL)'
  }
}