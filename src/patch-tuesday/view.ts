/**
 * Shared views of a release for the HTML page, the CVE filters, the CSV/JSON/Markdown twins and the feeds.
 * Pure functions so the twins and the page always agree.
 */
import { FAMILY_LABELS, FAMILY_ORDER } from './families'
import { TIER_LABELS, tierOf, windowsVerifySnippet, buildUbr } from './guidance'
import { playbookFor } from './playbooks'
import { DISCLAIMER, SOURCE_LINE } from './text'
import { type Cve, type FamilyId, type PatchRelease, type Update } from './types'

export const SEVERITY_ORDER = ['Critical', 'Important', 'Moderate', 'Low'] as const

export { FILTER_DEFAULTS, FLAG_OPTIONS, SORT_OPTIONS, type CveFilter } from './filters'
import type { CveFilter } from './filters'

export function cveTier(c: Cve): 0 | 1 | 2 | 3 {
  return c.customerAction === 'not-required' ? 0 : tierOf(c).tier
}

export function matches(c: Cve, f: CveFilter): boolean {
  if (f.family && !c.families.includes(f.family as FamilyId)) return false
  if (f.severity && c.severity !== f.severity) return false
  if (f.impact && c.impact !== f.impact) return false
  if (f.flag === 'exploited' && !c.exploited) return false
  if (f.flag === 'disclosed' && !c.disclosed) return false
  if (f.flag === 'kev' && !c.kev) return false
  if (f.flag === 'more-likely' && !/More Likely/i.test(c.exploitability ?? '')) return false
  if (f.flag === 'no-action' && c.customerAction !== 'not-required') return false
  if (f.q) {
    const q = f.q.toLowerCase()
    if (!`${c.id} ${c.title} ${c.kbs.join(' ')} ${c.tag ?? ''}`.toLowerCase().includes(q)) return false
  }
  return true
}

export function sortCves(cves: Cve[], sort: string, priorityOrder: Map<string, number>): Cve[] {
  const out = [...cves]
  if (sort === 'cvss') out.sort((a, b) => (b.cvss ?? 0) - (a.cvss ?? 0) || a.id.localeCompare(b.id, 'en', { numeric: true }))
  else if (sort === 'id') out.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  else
    out.sort((a, b) => {
      const ta = cveTier(a) || 4
      const tb = cveTier(b) || 4
      return ta - tb || (priorityOrder.get(a.id) ?? 1e9) - (priorityOrder.get(b.id) ?? 1e9) || (b.cvss ?? 0) - (a.cvss ?? 0) || a.id.localeCompare(b.id, 'en', { numeric: true })
    })
  return out
}

export function filterOptions(r: PatchRelease) {
  const fam = new Set(r.cves.flatMap((c) => c.families))
  return {
    families: FAMILY_ORDER.filter((f) => fam.has(f)).map((f) => ({ value: f, label: FAMILY_LABELS[f] })),
    severities: SEVERITY_ORDER.filter((s) => r.cves.some((c) => c.severity === s)).map((s) => ({ value: s, label: s })),
    impacts: [...new Set(r.cves.map((c) => c.impact).filter(Boolean) as string[])].sort().map((s) => ({ value: s, label: s })),
  }
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(cves: Cve[]): string {
  const head = ['cve', 'title', 'family', 'severity', 'impact', 'cvss', 'exploited', 'publicly_disclosed', 'exploitability', 'cisa_kev_due', 'customer_action', 'priority', 'kbs', 'versions', 'url']
  const rows = cves.map((c) => [c.id, c.title, FAMILY_LABELS[c.family], c.severity, c.impact, c.cvss, c.exploited ? 'yes' : 'no', c.disclosed ? 'yes' : 'no', c.exploitability, c.kev?.dueDate ?? (c.kev ? 'listed' : ''), c.customerAction, cveTier(c) ? TIER_LABELS[cveTier(c) as 1 | 2 | 3] : 'No action needed', c.kbs.join(' '), c.versions.join('; '), c.url])
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

/** Updates grouped by family in display order. */
export function updatesByFamily(r: PatchRelease): { family: FamilyId; label: string; rows: Update[] }[] {
  return FAMILY_ORDER.map((f) => ({ family: f, label: FAMILY_LABELS[f], rows: r.updates.filter((u) => u.family === f) })).filter((g) => g.rows.length)
}

/** One KB number this month, with every product row it covers (Search Console week 1, B.3: per-KB anchors). */
export type KbEntry = {
  kb: string
  /** The page anchor, e.g. "kb5136059". */
  id: string
  kind: string
  products: { label: string; version: string; build: string | null }[]
  restart: string | null
  kbUrl: string | null
  catalogUrl: string | null
  channels: string[]
  prerequisites: string[]
  knownIssueIds: string[]
  cveCount: number
  exploitedCount: number
}

export const kbAnchor = (kb: string) => kb.toLowerCase()
/** "Windows 11, version 24H2" rather than "Windows 11 Windows 11, version 24H2": versions often carry the product name. */
export const productName = (p: { label: string; version: string }) => (p.version.toLowerCase().startsWith(p.label.toLowerCase()) ? p.version : `${p.label} ${p.version}`)

/** Every KB in the month once, in product order, merging rows that share a KB (some cover several versions). */
export function kbIndex(r: PatchRelease): KbEntry[] {
  const out = new Map<string, KbEntry>()
  for (const g of updatesByFamily(r)) {
    for (const u of g.rows) {
      if (!u.kb) continue
      let e = out.get(u.kb)
      if (!e) {
        e = { kb: u.kb, id: kbAnchor(u.kb), kind: u.kind, products: [], restart: u.restart, kbUrl: u.kbUrl, catalogUrl: u.catalogUrl, channels: [], prerequisites: [], knownIssueIds: [], cveCount: 0, exploitedCount: 0 }
        out.set(u.kb, e)
      }
      e.products.push({ label: g.label, version: u.version, build: u.build })
      for (const c of u.channels) if (!e.channels.includes(c)) e.channels.push(c)
      for (const p of u.prerequisites) if (!e.prerequisites.includes(p.text)) e.prerequisites.push(p.text)
      for (const k of u.knownIssueIds) if (!e.knownIssueIds.includes(k)) e.knownIssueIds.push(k)
      e.cveCount = Math.max(e.cveCount, u.cveCount)
      e.exploitedCount = Math.max(e.exploitedCount, u.exploitedCount)
      if (!e.restart && u.restart) e.restart = u.restart
      if (!e.catalogUrl && u.catalogUrl) e.catalogUrl = u.catalogUrl
    }
  }
  return [...out.values()]
}

export function verifySnippet(u: Update): string | null {
  if (!['windows-11', 'windows-server', 'windows-10'].includes(u.family)) return null
  return windowsVerifySnippet(u.build, u.kind === 'Hotpatch' ? null : u.kb)
}

const mdEsc = (s: string) => s.replace(/\|/g, '\\|')

/** The Markdown twin: same content as the page, no navigation or scripts. */
export function releaseMarkdown(r: PatchRelease, url: string, updated: string): string {
  const byId = new Map(r.cves.map((c) => [c.id, c]))
  const L: string[] = [`# ${r.title}`, '', `Canonical: ${url}`, `Updated: ${updated.slice(0, 10)}`, '', '## In short', '', r.inShort, '']
  L.push('## Headline numbers', '', `- Microsoft vulnerabilities fixed: ${r.stats.total}`, `- Critical: ${r.stats.critical}`, `- Exploited in the wild: ${r.stats.exploited}`, `- Publicly disclosed: ${r.stats.disclosed}`, `- In CISA KEV: ${r.stats.kev}`)
  if (r.stats.edgeChromium) L.push(`- Chromium fixes listed for Edge (separate cadence): ${r.stats.edgeChromium}`)
  L.push('')
  for (const t of [1, 2] as const) {
    const ps = r.priorities.filter((p) => p.tier === t)
    L.push(`## ${TIER_LABELS[t]}`, '')
    if (!ps.length) L.push('Nothing in this tier.')
    for (const p of ps) {
      const c = byId.get(p.cve)
      L.push(`- [${p.cve}](${c?.url ?? ''})${c ? `: ${c.title}` : ''}. ${p.reasons.join('; ')}${p.exposure ? `. Exposure: ${p.exposure}` : ''}`)
    }
    L.push('')
  }
  L.push(`## ${TIER_LABELS[3]}`, '', `Everything else that needs action: ${r.cves.filter((c) => cveTier(c) === 3).length} CVEs. ${r.stats.customerActionNotRequired} cloud-service CVEs need no action.`, '')
  const kbs = kbIndex(r)
  if (kbs.length) {
    L.push('## KB numbers this month', '')
    for (const k of kbs) {
      const covers = k.products.map((p) => `${productName(p)}${p.build ? ` (build ${p.build})` : ''}`).join('; ')
      L.push(`- **${k.kb}** (${k.kind.toLowerCase()}): ${covers}. ${k.cveCount} CVE${k.cveCount === 1 ? '' : 's'}${k.exploitedCount ? `, ${k.exploitedCount} exploited` : ''}.${k.restart ? ` Restart: ${k.restart}.` : ''}${k.channels.length ? ` Install via ${k.channels.join(', ')}.` : ''}${k.kbUrl ? ` [Microsoft's KB](${k.kbUrl})` : ''}`)
    }
    L.push('')
  }
  L.push('## Updates by product', '')
  for (const g of updatesByFamily(r)) {
    L.push(`### ${g.label}`, '', '| Version | Update | KB | Build | Restart | CVEs |', '|---|---|---|---|---|---|')
    for (const u of g.rows) L.push(`| ${mdEsc(u.version)} | ${u.kind} | ${u.kb ? `[${u.kb}](${u.kbUrl ?? ''})` : "See Microsoft's KB"} | ${buildUbr(u.build) ?? u.build ?? "See Microsoft's KB"} | ${u.restart ?? "See Microsoft's KB"} | ${u.cveCount} |`)
    L.push('')
    for (const u of g.rows.filter((x) => x.prerequisites.length || x.lifecycle)) {
      L.push(`- ${u.version}${u.kb ? ` (${u.kb})` : ''}: ${[u.lifecycle?.label, ...u.prerequisites.map((p) => p.text)].filter(Boolean).join(' ')}`)
    }
    L.push('', `#### How to install: ${g.label}`, '', playbookFor(g.family).replace(/^### /gm, '##### '), '')
  }
  L.push('## Known issues', '')
  if (!r.knownIssues.length) L.push('Microsoft lists no known issues for these updates at the time of the last check.')
  for (const k of r.knownIssues) L.push(`- **${k.title}** (${k.status}${k.carriedFrom ? `, still open from ${k.carriedFrom}` : ''}). ${k.summary} [Microsoft's page](${k.url})`)
  L.push('', '## All CVEs', '', '| CVE | Title | Family | Severity | Impact | CVSS | Exploited | Disclosed | KEV | KBs |', '|---|---|---|---|---|---|---|---|---|---|')
  for (const c of r.cves) L.push(`| [${c.id}](${c.url}) | ${mdEsc(c.title)} | ${FAMILY_LABELS[c.family]} | ${c.severity ?? ''} | ${c.impact ?? ''} | ${c.cvss ?? ''} | ${c.exploited ? 'Yes' : 'No'} | ${c.disclosed ? 'Yes' : 'No'} | ${c.kev ? 'Yes' : 'No'} | ${c.kbs.join(' ')} |`)
  L.push('')
  if (r.changelog.length) {
    L.push('## What changed since release', '')
    for (const ch of [...r.changelog].reverse()) for (const line of ch.changes) L.push(`- ${ch.at.slice(0, 10)}: ${line}`)
    L.push('')
  }
  L.push('## Questions people ask', '')
  for (const f of r.faqs) L.push(`### ${f.question}`, '', f.answer, '')
  L.push('## Sources', '', `${SOURCE_LINE} Last checked ${r.lastSyncedAt.slice(0, 16).replace('T', ' ')} UTC. ${DISCLAIMER}`, '', '- [Microsoft Security Update Guide](https://msrc.microsoft.com/update-guide)', `- [MSRC CVRF document ${r.month}](https://api.msrc.microsoft.com/cvrf/v3.0/cvrf/${r.month})`, "- [CISA Known Exploited Vulnerabilities](https://www.cisa.gov/known-exploited-vulnerabilities-catalog)", '- [Windows release health](https://learn.microsoft.com/windows/release-health/)', '', `Data: [CSV](${url}.csv) · [JSON](${url}.json)`, '')
  return L.join('\n')
}
