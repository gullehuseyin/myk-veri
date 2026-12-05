export type ChecklistItem = {
  id: string
  label: string
  required: boolean
}

export type ControlPackage = {
  id: string
  name: string
  description: string
  mode: 'mock' | 'checklist'
  mockSummary?: string
  checklist?: ChecklistItem[]
}

export const CONTROL_PACKAGES: ControlPackage[] = [
  {
    id: 'session-cookies',
    name: 'Oturum çerezleri',
    description: 'HttpOnly, Secure, SameSite ve oturum süresi kontrolleri',
    mode: 'mock',
    mockSummary: 'Mock: Secure + HttpOnly mevcut; SameSite=Lax (inceleme önerilir)',
  },
  {
    id: 'idor-smoke',
    name: 'IDOR smoke',
    description: 'Yetkisiz kaynak kimliği ile erişim denemesi (staging)',
    mode: 'mock',
    mockSummary: 'Mock: 403 beklenen uç nokta — staging proxy kapalıyken simüle edildi',
  },
  {
    id: 'sensitive-fields',
    name: 'Hassas alanlar sayfada mı',
    description: 'TC, kart, şifre gibi alanların DOM sızıntısı checklist',
    mode: 'checklist',
    checklist: [
      { id: 'no-plain-password', label: 'Şifre alanı type=password', required: true },
      { id: 'mask-phone', label: 'Telefon kısmi maskeli', required: true },
      { id: 'no-pii-console', label: 'Konsolda PII yok', required: true },
    ],
  },
  {
    id: 'dependency-summary',
    name: 'Bağımlılık özeti',
    description: 'Staging BFF üzerinden özet (yoksa manuel onay)',
    mode: 'checklist',
    checklist: [
      { id: 'no-critical', label: 'Kritik CVE yok (son tarama)', required: true },
      { id: 'lockfile', label: 'lockfile güncel', required: false },
    ],
  },
]