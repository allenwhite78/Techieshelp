import { z } from 'zod'

/**
 * The normalised Patch Tuesday release. Everything in here is machine-written by scripts/patch-tuesday from
 * Microsoft's data (MSRC CVRF, support and release-health pages) and CISA KEV, or produced by the
 * deterministic rules in guidance.ts. Nothing is free text written by a person or a model.
 */

export const FAMILY_IDS = [
  'windows-11',
  'windows-server',
  'windows-10',
  'office',
  'exchange',
  'sharepoint',
  'sql-server',
  'dotnet-dev',
  'store-apps',
  'defender',
  'cloud',
  'edge',
  'other',
] as const
export type FamilyId = (typeof FAMILY_IDS)[number]

export const SEVERITIES = ['Critical', 'Important', 'Moderate', 'Low'] as const
export type Severity = (typeof SEVERITIES)[number]

const iso = z.string().regex(/^\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?$/)
const url = z.string().url()
const kb = z.string().regex(/^KB\d{6,8}$/)

export const cveSchema = z.object({
  /** CVE-yyyy-n, or an MSRC advisory (ADVyyxxxx) when Microsoft lists one in the release. */
  id: z.string().regex(/^(CVE-\d{4}-\d{4,}|ADV\d{6})$/),
  title: z.string().min(3),
  family: z.enum(FAMILY_IDS),
  families: z.array(z.enum(FAMILY_IDS)).min(1),
  /** Product versions as Microsoft names them, collapsed to the version (e.g. "Windows 11, version 24H2"). */
  versions: z.array(z.string()),
  tag: z.string().nullable(),
  severity: z.enum(SEVERITIES).nullable(),
  impact: z.string().nullable(),
  cvss: z.number().min(0).max(10).nullable(),
  vector: z.string().nullable(),
  exploited: z.boolean(),
  disclosed: z.boolean(),
  /** MSRC exploitability assessment for the latest release, e.g. "Exploitation More Likely". */
  exploitability: z.string().nullable(),
  kev: z.object({ dateAdded: iso, dueDate: iso.nullable(), ransomware: z.boolean() }).nullable(),
  kbs: z.array(kb),
  /** CVRF "Customer Action Required" note: required (install the update), not-required (fixed in the service). */
  customerAction: z.enum(['required', 'not-required', 'unknown']),
  /** True when Microsoft lists a mitigation or workaround for this CVE (shown as a link, never copied). */
  hasMitigation: z.boolean(),
  hasWorkaround: z.boolean(),
  /** Steps beyond installing the update, detected by rule from the FAQ headings (registry keys, enforcement phases). */
  manualSteps: z.boolean(),
  hotpatch: z.boolean(),
  cwe: z.string().nullable(),
  revision: z.object({ number: z.string(), date: iso }).nullable(),
  /** First published (revision 1.0). Older CVEs re-listed in a later month keep their original date. */
  published: iso.nullable(),
  url,
})
export type Cve = z.infer<typeof cveSchema>

export const updateSchema = z.object({
  family: z.enum(FAMILY_IDS),
  version: z.string(),
  kb: kb.nullable(),
  kind: z.string(),
  /** FixedBuild from CVRF, e.g. "10.0.26100.7171". */
  build: z.string().nullable(),
  restart: z.enum(['Yes', 'No', 'Maybe']).nullable(),
  kbUrl: url.nullable(),
  catalogUrl: url.nullable(),
  cveCount: z.number().int().min(0),
  exploitedCount: z.number().int().min(0),
  /** From the update history page. */
  releaseTitle: z.string().nullable(),
  /** Rule-written from the KB's "Before you install" section (never copied). */
  prerequisites: z.array(z.object({ text: z.string(), kb: kb.nullable() })),
  channels: z.array(z.string()),
  knownIssueIds: z.array(z.string()),
  lifecycle: z.object({ label: z.string(), url }).nullable(),
  /** Some KBs cover several versions; this marks the row that shares a KB with another row. */
  sharedKb: z.boolean(),
})
export type Update = z.infer<typeof updateSchema>

export const KNOWN_ISSUE_STATUSES = ['Confirmed', 'Investigating', 'Mitigated', 'Mitigated: External', 'Resolved', 'Resolved: External', 'Open', 'Unknown'] as const

export const knownIssueSchema = z.object({
  id: z.string(),
  title: z.string(),
  /** Rule-written, at most two sentences. */
  summary: z.string().max(400),
  status: z.string(),
  resolvedBy: kb.nullable(),
  originatingKb: kb.nullable(),
  originatingDate: iso.nullable(),
  lastUpdated: z.string().nullable(),
  versions: z.array(z.string()),
  /** KBs in this release that the issue applies to. */
  kbs: z.array(kb),
  source: z.enum(['kb', 'release-health']),
  url,
  /** Set when the issue started in an earlier month and is still open. */
  carriedFrom: z.string().nullable(),
})
export type KnownIssue = z.infer<typeof knownIssueSchema>

export const prioritySchema = z.object({
  tier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  cve: z.string(),
  reasons: z.array(z.string()),
  exposure: z.string().nullable(),
})
export type Priority = z.infer<typeof prioritySchema>

/** level "warning" is shown and reported but doesn't hold the release back as a draft. */
export const problemSchema = z.object({ source: z.string(), message: z.string(), url: url.nullable(), level: z.enum(['error', 'warning']) })
export type Problem = z.infer<typeof problemSchema>

export const changeSchema = z.object({ at: z.string(), changes: z.array(z.string()) })

export const releaseSchema = z.object({
  /** "2026-nov" */
  slug: z.string().regex(/^\d{4}-(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)$/),
  /** MSRC month id, "2026-Nov". */
  month: z.string(),
  title: z.string(),
  releaseDate: iso,
  documents: z.array(z.object({ id: z.string(), title: z.string(), initialReleaseDate: iso, currentReleaseDate: iso })).min(1),
  stats: z.object({
    total: z.number().int(),
    critical: z.number().int(),
    exploited: z.number().int(),
    disclosed: z.number().int(),
    kev: z.number().int(),
    customerActionNotRequired: z.number().int(),
    /** Chromium CVEs Microsoft lists for Edge (CNA Chrome). Counted, not listed: Edge ships on its own cadence. */
    edgeChromium: z.number().int(),
    /** Third-party CVEs in Microsoft's document (Azure Linux packages and so on). Not shown. */
    thirdParty: z.number().int(),
    bySeverity: z.array(z.object({ key: z.string(), count: z.number().int() })),
    byImpact: z.array(z.object({ key: z.string(), count: z.number().int() })),
    byFamily: z.array(z.object({ key: z.enum(FAMILY_IDS), count: z.number().int() })),
  }),
  cves: z.array(cveSchema),
  updates: z.array(updateSchema),
  knownIssues: z.array(knownIssueSchema),
  priorities: z.array(prioritySchema),
  faqs: z.array(z.object({ question: z.string(), answer: z.string() })),
  inShort: z.string(),
  changelog: z.array(changeSchema),
  problems: z.array(problemSchema),
  unknownProducts: z.array(z.string()),
  lastSyncedAt: z.string(),
})
export type PatchRelease = z.infer<typeof releaseSchema>

export const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'] as const

/** "2026-Nov" → "2026-nov" */
export const slugOfMonth = (month: string) => month.slice(0, 8).toLowerCase()
/** "2026-nov" → "2026-Nov" */
export const monthOfSlug = (slug: string) => `${slug.slice(0, 5)}${slug[5]!.toUpperCase()}${slug.slice(6, 8)}`
/** "2026-nov" → "November 2026" */
export function monthLabel(slug: string): string {
  const [y, m] = slug.split('-')
  const i = MONTHS.indexOf(m as (typeof MONTHS)[number])
  return `${new Date(Date.UTC(2000, i, 1)).toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })} ${y}`
}

export const msrcCveUrl = (id: string) => `https://msrc.microsoft.com/update-guide/vulnerability/${id}`
export const kbUrl = (kbId: string) => `https://support.microsoft.com/help/${kbId.replace(/^KB/, '')}`
export const catalogUrl = (kbId: string) => `https://www.catalog.update.microsoft.com/Search.aspx?q=${kbId}`
