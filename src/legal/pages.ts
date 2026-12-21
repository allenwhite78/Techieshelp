/**
 * Legal and trust pages: the page list, the generated inserts a section can show, and the Site settings that must be
 * filled in before a page can be published. Shared by the collection, the pages and the seed.
 */
export const LEGAL_PAGE_KEYS = ['terms', 'privacy', 'accessibility', 'security', 'licences'] as const
export type LegalPageKey = (typeof LEGAL_PAGE_KEYS)[number]

export const LEGAL_PAGE_LABELS: Record<LegalPageKey, string> = {
  terms: 'Terms of use',
  privacy: 'Privacy & cookies',
  accessibility: 'Accessibility',
  security: 'Security',
  licences: 'Licences and credits',
}

export const LEGAL_INSERTS = [
  { value: 'operator', label: 'Who runs the site (from Site settings)' },
  { value: 'contact', label: 'Contact email (from Site settings)' },
  { value: 'serverLogs', label: 'Server log retention (from Site settings)' },
  { value: 'analytics', label: 'Analytics details and retention (from Integrations and Site settings)' },
  { value: 'siteStats', label: 'Site stats: our own cookieless counts, how visitors are counted and how to opt out (generated)' },
  { value: 'advertising', label: 'Advertising, matching the consent setting (from Integrations)' },
  { value: 'newsletter', label: 'Newsletter: who sends it and how sign-up works (from Integrations)' },
  { value: 'storageTable', label: 'Cookies and browser storage table (from the storage registry)' },
  { value: 'consentButton', label: 'Change cookie settings button' },
  { value: 'thirdPartySoftware', label: 'Third-party software and licences (generated)' },
  { value: 'dataSources', label: 'Data sources and their terms' },
  { value: 'securityTxt', label: 'Link to security.txt and the security contact' },
] as const
export type LegalInsert = (typeof LEGAL_INSERTS)[number]['value']

/** Site settings fields that must be filled in before a legal page can be published. */
export type OperatorSettings = {
  operatorName?: string | null
  operatorAddress?: string | null
  contactEmail?: string | null
  companyNumber?: string | null
  vatNumber?: string | null
  serverLogRetention?: string | null
  analyticsRetention?: string | null
}

const filled = (v: unknown) => typeof v === 'string' && v.trim().length > 0

/** The names of the settings still missing for this page, in the words the admin panel uses. */
export function missingOperatorDetails(s: OperatorSettings, page?: string): string[] {
  const out: string[] = []
  if (!filled(s.operatorName)) out.push('Operator name')
  if (!filled(s.operatorAddress)) out.push('Operator address')
  if (!filled(s.contactEmail)) out.push('Contact email (Brand tab)')
  if (page === 'privacy') {
    if (!filled(s.serverLogRetention)) out.push('Server log retention')
    if (!filled(s.analyticsRetention)) out.push('Analytics data retention')
  }
  return out
}

/** Shown on draft previews where a setting is still empty, so a gap is obvious. */
export const TO_CONFIRM = (what: string) => `[${what}: to be confirmed]`

/** Section anchors: lower-case words joined by hyphens, unique within the page. */
export function sectionAnchors(headings: string[]): string[] {
  const seen = new Map<string, number>()
  return headings.map((h) => {
    const base = h.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section'
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    return n === 1 ? base : `${base}-${n}`
  })
}
