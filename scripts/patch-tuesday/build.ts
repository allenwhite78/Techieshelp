/**
 * Builds a PatchRelease from already-fetched inputs. Pure: the same inputs always give the same release,
 * so every rule here is covered by fixture tests. run.ts does the fetching.
 */
import { FAMILY_ORDER, FIXED_LIFECYCLE } from '../../src/patch-tuesday/families'
import { prioritise } from '../../src/patch-tuesday/guidance'
import { faqsFor, inShortFor, knownIssueSummary, titleFor } from '../../src/patch-tuesday/text'
import {
  catalogUrl,
  kbUrl as kbHelpUrl,
  releaseSchema,
  slugOfMonth,
  type Cve,
  type FamilyId,
  type KnownIssue,
  type PatchRelease,
  type Problem,
  type Update,
} from '../../src/patch-tuesday/types'
import { normalise, rawTotals, type CvrfDoc, type NormalisedFix, type UpdateListItem } from './cvrf'
import type { HealthIssue } from './scrape/health'
import type { HistoryEntry } from './scrape/history'
import type { KbPage, Prerequisite } from './scrape/kb'
import { WINDOWS11_LIFECYCLE_URL, windows11Label, type Win11Lifecycle } from './scrape/lifecycle'

export type KevEntry = { cveID: string; dateAdded: string; dueDate?: string; knownRansomwareCampaignUse?: string }

export type BuildInput = {
  month: string
  documents: UpdateListItem[]
  docs: CvrfDoc[]
  kev: KevEntry[]
  history: HistoryEntry[]
  /** KB → parsed page (null when the page couldn't be read). */
  /** `blocked`: Microsoft refused the request (HTTP 403/404), as opposed to a page we read but couldn't parse. */
  kbPages: Map<string, { url: string; page: KbPage | null; reason?: string; blocked?: boolean }>
  /** Version ("Windows 11, version 24H2") → issues from its release-health page; null when unreadable. */
  health: Map<string, { url: string; issues: HealthIssue[] | null; reason?: string }>
  lifecycle: Win11Lifecycle[]
  previous?: PatchRelease | null
  problems: Problem[]
  now: string
}

const WINDOWS: FamilyId[] = ['windows-11', 'windows-server', 'windows-10']
const isWindows = (f: FamilyId) => WINDOWS.includes(f)

/** Compare dotted builds numerically: "10.0.26100.9974" > "10.0.26100.9711". */
export function compareBuild(a: string | null, b: string | null): number {
  const pa = (a ?? '').split('.').map(Number)
  const pb = (b ?? '').split('.').map(Number)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? -1) - (pb[i] ?? -1)
    if (d) return d
  }
  return 0
}

const ver = (v: string) => /(\d{2}H\d|\d{4}(?: R2)?)/.exec(v)?.[1] ?? v

export function prerequisiteText(p: Prerequisite): string | null {
  if (p.kind === 'lcu' && p.date) {
    const d = new Date(`${p.date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    return `Needs a Windows update released on or after ${d}${p.kb ? ` (for example ${p.kb})` : ''} already installed.`
  }
  if (p.kind === 'ssu' && p.ssuVersion) return `Needs servicing stack version ${p.ssuVersion} or later.`
  if (p.kind === 'offline-image' && p.kb) return `Offline image servicing may need the standalone servicing stack update ${p.kb} first.`
  return null
}

function pickCurrent(fixes: NormalisedFix[], monthStart: string): NormalisedFix[] {
  // Old CVEs re-listed in this month's document carry last month's KBs. Prefer fixes from CVEs first
  // published this month; for Windows keep only the newest build per kind (cumulative updates supersede).
  const fresh = fixes.filter((f) => f.published === null || f.published >= monthStart)
  const pool = fresh.length ? fresh : fixes
  const groups = new Map<string, NormalisedFix[]>()
  for (const f of pool) {
    const key = isWindows(f.family) ? `${f.family}|${f.version}|${f.kind}` : `${f.family}|${f.version}|${f.kb}|${f.kind}`
    groups.set(key, [...(groups.get(key) ?? []), f])
  }
  const out: NormalisedFix[] = []
  for (const g of groups.values()) {
    const best = g.reduce((a, b) => (compareBuild(b.build, a.build) > 0 ? b : a))
    out.push(best)
  }
  return out
}

export function buildRelease(input: BuildInput): { release: PatchRelease; problems: Problem[]; valid: boolean } {
  const problems: Problem[] = [...input.problems]
  const main = input.documents[0]!
  const releaseDate = main.InitialReleaseDate.slice(0, 10)
  const monthStart = `${releaseDate.slice(0, 8)}01`
  const norm = normalise(input.docs)
  const kev = new Map(input.kev.map((k) => [k.cveID, k]))

  const cves: Cve[] = norm.cves
    .map((c) => {
      const k = kev.get(c.id)
      return k ? { ...c, kev: { dateAdded: k.dateAdded, dueDate: k.dueDate ?? null, ransomware: k.knownRansomwareCampaignUse === 'Known' } } : c
    })
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))

  // Updates: one row per family/version/KB.
  const current = pickCurrent(norm.fixes, monthStart)
  const histByKb = new Map<string, HistoryEntry>()
  for (const h of input.history) if (!histByKb.has(h.kb)) histByKb.set(h.kb, h)
  const counts = new Map<string, { cves: Set<string>; exploited: Set<string> }>()
  for (const f of norm.fixes) {
    const key = `${f.family}|${f.version}|${f.kb}`
    const c = counts.get(key) ?? { cves: new Set(), exploited: new Set() }
    c.cves.add(f.cve)
    if (f.exploited) c.exploited.add(f.cve)
    counts.set(key, c)
  }
  const kbUse = new Map<string, number>()
  for (const f of current) if (f.kb) kbUse.set(f.kb, (kbUse.get(f.kb) ?? 0) + 1)

  const knownIssues = new Map<string, KnownIssue>()
  const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)
  const upsertIssue = (k: Omit<KnownIssue, 'summary'>) => {
    const prev = knownIssues.get(k.id)
    const merged = prev
      ? { ...prev, versions: [...new Set([...prev.versions, ...k.versions])], kbs: [...new Set([...prev.kbs, ...k.kbs])], ...(prev.source === 'kb' && k.source === 'release-health' ? { status: k.status, url: k.url, source: k.source, resolvedBy: k.resolvedBy, lastUpdated: k.lastUpdated, originatingKb: k.originatingKb, originatingDate: k.originatingDate, carriedFrom: k.carriedFrom } : {}) }
      : { ...k, summary: '' }
    knownIssues.set(k.id, { ...merged, summary: knownIssueSummary(merged) })
  }

  const updates: Update[] = current
    .map((f) => {
      const c = counts.get(`${f.family}|${f.version}|${f.kb}`)
      const hist = f.kb ? histByKb.get(f.kb) : undefined
      const kbInfo = f.kb ? input.kbPages.get(f.kb) : undefined
      const page = kbInfo?.page ?? null
      const prereqs = (page?.prerequisites ?? [])
        .filter((p) => !p.scope || p.scope.includes(ver(f.version)) || !/\d{2}H\d/.test(p.scope))
        .map((p) => ({ text: prerequisiteText(p), kb: p.kb }))
        .filter((p): p is { text: string; kb: string | null } => Boolean(p.text))
      const fixed = FIXED_LIFECYCLE.find((l) => l.re.test(f.version))
      const w11 = f.family === 'windows-11' ? windows11Label(input.lifecycle.find((l) => l.version === f.version), releaseDate) : null
      const issueIds: string[] = []
      for (const ki of page?.knownIssues ?? []) {
        const id = slugify(ki.title)
        issueIds.push(id)
        upsertIssue({
          id,
          title: ki.title,
          status: ki.resolvedBy ? 'Resolved' : "See Microsoft's KB",
          resolvedBy: ki.resolvedBy,
          originatingKb: null,
          originatingDate: null,
          lastUpdated: null,
          versions: [f.version],
          kbs: f.kb ? [f.kb] : [],
          source: 'kb',
          url: page?.links.knownIssues ?? kbInfo!.url,
          carriedFrom: null,
        })
      }
      // Release-health issues are per version; attach them to the cumulative update row, not the hotpatch row.
      const health = f.kind === 'Hotpatch' ? undefined : input.health.get(f.version)
      for (const hi of health?.issues ?? []) {
        const isThisKb = hi.originatingKb === f.kb
        const open = !/^resolved/i.test(hi.status)
        const fixedHere = hi.resolvedBy !== null && hi.resolvedBy === f.kb
        if (!isThisKb && !open && !fixedHere) continue
        const id = slugify(hi.title)
        issueIds.push(id)
        const from = hi.originatingDate && hi.originatingDate < monthStart ? hi.originatingDate.slice(0, 7) : null
        upsertIssue({
          id,
          title: hi.title,
          status: hi.status,
          resolvedBy: hi.resolvedBy,
          originatingKb: hi.originatingKb,
          originatingDate: hi.originatingDate,
          lastUpdated: hi.lastUpdated,
          versions: [f.version],
          kbs: f.kb ? [f.kb] : [],
          source: 'release-health',
          url: hi.url,
          carriedFrom: !isThisKb && open ? from : null,
        })
      }
      const url = hist?.url ?? f.kbUrl ?? (f.kb ? kbHelpUrl(f.kb) : null)
      return {
        family: f.family,
        version: f.version,
        kb: f.kb,
        kind: page && /servicing stack update/i.test(page.title) ? 'Servicing stack update' : f.kind,
        build: f.build,
        restart: f.restart,
        kbUrl: url,
        catalogUrl: f.kb ? catalogUrl(f.kb) : null,
        cveCount: c?.cves.size ?? 0,
        exploitedCount: c?.exploited.size ?? 0,
        releaseTitle: hist?.title ?? null,
        prerequisites: prereqs,
        channels: page?.channels ?? [],
        knownIssueIds: [...new Set(issueIds)],
        lifecycle: fixed ? { label: fixed.label, url: fixed.url } : w11 ? { label: w11, url: WINDOWS11_LIFECYCLE_URL } : null,
        sharedKb: f.kb ? (kbUse.get(f.kb) ?? 0) > 1 : false,
      } satisfies Update
    })
    .sort((a, b) => FAMILY_ORDER.indexOf(a.family) - FAMILY_ORDER.indexOf(b.family) || b.version.localeCompare(a.version, 'en', { numeric: true }) || (a.kind === 'Hotpatch' ? 1 : 0) - (b.kind === 'Hotpatch' ? 1 : 0))

  // Unreadable sources: say so on the page rather than showing nothing.
  const unread = "Couldn't read Microsoft's known-issues page automatically. Check the linked page."
  // A page we read but couldn't parse means the layout changed: hold the release back. A page Microsoft refused
  // (some ESU-only KBs answer 403) is shown as a warning with the link, and doesn't block the month.
  for (const [kbId, info] of input.kbPages) if (!info.page) problems.push({ level: info.blocked ? 'warning' : 'error', source: `KB article ${kbId}`, message: info.reason ? `${unread} (${info.reason})` : unread, url: info.url })
  for (const [v, info] of input.health) if (!info.issues) problems.push({ level: 'error', source: `Release health: ${v}`, message: info.reason ? `${unread} (${info.reason})` : unread, url: info.url })
  if (norm.unknownProducts.length) problems.push({ source: 'Product families', level: 'warning', message: `Products not in the family table yet: ${norm.unknownProducts.slice(0, 20).join(', ')}${norm.unknownProducts.length > 20 ? '…' : ''}`, url: null })

  // Tier 3 is "everything else": the page derives it, so only tiers 1 and 2 are stored.
  const priorities = prioritise(cves).filter((p) => p.tier < 3)
  const tally = <T extends string>(xs: T[]) => [...xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<T, number>())].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count)
  const stats: PatchRelease['stats'] = {
    total: cves.length,
    critical: cves.filter((c) => c.severity === 'Critical').length,
    exploited: cves.filter((c) => c.exploited || c.kev).length,
    disclosed: cves.filter((c) => c.disclosed).length,
    kev: cves.filter((c) => c.kev).length,
    customerActionNotRequired: cves.filter((c) => c.customerAction === 'not-required').length,
    edgeChromium: norm.edgeChromium,
    thirdParty: norm.thirdParty,
    bySeverity: tally(cves.map((c) => c.severity ?? 'Unrated')),
    byImpact: tally(cves.map((c) => c.impact ?? 'Unspecified')),
    byFamily: tally(cves.map((c) => c.family)) as { key: FamilyId; count: number }[],
  }

  const slug = slugOfMonth(input.month)
  const draft: PatchRelease = {
    slug,
    month: input.month,
    title: titleFor(slug),
    releaseDate,
    documents: input.documents.map((d) => ({ id: d.ID, title: d.DocumentTitle, initialReleaseDate: d.InitialReleaseDate.slice(0, 19) + 'Z', currentReleaseDate: d.CurrentReleaseDate.replace(/Z?$/, 'Z').slice(0, 20) })),
    stats,
    cves,
    updates,
    knownIssues: [...knownIssues.values()].sort((a, b) => Number(/resolved/i.test(a.status)) - Number(/resolved/i.test(b.status)) || a.title.localeCompare(b.title)),
    priorities,
    faqs: [],
    inShort: '',
    changelog: input.previous?.changelog ?? [],
    problems: [],
    unknownProducts: norm.unknownProducts,
    lastSyncedAt: input.now,
  }
  draft.inShort = inShortFor(draft)
  draft.faqs = faqsFor(draft)

  if (input.previous) {
    const changes = diffReleases(input.previous, draft)
    if (changes.length) draft.changelog = [...draft.changelog, { at: input.now, changes }]
  }

  // Sanity checks against the raw documents.
  const raw = rawTotals(input.docs)
  if (raw.microsoft !== stats.total) problems.push({ level: 'error', source: 'Validation', message: `CVE count ${stats.total} doesn't match the ${raw.microsoft} Microsoft CVEs in the CVRF documents.`, url: null })
  if (stats.exploited < raw.exploited) problems.push({ level: 'error', source: 'Validation', message: `Only ${stats.exploited} exploited CVEs kept of ${raw.exploited} in the CVRF documents.`, url: null })
  if (stats.total === 0) problems.push({ level: 'error', source: 'Validation', message: 'No Microsoft CVEs found in the release.', url: null })
  if (!updates.some((u) => isWindows(u.family) && u.kb)) problems.push({ level: 'error', source: 'Validation', message: 'No Windows cumulative update found in the release.', url: null })

  draft.problems = problems
  const parsed = releaseSchema.safeParse(draft)
  if (!parsed.success) {
    const issues = parsed.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`)
    problems.push({ level: 'error', source: 'Validation', message: `Schema check failed: ${issues.join('; ')}`, url: null })
    draft.problems = problems
  }
  // Warnings (unknown products land in "Other", a missing optional page) raise an issue but still publish.
  const blocking = problems.filter((p) => p.level === 'error')
  return { release: draft, problems, valid: parsed.success && blocking.length === 0 }
}

/** What changed since the last run, in plain sentences built from the data. */
export function diffReleases(prev: PatchRelease, next: PatchRelease): string[] {
  const out: string[] = []
  const before = new Map(prev.cves.map((c) => [c.id, c]))
  const added = next.cves.filter((c) => !before.has(c.id))
  if (added.length) out.push(`${added.length} new CVE${added.length === 1 ? '' : 's'} added: ${added.slice(0, 5).map((c) => c.id).join(', ')}${added.length > 5 ? '…' : ''}`)
  for (const c of next.cves) {
    const p = before.get(c.id)
    if (!p) continue
    if (!p.exploited && c.exploited) out.push(`${c.id} is now marked as exploited by Microsoft`)
    if (!p.kev && c.kev) out.push(`${c.id} was added to CISA's Known Exploited Vulnerabilities catalogue`)
    if (p.severity !== c.severity) out.push(`${c.id} severity changed from ${p.severity ?? 'unrated'} to ${c.severity ?? 'unrated'}`)
    if (p.revision?.number !== c.revision?.number && c.revision && p.revision) out.push(`${c.id} revised by Microsoft (version ${c.revision.number})`)
  }
  const prevIssues = new Map(prev.knownIssues.map((k) => [k.id, k]))
  for (const k of next.knownIssues) {
    const p = prevIssues.get(k.id)
    if (!p) out.push(`New known issue: ${k.title}`)
    else if (p.status !== k.status) out.push(`Known issue "${k.title}" changed from ${p.status} to ${k.status}`)
  }
  const prevKbs = new Set(prev.updates.map((u) => `${u.version}|${u.kb}`))
  for (const u of next.updates) if (u.kb && !prevKbs.has(`${u.version}|${u.kb}`) && prev.updates.some((p) => p.version === u.version && p.kind === u.kind)) out.push(`${u.version}: ${u.kind.toLowerCase()} is now ${u.kb}`)
  return out.slice(0, 40)
}
