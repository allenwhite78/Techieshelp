/**
 * Patch Tuesday bot. Runs in GitHub Actions (.github/workflows/patch-tuesday.yml), never on the droplet.
 *
 *   npm run patch-tuesday -- [--month 2026-Nov | --backfill 6] [--if-changed] [--dry-run] [--out pt-out]
 *
 * Default: the latest monthly release (and the one before it if Microsoft revised it). --if-changed exits early
 * unless a CVRF document is new or its CurrentReleaseDate moved (the Tuesday-evening hourly runs).
 *
 * Env: SITE_URL, PAYLOAD_PATCH_BOT_KEY (publish), GITHUB_TOKEN + GITHUB_REPOSITORY (issues), PT_CACHE_DIR.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { slugOfMonth, type PatchRelease, type Problem } from '../../src/patch-tuesday/types'
import { raiseIssue } from './alert'
import { buildRelease, type KevEntry } from './build'
import { documentsForMonth, monthlyReleases, type CvrfDoc, type UpdateListItem } from './cvrf'
import { Fetcher } from './fetcher'
import { PayloadClient, type Stored } from './publish'
import { healthLooksRight, parseHealth, type HealthIssue } from './scrape/health'
import { historyLooksRight, parseHistory, type HistoryEntry } from './scrape/history'
import { kbLooksRight, parseKb, type KbPage } from './scrape/kb'
import { parseWindows11Lifecycle, type Win11Lifecycle } from './scrape/lifecycle'

const MSRC = 'https://api.msrc.microsoft.com/cvrf/v3.0'
const KEV = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'
const HISTORY_PAGES = [
  'https://support.microsoft.com/en-us/help/5045988', // Windows 11 (all versions in the navigation)
  'https://support.microsoft.com/en-us/help/5047442', // Windows Server 2025, 23H2, 2022
  'https://support.microsoft.com/en-us/help/5018682', // Windows 10, Server 2019, Server 2016
]
const LIFECYCLE = 'https://learn.microsoft.com/en-us/windows/release-health/windows11-release-information'
/** Release-health status pages, by the version name used in the updates table. */
export const HEALTH_PAGES: Record<string, string> = {
  'Windows 11, version 26H2': 'status-windows-11-26h2',
  'Windows 11, version 25H2': 'status-windows-11-25h2',
  'Windows 11, version 24H2': 'status-windows-11-24h2',
  'Windows Server 2025': 'status-windows-server-2025',
  'Windows Server 2022': 'status-windows-server-2022',
  'Windows 10, version 22H2': 'status-windows-10-22h2',
}

function args() {
  const a = process.argv.slice(2)
  const val = (k: string) => {
    const i = a.indexOf(k)
    return i >= 0 ? a[i + 1] : undefined
  }
  return {
    month: val('--month'),
    backfill: Number(val('--backfill') ?? 0),
    ifChanged: a.includes('--if-changed'),
    dryRun: a.includes('--dry-run'),
    out: val('--out') ?? 'pt-out',
  }
}

type Shared = { kev: KevEntry[]; history: HistoryEntry[]; lifecycle: Win11Lifecycle[]; health: Map<string, { url: string; issues: HealthIssue[] | null; problem?: string }>; problems: Problem[] }

async function loadShared(f: Fetcher): Promise<Shared> {
  const problems: Problem[] = []
  let kev: KevEntry[] = []
  try {
    kev = (await f.json<{ vulnerabilities: KevEntry[] }>(KEV)).vulnerabilities.filter((v) => /^CVE-/.test(v.cveID))
  } catch (e) {
    problems.push({ level: 'error', source: 'CISA KEV', message: `Couldn't read the KEV feed: ${String(e)}`, url: KEV })
  }
  const history: HistoryEntry[] = []
  for (const url of HISTORY_PAGES) {
    const r = await f.get(url)
    const parsed = r.ok ? parseHistory(r.body, r.url) : { entries: [], versions: [] }
    const bad = r.ok ? historyLooksRight(parsed) : `HTTP ${r.status}`
    if (bad) problems.push({ level: 'error', source: 'Update history', message: `${bad} Build numbers and release titles may be missing.`, url })
    history.push(...parsed.entries)
  }
  let lifecycle: Win11Lifecycle[] = []
  const lr = await f.get(LIFECYCLE)
  if (lr.ok) lifecycle = parseWindows11Lifecycle(lr.body)
  if (!lifecycle.length) problems.push({ level: 'warning', source: 'Windows 11 lifecycle', message: "Couldn't read the Windows 11 release information table. Lifecycle labels are missing.", url: LIFECYCLE })
  const health = new Map<string, { url: string; issues: HealthIssue[] | null; problem?: string }>()
  for (const [version, slug] of Object.entries(HEALTH_PAGES)) {
    const url = `https://learn.microsoft.com/en-us/windows/release-health/${slug}`
    const r = await f.get(url)
    if (r.status === 404) continue // not every version has a page (yet); nothing to read
    const parsed = r.ok ? parseHealth(r.body, url) : null
    const bad = parsed ? healthLooksRight(parsed) : `HTTP ${r.status}`
    health.set(version, { url, issues: bad ? null : parsed!.issues, problem: bad ?? undefined })
  }
  return { kev, history, lifecycle, health, problems }
}

async function buildMonth(f: Fetcher, list: UpdateListItem[], month: string, shared: Shared, previous: PatchRelease | null, out: string) {
  const documents = documentsForMonth(list, month)
  if (!documents.length) throw new Error(`No CVRF document for ${month}`)
  const docs: CvrfDoc[] = []
  for (const d of documents) {
    const body = await f.get(d.CvrfUrl, 'application/json')
    if (!body.ok) throw new Error(`CVRF ${d.ID} → ${body.status}`)
    await writeFile(join(out, `raw-cvrf-${d.ID}.json`), body.body)
    docs.push(JSON.parse(body.body))
  }
  // First pass without KB pages tells us which Windows KBs this month has; then read those KB articles.
  const first = buildRelease({ month, documents, docs, kev: shared.kev, history: shared.history, kbPages: new Map(), health: new Map(), lifecycle: shared.lifecycle, previous, problems: [], now: new Date().toISOString() })
  const kbPages = new Map<string, { url: string; page: KbPage | null; reason?: string; blocked?: boolean }>()
  const problems: Problem[] = [...shared.problems]
  const lcu = first.release.updates.filter((u) => ['windows-11', 'windows-server', 'windows-10'].includes(u.family) && u.kb && u.kind !== 'Hotpatch')
  for (const u of lcu) {
    if (kbPages.has(u.kb!)) continue
    // Prefer the update-history link; if Microsoft has moved that page, fall back to the short /help/<n> link.
    const short = `https://support.microsoft.com/help/${u.kb!.slice(2)}`
    const url = u.kbUrl ?? short
    let r = await f.get(url)
    if (!r.ok && url !== short) r = await f.get(short)
    const page = r.ok ? parseKb(r.body, r.url) : null
    const bad = page ? kbLooksRight(page, true) : `HTTP ${r.status}`
    if (!r.ok) console.log(`  ${url} → ${r.status}: ${r.body.replace(/\s+/g, ' ').slice(0, 300)}`)
    kbPages.set(u.kb!, { url: r.url || url, page: bad ? null : page, reason: bad ?? undefined, blocked: r.status === 403 || r.status === 404 })
  }
  const versionsHere = new Set(first.release.updates.map((u) => u.version))
  const health = new Map<string, { url: string; issues: HealthIssue[] | null; reason?: string }>()
  for (const [v, h] of shared.health) {
    if (!versionsHere.has(v)) continue
    health.set(v, { url: h.url, issues: h.issues, reason: h.problem })
  }
  return buildRelease({ month, documents, docs, kev: shared.kev, history: shared.history, kbPages, health, lifecycle: shared.lifecycle, previous, problems, now: new Date().toISOString() })
}

async function main() {
  const opt = args()
  await mkdir(opt.out, { recursive: true })
  const f = new Fetcher(process.env.PT_CACHE_DIR ?? '.pt-cache')
  const site = (process.env.SITE_URL ?? 'https://techieshelp.com').replace(/\/$/, '')
  const key = process.env.PAYLOAD_PATCH_BOT_KEY
  const payload = key && !opt.dryRun ? new PayloadClient(site, key) : null
  const repo = process.env.GITHUB_REPOSITORY
  const token = process.env.GITHUB_TOKEN
  if (!opt.dryRun && !payload) throw new Error('PAYLOAD_PATCH_BOT_KEY is not set (use --dry-run to build without publishing).')

  const list = (await f.json<{ value: UpdateListItem[] }>(`${MSRC}/updates`)).value
  const monthly = monthlyReleases(list)
  const months = opt.month ? [opt.month] : opt.backfill ? monthly.slice(0, opt.backfill).map((d) => d.ID) : monthly.slice(0, 2).map((d) => d.ID)

  // Which months need work: anything new or revised since the last stored run.
  const stored = new Map<string, Stored | null>()
  for (const m of months) stored.set(m, payload ? await payload.find(slugOfMonth(m)) : null)
  const todo = months.filter((m, i) => {
    if (!opt.ifChanged) return opt.month || opt.backfill ? true : i === 0 || changed(list, m, stored.get(m) ?? null)
    return changed(list, m, stored.get(m) ?? null)
  })
  if (!todo.length) {
    console.log('Nothing new or revised in the CVRF list. Exiting early.')
    return
  }

  const shared = await loadShared(f)
  const summary: string[] = []
  let failures = 0
  for (const m of todo) {
    const existing = stored.get(m) ?? null
    const { release, problems, valid } = await buildMonth(f, list, m, shared, existing?.data ?? null, opt.out)
    await writeFile(join(opt.out, `${release.slug}.json`), JSON.stringify(release, null, 1))
    const line = `${m}: ${release.stats.total} CVEs, ${release.stats.exploited} exploited, ${release.updates.length} update rows, ${release.knownIssues.length} known issues, ${problems.length} problems → ${valid ? 'valid' : 'NOT valid'}`
    console.log(line)
    summary.push(line)
    for (const p of problems) console.log(`  [${p.level}] ${p.source}: ${p.message}`)
    if (opt.dryRun) continue

    if (valid) {
      await payload!.save(release, 'published', existing)
    } else if (existing?.status === 'published') {
      // Never replace a live page with data that failed validation: keep it, record the problems, alert.
      await payload!.notePublishedProblems(existing, release.problems, release.lastSyncedAt)
    } else {
      await payload!.save(release, 'draft', existing)
    }
    if (problems.length && repo && token) {
      failures += valid ? 0 : 1
      const url = await raiseIssue({
        repo,
        token,
        title: `Patch Tuesday: ${release.title.replace(/: what to patch first$/, '')} needs a look`,
        problems,
        context: [
          valid ? 'The release **was published**, with these warnings.' : existing?.status === 'published' ? 'The new data **failed validation**, so the live page was left as it was.' : 'The release failed validation and was **saved as a draft**. It is not on the site.',
          `Run: ${process.env.GITHUB_SERVER_URL ?? 'https://github.com'}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID ?? ''}`,
        ],
      })
      console.log(`Issue: ${url}`)
    }
  }
  console.log(`Requests made: ${f.requests}`)
  await writeFile(join(opt.out, 'summary.txt'), summary.join('\n') + '\n')
  if (failures) process.exitCode = 1
}

function changed(list: UpdateListItem[], month: string, existing: Stored | null): boolean {
  if (!existing?.data) return true
  const docs = documentsForMonth(list, month)
  const seen = new Map(existing.data.documents.map((d) => [d.id, d.currentReleaseDate]))
  return docs.some((d) => (seen.get(d.ID) ?? '').slice(0, 19) !== d.CurrentReleaseDate.slice(0, 19))
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
