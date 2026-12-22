/**
 * IT Calendar studio: the event data model (build-handoff-it-calendar-studio.md §2–3).
 *
 * Every date the studio shows is one ItEvent: where it came from, when it was last checked, how precise and how
 * certain it is. The same shape is used for curated dates (checked by hand, from the IT deadline calendar tool),
 * imported dates (endoflife.date) and recurring dates (calculated by rule). Stable ids: readers' stacks, notes and,
 * later, accounts refer to events and products by id, so an id never changes once published (§10).
 */

export const SCHEMA_VERSION = 1

/** `own`: a reader's own date (contract renewal, certificate expiry…), kept in their browser only. */
export type EventKind = 'ends' | 'arrives' | 'changes' | 'recurring' | 'own'
export type Milestone =
  | 'mainstream-end'
  | 'end-of-support'
  | 'extended-end'
  | 'esu-end'
  | 'end-of-servicing'
  | 'retirement'
  | 'deprecation'
  | 'ga'
  | 'regulation'
  | 'change'
  | 'patch-release'
  | 'own'
export type Precision = 'day' | 'month' | 'quarter'
/** confirmed: on the vendor's or regulator's own page; announced: said, no page yet; expected: a pattern only. */
export type Certainty = 'confirmed' | 'announced' | 'expected'

/** Categories match the site's guide and tool categories (handoff §3). */
export const CATEGORIES = {
  'microsoft-365': 'Microsoft 365',
  windows: 'Windows and endpoints',
  'windows-server': 'Windows Server and on-premises',
  azure: 'Azure',
  aws: 'AWS',
  'google-cloud': 'Google Cloud',
  linux: 'Linux',
  networking: 'Networking',
  security: 'Security',
  databases: 'Databases',
  runtimes: 'Developer runtimes and frameworks',
  'dev-tools': 'Developer tools and platforms',
  containers: 'Containers and Kubernetes',
  virtualisation: 'Virtualisation',
  backup: 'Backup',
  'enterprise-apps': 'Enterprise apps',
  monitoring: 'Monitoring',
  identity: 'Identity',
  email: 'Email',
  certificates: 'Certificates',
  regulation: 'Regulation and standards',
  ai: 'AI and MCP',
  devices: 'Devices',
  own: 'Your own dates',
} as const
export type Category = keyof typeof CATEGORIES

export const KIND_LABEL: Record<EventKind, string> = { ends: 'Ends', arrives: 'Arrives', changes: 'Changes', recurring: 'Recurring', own: 'Your own' }
export const MILESTONE_LABEL: Record<Milestone, string> = {
  'mainstream-end': 'End of mainstream support',
  'end-of-support': 'End of support',
  'extended-end': 'End of extended support',
  'esu-end': 'End of paid security updates',
  'end-of-servicing': 'End of servicing',
  retirement: 'Retirement',
  deprecation: 'Deprecation',
  ga: 'Generally available',
  regulation: 'Regulation applies',
  change: 'Change',
  'patch-release': 'Security updates released',
  own: 'Your own date',
}
export const CERTAINTY_LABEL: Record<Certainty, string> = { confirmed: 'Confirmed', announced: 'Announced', expected: 'Expected' }

export type Origin = { type: 'reader' } | { type: 'curated'; by: string } | { type: 'imported'; feed: 'endoflife.date'; revision?: string } | { type: 'calculated'; rule: string }

export type ItEvent = {
  /** Stable: `<product>/<cycle>/<milestone>` for product events, `<rule>/<date>` for recurring ones. */
  id: string
  /** Product id (matches ProductInfo.id). */
  product: string
  /** Version or release cycle, when the event belongs to one. */
  cycle?: string
  vendor: string
  category: Category
  kind: EventKind
  milestone: Milestone
  /** YYYY-MM-DD. For month or quarter precision, the last day of that period; never shown as a day. */
  date: string
  precision: Precision
  certainty: Certainty
  /** Where the date can be checked. Always https. */
  source: string
  /** The vendor's own page, when the source is a third party (e.g. endoflife.date). */
  vendorSource?: string
  /** YYYY-MM-DD. */
  lastChecked: string
  origin: Origin
  /** Our own pages for this event: guides, tools, articles. */
  help?: { label: string; href: string }[]
  /** Our own words; no copied vendor text. For a reader's own date, their note. */
  notes?: string
  /** A reader's own date: its name. Product events are named from the product and version. */
  title?: string
}

export type ProductInfo = {
  id: string
  name: string
  vendor: string
  category: Category
  /** Release cycles we hold events for, newest first. */
  cycles: { id: string; label: string }[]
  /** Command that shows the installed version, where the vendor documents one. */
  versionCommand?: string
  /** endoflife.date page, for attribution and "Report a wrong date". */
  eolPage?: string
  /** For products whose vendor publishes no end dates: what it says instead, with where and when we checked. */
  lifecycleNote?: LifecycleNote
}

export type LifecycleNote = {
  /** Our own words, in a sentence or two: "Netgate publishes no end dates; only the latest release gets fixes." */
  text: string
  /** The vendor's own page. Always https. */
  source: string
  /** YYYY-MM-DD. */
  lastChecked: string
}

export type CalendarData = {
  schema: number
  generatedAt: string
  products: ProductInfo[]
  events: ItEvent[]
}

const ISO = /^\d{4}-\d{2}-\d{2}$/

/** Problems with a product's lifecycle note, for the same accuracy gate: an empty list means it may be published. */
export function lifecycleNoteProblems(n: LifecycleNote): string[] {
  const p: string[] = []
  if (!n.text.trim()) p.push('missing text')
  if (n.text.length > 400) p.push('text is over 400 characters')
  if (!/^https:\/\/\S+$/.test(n.source)) p.push('source must be an https link')
  if (!ISO.test(n.lastChecked) || Number.isNaN(Date.parse(n.lastChecked))) p.push('missing last checked')
  return p
}

/** Problems with one event, for the accuracy gate (handoff §9): an empty list means it may be published. */
export function eventProblems(e: ItEvent): string[] {
  const p: string[] = []
  if (!e.id || !e.product) p.push('missing id or product')
  if (!ISO.test(e.date) || Number.isNaN(Date.parse(e.date))) p.push(`bad date ${e.date}`)
  if (!ISO.test(e.lastChecked)) p.push('missing last checked')
  if (!/^https:\/\/\S+$/.test(e.source)) p.push('source must be an https link')
  if (e.vendorSource && !/^https:\/\/\S+$/.test(e.vendorSource)) p.push('vendor source must be an https link')
  if (!(e.category in CATEGORIES)) p.push(`unknown category ${e.category}`)
  if (e.precision !== 'day') {
    const d = new Date(`${e.date}T00:00:00Z`)
    const next = new Date(d.getTime() + 86_400_000)
    const lastOfMonth = next.getUTCDate() === 1
    const lastOfQuarter = lastOfMonth && [3, 6, 9, 0].includes(next.getUTCMonth())
    if (e.precision === 'month' && !lastOfMonth) p.push('month precision must use the last day of the month')
    if (e.precision === 'quarter' && !lastOfQuarter) p.push('quarter precision must use the last day of the quarter')
  }
  return p
}

/** How a date is shown: a month or quarter date never shows a day (handoff §3). */
export function displayDate(e: Pick<ItEvent, 'date' | 'precision'>): string {
  const d = new Date(`${e.date}T00:00:00Z`)
  if (e.precision === 'quarter') return `Q${Math.floor(d.getUTCMonth() / 3) + 1} ${d.getUTCFullYear()}`
  if (e.precision === 'month') return d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '')
