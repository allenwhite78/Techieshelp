/**
 * MSRC CVRF v3.0 → the internal model. Pure functions, no network.
 *
 * CVRF shape notes (checked against real 2026 documents, see fixtures/):
 *  - Notes: Type 2 Description, 4 FAQ, 6 "Customer Action Required" (Yes/No), 7 product tag, 8 assigning CNA.
 *    Monthly documents also carry thousands of third-party CVEs (Linux/Mariner, Chrome, GitHub…); only CNA
 *    "Microsoft" records are Microsoft's own fixes. Edge's Chromium CVEs are CNA "Chrome" and are kept only as
 *    an "Edge" count, never as Microsoft CVEs. Old documents (2017) have no CNA note at all.
 *  - Threats: Type 0 impact, 1 exploit status ("Publicly Disclosed:No;Exploited:No;Latest Software Release:…"),
 *    3 severity. All per product.
 *  - Remediations: Type 2 vendor fix (Description = KB number or text, URL, FixedBuild, RestartRequired,
 *    SubType "Security Update" | "Monthly Rollup" | "Security Hotpatch Update" | "Click to Run" …),
 *    3 release notes (URL to the KB article), 6 known issue (KB with known issues), 1 mitigation, 0 workaround.
 */
import { FAMILY_ORDER, classify } from '../../src/patch-tuesday/families'
import { SEVERITIES, msrcCveUrl, type Cve, type FamilyId, type Severity } from '../../src/patch-tuesday/types'

type Txt = { Value?: string }
export type CvrfNote = { Title?: string; Type?: number; Value?: string }
export type CvrfThreat = { Type: number; Description?: Txt; ProductID?: string[] }
export type CvrfRemediation = {
  Type: number
  SubType?: string
  Description?: Txt
  URL?: string
  ProductID?: string[]
  FixedBuild?: string
  RestartRequired?: Txt
  Supercedence?: string
}
export type CvrfVuln = {
  CVE: string
  Title?: Txt
  Notes?: CvrfNote[]
  Threats?: CvrfThreat[]
  Remediations?: CvrfRemediation[]
  CVSSScoreSets?: { BaseScore?: number; Vector?: string; ProductID?: string[] }[]
  CWE?: { ID?: string; Value?: string }[]
  ProductStatuses?: { ProductID?: string[]; Type?: number }[]
  RevisionHistory?: { Number?: string; Date?: string; Description?: Txt }[]
}
export type CvrfBranch = { Items?: { ProductID: string; Value: string }[]; Branch?: CvrfBranch[] }
export type CvrfDoc = {
  DocumentTitle?: Txt
  DocumentTracking?: { Identification?: { ID?: Txt }; InitialReleaseDate?: string; CurrentReleaseDate?: string; RevisionHistory?: { Number?: string; Date?: string }[] }
  ProductTree?: { FullProductName?: { ProductID: string; Value: string }[]; Branch?: CvrfBranch[] }
  Vulnerability?: CvrfVuln[]
}

export type UpdateListItem = { ID: string; Alias?: string; DocumentTitle: string; InitialReleaseDate: string; CurrentReleaseDate: string; CvrfUrl: string }

const MONTHLY = /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{4} Security Updates$/

/**
 * Which documents belong to a Patch Tuesday month: the monthly document plus any extra Microsoft security
 * document released in the same calendar month (e.g. 2017-May-B, "May 8 2017 Security Updates"). Mariner
 * release notes are not Microsoft Windows/Office security releases and are skipped.
 */
export function documentsForMonth(list: UpdateListItem[], month: string): UpdateListItem[] {
  const main = list.find((d) => d.ID === month)
  if (!main) return []
  const ym = main.InitialReleaseDate.slice(0, 7)
  const extra = list.filter((d) => d.ID !== month && d.ID.startsWith(month) && /Security Updates$/i.test(d.DocumentTitle) && !/Mariner/i.test(d.DocumentTitle) && d.InitialReleaseDate.slice(0, 7) === ym)
  return [main, ...extra]
}

export function isMonthlyRelease(d: UpdateListItem): boolean {
  return MONTHLY.test(d.DocumentTitle) && /^\d{4}-[A-Z][a-z]{2}$/.test(d.ID)
}

/** Monthly releases, newest first. */
export function monthlyReleases(list: UpdateListItem[]): UpdateListItem[] {
  return list.filter(isMonthlyRelease).sort((a, b) => b.InitialReleaseDate.localeCompare(a.InitialReleaseDate))
}

export function productMap(doc: CvrfDoc): Map<string, string> {
  const m = new Map<string, string>()
  for (const p of doc.ProductTree?.FullProductName ?? []) m.set(p.ProductID, p.Value)
  const walk = (b?: CvrfBranch[]) => {
    for (const x of b ?? []) {
      for (const i of x.Items ?? []) if (!m.has(i.ProductID)) m.set(i.ProductID, i.Value)
      walk(x.Branch)
    }
  }
  walk(doc.ProductTree?.Branch)
  return m
}

const note = (v: CvrfVuln, type: number) => (v.Notes ?? []).filter((n) => n.Type === type)
const cnaOf = (v: CvrfVuln) => note(v, 8)[0]?.Title ?? null

/** Microsoft's own CVEs. Records with no CNA note (older documents) are Microsoft's. */
export const isMicrosoftCve = (v: CvrfVuln) => (cnaOf(v) ?? 'Microsoft') === 'Microsoft'
/** Chromium CVEs that Microsoft lists for Edge. */
export const isEdgeChromium = (v: CvrfVuln) => cnaOf(v) === 'Chrome'

export function parseFlags(s: string): { disclosed: boolean; exploited: boolean; exploitability: string | null } {
  const parts = Object.fromEntries(
    s
      .split(';')
      .map((p) => p.split(':'))
      .filter((p) => p.length >= 2)
      .map(([k, ...v]) => [k!.trim(), v.join(':').trim()]),
  )
  const latest = parts['Latest Software Release'] ?? null
  return {
    disclosed: /^yes$/i.test(parts['Publicly Disclosed'] ?? ''),
    exploited: /^yes$/i.test(parts['Exploited'] ?? '') || /Exploitation Detected/i.test(latest ?? ''),
    exploitability: latest && latest !== 'N/A' ? latest : null,
  }
}

const sevRank = (s: string) => SEVERITIES.indexOf(s as Severity)
const strip = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim()

/** FAQ headings that mean "installing the update isn't enough". Matched on the bold question text only. */
const MANUAL_STEP = /registry|enforcement (mode|phase)|audit mode|additional (steps|action)|manual(ly)? (step|action|update)|must (also )?(enable|configure|update|take|apply)|after installing (the|this) update.*(also|need)|re-?deploy|update (the )?(certificate|boot media|firmware)/i

export function manualStepsFromFaq(v: CvrfVuln): boolean {
  for (const n of note(v, 4)) {
    const questions = [...(n.Value ?? '').matchAll(/<strong>([\s\S]*?)<\/strong>/gi)].map((m) => strip(m[1]!))
    if (questions.some((q) => MANUAL_STEP.test(q))) return true
  }
  return false
}

export const kbOf = (s?: string | null) => (s && /^\d{6,8}$/.test(s.trim()) ? `KB${s.trim()}` : null)

export type NormalisedFix = { family: FamilyId; version: string; kb: string | null; kind: string; build: string | null; restart: 'Yes' | 'No' | 'Maybe' | null; kbUrl: string | null; hotpatch: boolean; cve: string; exploited: boolean; knownIssue: boolean; published: string | null }

export type Normalised = {
  cves: Cve[]
  fixes: NormalisedFix[]
  unknownProducts: string[]
  edgeChromium: number
  thirdParty: number
}

export function normalise(docs: CvrfDoc[]): Normalised {
  const cves = new Map<string, Cve>()
  const fixes: NormalisedFix[] = []
  const unknown = new Set<string>()
  let edgeChromium = 0
  let thirdParty = 0

  for (const doc of docs) {
    const products = productMap(doc)
    for (const v of doc.Vulnerability ?? []) {
      if (isEdgeChromium(v)) {
        edgeChromium++
        continue
      }
      if (!isMicrosoftCve(v)) {
        thirdParty++
        continue
      }
      const productIds = new Set([...(v.ProductStatuses ?? []).flatMap((s) => s.ProductID ?? []), ...(v.Remediations ?? []).flatMap((r) => r.ProductID ?? [])])
      const classified = [...productIds].map((id) => {
        const name = products.get(id) ?? id
        const c = classify(name)
        if (!c.known) unknown.add(name)
        return { id, ...c }
      })
      const byId = new Map(classified.map((c) => [c.id, c]))
      const famCount = new Map<FamilyId, number>()
      for (const c of classified) famCount.set(c.family, (famCount.get(c.family) ?? 0) + 1)
      // Microsoft sometimes publishes or revises a CVE with no products attached yet. File it under Other rather
      // than leave it with no family, which the release schema rejects (December 2026 run, issue #72).
      const families: FamilyId[] = famCount.size ? [...famCount.keys()] : ['other']
      const family = FAMILY_ORDER.find((f) => f !== 'other' && famCount.has(f)) ?? 'other'

      let severity: Severity | null = null
      let impact: string | null = null
      let disclosed = false
      let exploited = false
      let exploitability: string | null = null
      for (const t of v.Threats ?? []) {
        const d = t.Description?.Value ?? ''
        if (t.Type === 3 && sevRank(d) >= 0 && (severity === null || sevRank(d) < sevRank(severity))) severity = d as Severity
        if (t.Type === 0 && d && !impact) impact = d
        if (t.Type === 1) {
          const f = parseFlags(d)
          disclosed ||= f.disclosed
          exploited ||= f.exploited
          if (f.exploitability && (!exploitability || /More Likely|Detected/.test(f.exploitability))) exploitability = f.exploitability
        }
      }
      const scores = (v.CVSSScoreSets ?? []).filter((s) => typeof s.BaseScore === 'number')
      const best = scores.sort((a, b) => (b.BaseScore ?? 0) - (a.BaseScore ?? 0))[0]
      const car = note(v, 6).find((n) => /Customer Action Required/i.test(n.Title ?? ''))?.Value
      const rems = v.Remediations ?? []
      const kbs = new Set<string>()
      let hotpatch = false
      const knownIssueKbs = new Set(rems.filter((r) => r.Type === 6).map((r) => kbOf(r.Description?.Value)).filter(Boolean) as string[])
      const fixStart = fixes.length
      for (const r of rems.filter((r) => r.Type === 2)) {
        const kb = kbOf(r.Description?.Value)
        if (kb) kbs.add(kb)
        const isHot = /Hotpatch/i.test(r.SubType ?? '')
        hotpatch ||= isHot
        const restart = (r.RestartRequired?.Value ?? '').trim()
        const seen = new Set<string>()
        for (const pid of r.ProductID ?? []) {
          const c = byId.get(pid) ?? { family: 'other' as FamilyId, version: products.get(pid) ?? pid }
          const key = `${c.family}|${c.version}|${kb}|${r.SubType}`
          if (seen.has(key)) continue
          seen.add(key)
          const fixedBuild = r.FixedBuild?.trim() || null
          const buildIsUrl = fixedBuild !== null && /^https?:\/\//i.test(fixedBuild)
          const kbArticle = rems.find((x) => x.Type === 3 && kb !== null && kbOf(x.SubType) === kb)?.URL ?? (buildIsUrl ? fixedBuild : null) ?? (r.URL && !/catalog\.update/i.test(r.URL) ? r.URL : null)
          fixes.push({
            family: c.family,
            version: c.version,
            kb,
            kind: isHot ? 'Hotpatch' : (r.SubType ?? 'Security Update'),
            build: buildIsUrl ? null : fixedBuild,
            restart: restart === 'Yes' || restart === 'No' || restart === 'Maybe' ? restart : null,
            kbUrl: kbArticle && /^https:\/\//.test(kbArticle) ? kbArticle : null,
            hotpatch: isHot,
            cve: v.CVE,
            exploited,
            knownIssue: kb ? knownIssueKbs.has(kb) : false,
            published: null,
          })
        }
      }
      const revs = (v.RevisionHistory ?? []).filter((r) => r.Number && r.Date)
      const sorted = [...revs].sort((a, b) => Number(b.Number) - Number(a.Number))
      const lastRev = sorted[0]
      const firstRev = sorted.at(-1)
      const versions = [...new Set(classified.filter((c) => c.family !== 'other' || families.length === 1).map((c) => c.version))].sort()
      const cve: Cve = {
        id: v.CVE,
        title: (v.Title?.Value ?? v.CVE).trim(),
        family,
        families,
        versions: versions.slice(0, 40),
        tag: note(v, 7)[0]?.Title ?? null,
        severity,
        impact,
        cvss: best?.BaseScore ?? null,
        vector: best?.Vector ?? null,
        exploited,
        disclosed,
        exploitability,
        kev: null,
        kbs: [...kbs].sort(),
        customerAction: car === 'Yes' ? 'required' : car === 'No' ? 'not-required' : 'unknown',
        hasMitigation: rems.some((r) => r.Type === 1),
        hasWorkaround: rems.some((r) => r.Type === 0),
        manualSteps: manualStepsFromFaq(v),
        hotpatch,
        cwe: v.CWE?.[0]?.ID ?? null,
        revision: lastRev ? { number: String(lastRev.Number), date: lastRev.Date!.slice(0, 10) } : null,
        published: firstRev?.Date && !firstRev.Date.startsWith('0001') ? firstRev.Date.slice(0, 10) : null,
        url: msrcCveUrl(v.CVE),
      }
      for (let i = fixStart; i < fixes.length; i++) fixes[i]!.published = cve.published
      const prev = cves.get(v.CVE)
      cves.set(v.CVE, prev ? mergeCve(prev, cve) : cve)
    }
  }
  return { cves: [...cves.values()], fixes, unknownProducts: [...unknown].sort(), edgeChromium, thirdParty }
}

function mergeCve(a: Cve, b: Cve): Cve {
  return {
    ...a,
    families: [...new Set([...a.families, ...b.families])],
    versions: [...new Set([...a.versions, ...b.versions])].sort().slice(0, 40),
    kbs: [...new Set([...a.kbs, ...b.kbs])].sort(),
    exploited: a.exploited || b.exploited,
    disclosed: a.disclosed || b.disclosed,
    manualSteps: a.manualSteps || b.manualSteps,
    hotpatch: a.hotpatch || b.hotpatch,
  }
}

/** Counts straight from the raw documents, for the sanity check against the normalised release. */
export function rawTotals(docs: CvrfDoc[]): { microsoft: number; exploited: number; critical: number } {
  const ids = new Set<string>()
  const exploited = new Set<string>()
  const critical = new Set<string>()
  for (const d of docs)
    for (const v of d.Vulnerability ?? []) {
      if (!isMicrosoftCve(v)) continue
      ids.add(v.CVE)
      if ((v.Threats ?? []).some((t) => t.Type === 1 && parseFlags(t.Description?.Value ?? '').exploited)) exploited.add(v.CVE)
      if ((v.Threats ?? []).some((t) => t.Type === 3 && t.Description?.Value === 'Critical')) critical.add(v.CVE)
    }
  return { microsoft: ids.size, exploited: exploited.size, critical: critical.size }
}
