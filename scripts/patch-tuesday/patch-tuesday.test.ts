import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { classify } from '../../src/patch-tuesday/families'
import { buildUbr, prioritise, tierOf, windowsVerifySnippet } from '../../src/patch-tuesday/guidance'
import { parseBlocks } from '../../src/patch-tuesday/markdownBlocks'
import { knownIssueSummary } from '../../src/patch-tuesday/text'
import { msrcCveUrl, releaseSchema, type Cve } from '../../src/patch-tuesday/types'
import { matches, releaseMarkdown, toCsv, FILTER_DEFAULTS } from '../../src/patch-tuesday/view'
import { cabSummary } from '../../src/patch-tuesday/cab'
import { generate } from '../playbooks'
import { buildRelease, compareBuild, diffReleases, prerequisiteText, type BuildInput } from './build'
import { documentsForMonth, isMicrosoftCve, monthlyReleases, normalise, parseFlags, rawTotals, type CvrfDoc, type UpdateListItem } from './cvrf'
import { healthLooksRight, parseHealth } from './scrape/health'
import { historyLooksRight, parseHistory } from './scrape/history'
import { kbLooksRight, parseKb } from './scrape/kb'
import { parseWindows11Lifecycle, windows11Label } from './scrape/lifecycle'

const FX = join(import.meta.dirname, 'fixtures')
const html = (f: string, dir = 'html') => readFileSync(join(FX, dir, f), 'utf8')
const cvrf = (id: string): CvrfDoc => JSON.parse(gunzipSync(readFileSync(join(FX, 'cvrf', `cvrf-${id}.json.gz`))).toString())
const list: UpdateListItem[] = JSON.parse(readFileSync(join(FX, 'cvrf', 'cvrf-updates.json'), 'utf8')).value
const index: { file: string; finalUrl: string }[] = JSON.parse(readFileSync(join(FX, 'index.json'), 'utf8')).files
const urlOf = (f: string) => index.find((x) => x.file === f)!.finalUrl
const kev = JSON.parse(readFileSync(join(FX, 'kev.json'), 'utf8')).vulnerabilities

function input(month: string, overrides: Partial<BuildInput> = {}): BuildInput {
  const docs = documentsForMonth(list, month)
  const history = ['history-win11-24h2.html', 'history-server-2022.html', 'history-win10-22h2.html'].flatMap((f) => parseHistory(html(f), urlOf(f)).entries)
  const kbPages = new Map<string, { url: string; page: ReturnType<typeof parseKb> | null }>()
  if (month === '2026-Nov')
    for (const [kb, f] of [['KB5132061', 'kb-1.html'], ['KB5131080', 'kb-2.html'], ['KB5131090', 'kb-3.html'], ['KB5131096', 'kb-5131096.html']] as const) kbPages.set(kb, { url: urlOf(f), page: parseKb(html(f), urlOf(f)) })
  const health = new Map<string, { url: string; issues: ReturnType<typeof parseHealth>['issues'] | null }>()
  for (const f of ['health-status-windows-11-24h2.html', 'health-status-windows-11-25h2.html', 'health-status-windows-server-2025.html', 'health-status-windows-server-2022.html', 'health-status-windows-10-22h2.html']) {
    const h = parseHealth(html(f), urlOf(f))
    health.set(h.version, { url: urlOf(f), issues: h.issues })
  }
  return { month, documents: docs, docs: docs.map((d) => cvrf(d.ID)), kev, history, kbPages, health, lifecycle: parseWindows11Lifecycle(html('lifecycle-windows11.html')), problems: [], now: '2026-12-08T08:00:00.000Z', previous: null, ...overrides }
}

describe('CVRF list', () => {
  it('finds the monthly releases, newest first, and skips Mariner notes', () => {
    const m = monthlyReleases(list)
    expect(m[0]!.ID).toBe('2026-Nov')
    expect(m.every((d) => /Security Updates$/.test(d.DocumentTitle))).toBe(true)
    expect(m.some((d) => /Mariner/.test(d.DocumentTitle))).toBe(false)
  })
  it('groups an out-of-band document with its month (2017-May-B)', () => {
    const docs = documentsForMonth(list, '2017-May')
    expect(docs.map((d) => d.ID)).toEqual(['2017-May', '2017-May-B'])
  })
})

describe('CVRF normaliser on real documents', () => {
  it('November 2026: Microsoft CVEs only, counts match the raw document', () => {
    const doc = cvrf('2026-Nov')
    const n = normalise([doc])
    expect(n.cves.length).toBe(rawTotals([doc]).microsoft)
    expect(n.cves.every((c) => c.id.startsWith('CVE-'))).toBe(true)
    expect(n.unknownProducts).toEqual([])
    // Third-party CNA records in the document are never treated as Microsoft's.
    expect(doc.Vulnerability!.filter((v) => !isMicrosoftCve(v)).every((v) => !n.cves.some((c) => c.id === v.CVE))).toBe(true)
  })
  it('July 2026: three exploited CVEs, with severity, impact, CVSS and KBs', () => {
    const n = normalise([cvrf('2026-Jul')])
    const ex = n.cves.filter((c) => c.exploited).map((c) => c.id).sort()
    expect(ex).toEqual(['CVE-2026-56155', 'CVE-2026-56164', 'CVE-2026-58644'])
    const sp = n.cves.find((c) => c.id === 'CVE-2026-58644')!
    expect(sp).toMatchObject({ family: 'sharepoint', severity: 'Critical', impact: 'Remote Code Execution', cvss: 9.8 })
    expect(sp.kbs.length).toBeGreaterThan(0)
    expect(sp.url).toBe(msrcCveUrl('CVE-2026-58644'))
    // Microsoft lists mitigating factors for the SharePoint EoP: shown as a link, never copied.
    expect(n.cves.find((c) => c.id === 'CVE-2026-56164')!.hasMitigation).toBe(true)
  })
  it('2017-May-B (out-of-band): an extra document with no vulnerability records adds nothing and breaks nothing', () => {
    // The only non-monthly Microsoft document in the CVRF list. Microsoft published it empty; its CVE sits in
    // the May 2017 monthly document. The pipeline must cope with that rather than fail the month.
    const extra = cvrf('2017-May-B')
    expect(extra.Vulnerability ?? []).toHaveLength(0)
    const nov = cvrf('2026-Nov')
    expect(normalise([nov, extra]).cves.length).toBe(normalise([nov]).cves.length)
    expect(rawTotals([extra]).microsoft).toBe(0)
  })
  it('a CVE published with no products yet is filed under Other, not left with no family', () => {
    // December 2026: Microsoft revised the month with two CVEs carrying no ProductStatuses or Remediations,
    // and the release schema (families: min 1) failed the whole month.
    const nov = cvrf('2026-Nov')
    const v = nov.Vulnerability!.find((x) => isMicrosoftCve(x))!
    const bare = { ...v, ProductStatuses: [], Remediations: [] }
    const n = normalise([{ ...nov, Vulnerability: [bare] }])
    expect(n.cves).toHaveLength(1)
    expect(n.cves[0]).toMatchObject({ id: v.CVE, families: ['other'], family: 'other' })
  })
  it('reads the exploit flags string', () => {
    expect(parseFlags('Publicly Disclosed:No;Exploited:Yes;Latest Software Release:Exploitation Detected')).toEqual({ disclosed: false, exploited: true, exploitability: 'Exploitation Detected' })
    expect(parseFlags('Publicly Disclosed:Yes;Exploited:No;Latest Software Release:Exploitation More Likely')).toEqual({ disclosed: true, exploited: false, exploitability: 'Exploitation More Likely' })
  })
  it('classifies product names into families', () => {
    expect(classify('Windows 11 Version 24H2 for x64-based Systems')).toMatchObject({ family: 'windows-11', version: 'Windows 11, version 24H2' })
    expect(classify('Windows Server 2025 (Server Core installation)')).toMatchObject({ family: 'windows-server', version: 'Windows Server 2025' })
    expect(classify('Windows 10 Version 22H2 for 32-bit Systems')).toMatchObject({ family: 'windows-10', version: 'Windows 10, version 22H2' })
    expect(classify('Microsoft Office LTSC 2024 for 64-bit editions')).toMatchObject({ family: 'office', version: 'Microsoft Office LTSC 2024' })
    expect(classify('Microsoft Exchange Server 2019 Cumulative Update 15')).toMatchObject({ family: 'exchange' })
    expect(classify('HEIF Image Extension on Windows 11 version 24H2')).toMatchObject({ family: 'store-apps' })
    expect(classify('Something Brand New 2027')).toMatchObject({ family: 'other', known: false })
    // Names from the December 2026 run's unknown-products warning.
    for (const n of ['dotnet-dump', 'dotnet-debugger-extensions', 'Microsoft.PowerShell.PlatyPS 1.0', 'msquic.openssl on Linux']) expect(classify(n)).toMatchObject({ family: 'dotnet-dev', known: true })
    expect(classify('Microsoft Tunnel VPN Gateway')).toMatchObject({ family: 'cloud', known: true })
    for (const n of ['Linux', 'RD Core Linux SDK on Linux', 'Microsoft Identity Manager on Windows Server 2022', 'Microsoft AutoUpdate for Mac', 'kernel-mshv-6.6.137.mshv2-2.azl3.x86_64 on Azure Linux 3.0', 'winhttp.dll is a system dll it implements windows HTTP services API']) expect(classify(n)).toMatchObject({ family: 'other', known: true })
  })
})

const cve = (o: Partial<Cve>): Cve => ({
  id: 'CVE-2027-0001',
  title: 'Windows Thing Elevation of Privilege Vulnerability',
  family: 'windows-11',
  families: ['windows-11'],
  versions: [],
  tag: null,
  severity: 'Important',
  impact: 'Elevation of Privilege',
  cvss: 7.8,
  vector: null,
  exploited: false,
  disclosed: false,
  exploitability: 'Exploitation Less Likely',
  kev: null,
  kbs: ['KB5000001'],
  customerAction: 'required',
  hasMitigation: false,
  hasWorkaround: false,
  manualSteps: false,
  hotpatch: false,
  cwe: null,
  revision: null,
  published: '2027-01-12',
  url: msrcCveUrl('CVE-2027-0001'),
  ...o,
})

describe('guidance rules', () => {
  it('tiers: exploited or KEV → 1; critical RCE, more likely, disclosed or manual steps → 2; else 3', () => {
    expect(tierOf(cve({ exploited: true })).tier).toBe(1)
    expect(tierOf(cve({ kev: { dateAdded: '2027-01-12', dueDate: '2027-02-02', ransomware: false } })).tier).toBe(1)
    expect(tierOf(cve({ severity: 'Critical', impact: 'Remote Code Execution' })).tier).toBe(2)
    expect(tierOf(cve({ exploitability: 'Exploitation More Likely' })).tier).toBe(2)
    expect(tierOf(cve({ disclosed: true })).tier).toBe(2)
    expect(tierOf(cve({ severity: 'Critical', impact: 'Elevation of Privilege' })).tier).toBe(3)
    expect(tierOf(cve({})).tier).toBe(3)
  })
  it('pins CVEs that need steps beyond the update into "Patch this week"', () => {
    const t = tierOf(cve({ manualSteps: true }))
    expect(t.tier).toBe(2)
    expect(t.reasons).toContain('Needs steps beyond installing the update')
  })
  it('leaves cloud CVEs with "Customer Action Required: No" out of the tiers', () => {
    const p = prioritise([cve({ id: 'CVE-2027-0002', customerAction: 'not-required', exploited: true }), cve({ id: 'CVE-2027-0003' })])
    expect(p.map((x) => x.cve)).toEqual(['CVE-2027-0003'])
  })
  it('sorts by exposure inside a tier, then CVSS', () => {
    const p = prioritise([
      cve({ id: 'CVE-2027-0010', severity: 'Critical', impact: 'Remote Code Execution', cvss: 9.8, title: 'Windows Graphics Component Remote Code Execution Vulnerability' }),
      cve({ id: 'CVE-2027-0011', severity: 'Critical', impact: 'Remote Code Execution', cvss: 8.1, title: 'Microsoft Exchange Server Remote Code Execution Vulnerability' }),
      cve({ id: 'CVE-2027-0012', severity: 'Critical', impact: 'Remote Code Execution', cvss: 8.8, title: 'Windows DNS Server Remote Code Execution Vulnerability' }),
    ])
    expect(p.map((x) => x.cve)).toEqual(['CVE-2027-0011', 'CVE-2027-0012', 'CVE-2027-0010'])
    expect(p[0]!.exposure).toBe('Exchange Server')
  })
  it('builds the verification snippet from the fixed build', () => {
    expect(buildUbr('10.0.26100.9974')).toBe('26100.9974')
    expect(buildUbr('6.3.9600.23470')).toBe('9600.23470')
    expect(buildUbr('16.0.17932.21140')).toBe(null)
    const s = windowsVerifySnippet('10.0.26100.9974', 'KB5132061')!
    expect(s).toContain('[int]$v.CurrentBuild -eq 26100 -and [int]$v.UBR -ge 9974')
    expect(s).toContain('Get-HotFix -Id KB5132061')
    expect(windowsVerifySnippet(null, 'KB5132061')).toBe(null)
  })
  it('known-issue summaries are rule-written and short', () => {
    const s = knownIssueSummary({ versions: ['Windows 11, version 24H2'], originatingKb: 'KB5132061', kbs: [], status: 'Mitigated', resolvedBy: null })
    expect(s).toBe("Microsoft reports an issue affecting Windows 11, version 24H2 after installing KB5132061. Status: Mitigated. Details and any workaround are on Microsoft's linked page.")
  })
  it('compares builds numerically', () => {
    expect(compareBuild('10.0.26100.9974', '10.0.26100.9711')).toBeGreaterThan(0)
    expect(compareBuild('10.0.17763.9020', '10.0.26100.1')).toBeLessThan(0)
  })
  it('writes prerequisites in its own words', () => {
    expect(prerequisiteText({ kind: 'lcu', date: '2025-06-10', kb: 'KB5060842', ssuVersion: null, scope: null })).toBe('Needs a Windows update released on or after 10 June 2025 (for example KB5060842) already installed.')
    expect(prerequisiteText({ kind: 'ssu', date: null, kb: null, ssuVersion: '26100.9971', scope: null })).toBe('Needs servicing stack version 26100.9971 or later.')
  })
})

describe('scrapers against saved pages', () => {
  it('update history: KB → build, date and kind for every version in the navigation', () => {
    const r = parseHistory(html('history-win11-24h2.html'), urlOf('history-win11-24h2.html'))
    expect(historyLooksRight(r)).toBe(null)
    expect(r.versions).toContain('Windows 11, version 24H2')
    const e = r.entries.find((x) => x.kb === 'KB5132061' && x.version === 'Windows 11, version 24H2')!
    expect(e).toMatchObject({ date: '2026-11-10', kind: 'security', builds: ['26300.9974', '26200.9974', '26100.9974'] })
    expect(r.entries.some((x) => x.kind === 'oob')).toBe(true)
    expect(r.entries.some((x) => x.kind === 'preview')).toBe(true)
  })
  it('KB article: known issues by heading text, prerequisites and channels', () => {
    const k = parseKb(html('kb-1.html'), urlOf('kb-1.html'))
    expect(kbLooksRight(k, true)).toBe(null)
    expect(k.knownIssues.map((i) => i.title)).toContain('Windows might not start on devices with old versions of the PxHlpa64.sys driver')
    expect(k.knownIssues.find((i) => /PxHlpa64/.test(i.title))!.hasWorkaround).toBe(true)
    expect(k.prerequisites.some((p) => p.kind === 'ssu' && p.ssuVersion === '26100.9971')).toBe(true)
    expect(k.channels).toEqual(expect.arrayContaining(['Windows Update', 'Catalog', 'Windows Server Update Services']))
    // Exchange and SharePoint KBs have no Windows-style known-issues section, and that's fine for them.
    expect(kbLooksRight(parseKb(html('kb-5.html'), urlOf('kb-5.html')), false)).toBe(null)
  })
  it('release health: the known-issues table with KBs, status and anchors', () => {
    const h = parseHealth(html('health-status-windows-11-24h2.html'), urlOf('health-status-windows-11-24h2.html'))
    expect(healthLooksRight(h)).toBe(null)
    expect(h.version).toBe('Windows 11, version 24H2')
    const i = h.issues.find((x) => /PxHlpa64/.test(x.title))!
    expect(i).toMatchObject({ originatingKb: 'KB5132061', status: 'Confirmed', resolvedBy: null, originatingDate: '2026-11-10' })
    expect(i.url).toMatch(/#\d+msgdesc$/)
    expect(h.issues.find((x) => x.status === 'Resolved')!.resolvedBy).toMatch(/^KB\d+$/)
  })
  it('lifecycle: Windows 11 end-of-updates labels', () => {
    const l = parseWindows11Lifecycle(html('lifecycle-windows11.html'))
    const v24 = l.find((x) => x.version === 'Windows 11, version 24H2')
    expect(v24?.consumerEnded).toBe(true)
    expect(windows11Label(v24, '2026-11-10')).toMatch(/^Enterprise, Education and IoT Enterprise editions only/)
    expect(windows11Label(l.find((x) => x.version === 'Windows 11, version 25H2'), '2026-11-10')).toBe(null)
  })
})

describe('release health with nothing open', () => {
  it('reads Microsoft’s “no active known issues” page as zero issues, not a broken layout', () => {
    // Windows 10 22H2 since 15 Dec 2026: the table is gone and a sentence says so.
    const page = html('health-status-windows-10-22h2.html').replace(/<table[\s\S]*?<\/table>/g, '<p>There are no active known issues at this time.</p>')
    const h = parseHealth(page, urlOf('health-status-windows-10-22h2.html'))
    expect(h).toMatchObject({ tableFound: false, noneActive: true, issues: [] })
    expect(healthLooksRight(h, 5)).toBe(null)
  })
  it('still fails when the table is gone and nothing says why', () => {
    const page = html('health-status-windows-10-22h2.html').replace(/<table[\s\S]*?<\/table>/g, '')
    expect(healthLooksRight(parseHealth(page, urlOf('health-status-windows-10-22h2.html')))).toMatch(/table is missing/)
  })
})

describe('layout changed: the run must not fail silently', () => {
  it('each scraper reports the changed layout', () => {
    const k = parseKb(html('kb-1.html', 'layout-changed'), urlOf('kb-1.html'))
    expect(kbLooksRight(k, true)).toMatch(/Known issues in this update/)
    const h = parseHealth(html('health-status-windows-11-24h2.html', 'layout-changed'), urlOf('health-status-windows-11-24h2.html'))
    expect(healthLooksRight(h)).toMatch(/table is missing/)
    const hist = parseHistory(html('history-win11-24h2.html', 'layout-changed'), urlOf('history-win11-24h2.html'))
    expect(historyLooksRight(hist)).toMatch(/No version groups/)
  })
  it('an unreadable known-issues page holds the release back (draft-and-issue path)', () => {
    const base = input('2026-Nov')
    const kbPages = new Map(base.kbPages)
    kbPages.set('KB5132061', { url: urlOf('kb-1.html'), page: null })
    const { valid, problems, release } = buildRelease({ ...base, kbPages })
    expect(valid).toBe(false)
    expect(problems.some((p) => p.level === 'error' && /Couldn't read Microsoft's known-issues page automatically/.test(p.message))).toBe(true)
    expect(release.problems.length).toBeGreaterThan(0)
  })
})

describe('a KB page Microsoft refuses (HTTP 403)', () => {
  it('is a warning with the link, and the month still publishes', () => {
    const base = input('2026-Nov')
    const kbPages = new Map(base.kbPages)
    kbPages.set('KB5131080', { url: 'https://support.microsoft.com/help/5131080', page: null, reason: 'HTTP 403', blocked: true })
    const { valid, problems } = buildRelease({ ...base, kbPages })
    expect(valid).toBe(true)
    expect(problems).toEqual([expect.objectContaining({ level: 'warning', source: 'KB article KB5131080', message: expect.stringContaining('HTTP 403') })])
  })
})

describe('building a release', () => {
  const { release, valid, problems } = buildRelease(input('2026-Nov'))

  it('passes validation with no problems', () => {
    expect(problems).toEqual([])
    expect(valid).toBe(true)
    expect(releaseSchema.safeParse(release).success).toBe(true)
    expect(release.slug).toBe('2026-nov')
    expect(release.title).toBe('Patch Tuesday November 2026: what to patch first')
  })
  it('keeps one cumulative update per Windows version, the newest build', () => {
    const w24 = release.updates.filter((u) => u.version === 'Windows 11, version 24H2' && u.kind === 'Security Update')
    expect(w24).toHaveLength(1)
    expect(w24[0]).toMatchObject({ kb: 'KB5132061', build: '10.0.26100.9974', restart: 'Yes' })
    expect(w24[0]!.prerequisites.length).toBeGreaterThan(0)
    expect(w24[0]!.knownIssueIds.length).toBeGreaterThan(0)
    expect(release.updates.some((u) => u.kind === 'Hotpatch')).toBe(true)
  })
  it('labels Windows 10 22H2 as ESU only and Server 2012 as ESU', () => {
    expect(release.updates.find((u) => u.version === 'Windows 10, version 22H2')!.lifecycle!.label).toBe('Only available to devices enrolled in Extended Security Updates (ESU)')
    expect(release.updates.find((u) => u.version === 'Windows Server 2012')!.lifecycle!.label).toMatch(/Extended Security Updates/)
  })
  it('never fills a missing field: Office Click-to-Run has no KB or build', () => {
    const m365 = release.updates.find((u) => u.version === 'Microsoft 365 Apps for Enterprise')!
    expect(m365.kb).toBe(null)
    expect(m365.build).toBe(null)
  })
  it('merges KB and release-health known issues, newest status wins', () => {
    const k = release.knownIssues.find((x) => /PxHlpa64/.test(x.title))!
    expect(k.source).toBe('release-health')
    expect(k.status).toBe('Confirmed')
    expect(k.summary.split('. ').length).toBeLessThanOrEqual(4)
    const carried = release.knownIssues.find((x) => /SQL Server linked server/.test(x.title))!
    expect(carried.carriedFrom).toBe('2026-10')
  })
  it('stores only tiers 1 and 2, and the in-short names the exploited CVE', () => {
    expect(release.priorities.every((p) => p.tier < 3)).toBe(true)
    const ex = release.cves.filter((c) => c.exploited || c.kev)
    expect(release.priorities.filter((p) => p.tier === 1).map((p) => p.cve).sort()).toEqual(ex.map((c) => c.id).sort())
    expect(release.inShort).toContain(ex[0]!.id)
    expect(release.faqs.length).toBeGreaterThanOrEqual(3)
    expect(release.faqs.every((f) => f.question.endsWith('?'))).toBe(true)
  })
  it('records changes against the previous run', () => {
    const prev = structuredClone(release)
    prev.cves = prev.cves.slice(1).map((c) => (c.exploited ? { ...c, exploited: false, kev: null } : c))
    prev.knownIssues = prev.knownIssues.map((k) => ({ ...k, status: 'Investigating' }))
    const changes = diffReleases(prev, release)
    expect(changes.some((c) => /new CVE/.test(c))).toBe(true)
    expect(changes.some((c) => /now marked as exploited/.test(c))).toBe(true)
    expect(changes.some((c) => /changed from Investigating/.test(c))).toBe(true)
    const again = buildRelease(input('2026-Nov', { previous: prev }))
    expect(again.release.changelog.at(-1)!.changes.length).toBeGreaterThan(0)
  })
  it('the CSV, filters and Markdown twin agree with the data', () => {
    const csv = toCsv(release.cves)
    expect(csv.split('\r\n').length).toBe(release.cves.length + 2)
    expect(release.cves.filter((c) => matches(c, { ...FILTER_DEFAULTS, flag: 'exploited' })).length).toBe(release.cves.filter((c) => c.exploited).length)
    const md = releaseMarkdown(release, 'https://techieshelp.com/patch-tuesday/2026-nov', '2026-12-08')
    expect(md).toMatch(/^# Patch Tuesday November 2026/)
    expect(md).toContain('## In short')
    expect(md).toContain('## Questions people ask')
    expect(md).toContain('| CVE | Title |')
  })
  it('the CAB summary lists every Patch now item with its numbers and the source', () => {
    const text = cabSummary(release, 'https://techieshelp.com/patch-tuesday/2026-nov')
    expect(text).toMatch(/^Microsoft Patch Tuesday: November 2026/)
    expect(text).toContain(`Fixes: ${release.stats.total.toLocaleString('en-GB')}`)
    for (const p of release.priorities.filter((x) => x.tier === 1)) expect(text).toContain(p.cve)
    expect(text).toContain('Suggested rollout:')
    expect(text).toContain('https://techieshelp.com/patch-tuesday/2026-nov')
  })
})

describe('playbooks', () => {
  it('the generated module matches playbooks/*.md (run `npm run playbooks`)', () => {
    expect(readFileSync(join(import.meta.dirname, '../../src/patch-tuesday/playbooks.generated.ts'), 'utf8')).toBe(generate())
  })
  it('only use the supported Markdown subset, with https links', () => {
    const md = generate()
    expect(md).not.toMatch(/\]\(http:\/\//)
    const blocks = parseBlocks('### Title\n\nText with `code` and [a link](https://example.com).\n\n- one\n- two\n\n```powershell\nGet-Thing\n```')
    expect(blocks.map((b) => b.type)).toEqual(['h', 'p', 'ul', 'code'])
  })
})
