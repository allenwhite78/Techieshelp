/**
 * Site-wide freshness check (roadmap C2 item 2, Chalks 12 Dec 2026): articles, cheat sheets, walkthroughs and tools,
 * on the same weekly run and the same site bot as the guides check. Runs in GitHub Actions, never on the droplet.
 *
 *   npx tsx scripts/site-freshness/run.ts                 check everything, raise and close tasks, add to the weekly issue
 *   npx tsx scripts/site-freshness/run.ts --dry-run       check and print, write nothing
 *   npx tsx scripts/site-freshness/run.ts --type article  one content type (article | cheat-sheet | walkthrough | app)
 *
 * For each published item: every external link (dead, or moved to a different page, as the guides check decides)
 * and a 90-day review flag (articles and walkthroughs: last content update; cheat sheets: their "checked" date;
 * tools: their "last checked" date in code). Output is improvement tasks only: it never edits content. Tasks it
 * raised close themselves once the problem has gone. Tool source links follow once C1's Sources component gives
 * them a machine-readable form; until then, links on the tool pages are checked.
 *
 * Env: PAYLOAD_URL, PAYLOAD_SITE_BOT_KEY (old secret names read as fallbacks), GITHUB_TOKEN + GITHUB_REPOSITORY;
 * FRESHNESS_NOW (testing only: pretend it's that date).
 */
import { appendFileSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { classifyLink, weekTitle } from '../guides-freshness/checks'
import { politeFetcher } from '../guides-freshness/fetch'
import { siteBotKey } from '../site-bot/bot'
import { getSheet } from '../../src/cheatsheets'
import { getScene } from '../../src/walkthroughs/scenes'
import { extractUrls, parseChecked, planSiteTasks, reviewFinding, type Finding, type ItemType, type OpenTask } from './collect'

const args = process.argv.slice(2)
const DRY = args.includes('--dry-run')
const ONLY = (() => { const i = args.indexOf('--type'); return i >= 0 ? args[i + 1] : undefined })()
// FRESHNESS_NOW pretends it's another date (testing the review flags and task closing); unset in the workflow.
const NOW = process.env.FRESHNESS_NOW ? new Date(process.env.FRESHNESS_NOW) : new Date()
const UA = 'TechiesHelpFreshnessBot/1.0 (+https://techieshelp.com/about; checks that links still work)'
const BASE = (process.env.PAYLOAD_URL ?? '').replace(/\/$/, '')
const { key: KEY } = siteBotKey(process.env)
const { allowed, fetchPage } = politeFetcher(UA)
const log = (...m: unknown[]) => console.log(...m)

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(`${BASE}/api${path}`, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `users API-Key ${KEY}`, 'User-Agent': UA, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(30000) })
  if (!r.ok) throw new Error(`${init.method ?? 'GET'} ${path}: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`)
  return (await r.json()) as T
}

async function all<T>(collection: string, where: string): Promise<T[]> {
  const out: T[] = []
  for (let page = 1; ; page++) {
    const r = await api<{ docs: T[]; hasNextPage: boolean }>(`/${collection}?${where}&depth=0&limit=50&page=${page}`)
    out.push(...r.docs)
    if (!r.hasNextPage) return out
  }
}

type Doc = { id: number; slug?: string | null; title?: string | null; name?: string | null; contentUpdatedAt?: string | null; updatedAt?: string; component?: string | null; status?: string | null }
type Item = { itemType: ItemType; itemId: string; title: string; urls: string[]; review: Finding | null }

/** Each coded tool's "last checked" date, read from its source files (LAST_CHECKED = 'December 2026'). */
function toolCheckedDates(): Map<string, string> {
  const dir = join(process.cwd(), 'src/apps')
  const registry = readFileSync(join(dir, 'registry.tsx'), 'utf8')
  const files = readdirSync(dir).filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('.test.ts'))
  const out = new Map<string, string>()
  for (const m of registry.matchAll(/'([a-z0-9-]+)':\s*dynamic\(\(\)\s*=>\s*import\('\.\/([A-Za-z0-9]+)'\)\)/g)) {
    const [, key, base] = m
    for (const f of files.filter((f) => f === `${base}.tsx` || f.startsWith(`${base}.`))) {
      const hit = /LAST_CHECKED\s*=\s*'([^']+)'/.exec(readFileSync(join(dir, f), 'utf8'))
      if (hit) { out.set(key!, hit[1]!); break }
    }
  }
  return out
}

async function loadItems(): Promise<Item[]> {
  const items: Item[] = []
  const want = (t: ItemType) => !ONLY || ONLY === t
  if (want('article')) {
    for (const a of await all<Doc & Record<string, unknown>>('articles', 'where[_status][equals]=published')) {
      const d = parseChecked(a.contentUpdatedAt ?? a.updatedAt)
      items.push({ itemType: 'article', itemId: a.slug ?? String(a.id), title: a.title ?? '', urls: extractUrls(a), review: reviewFinding('article', a.slug ?? String(a.id), a.title ?? '', d, NOW, 'Last updated') })
    }
  }
  if (want('cheat-sheet')) {
    for (const c of await all<Doc & Record<string, unknown>>('cheat-sheets', 'where[status][equals]=live')) {
      const sheet = getSheet(c.slug ?? '')
      if (!sheet) continue
      items.push({ itemType: 'cheat-sheet', itemId: c.slug!, title: sheet.title, urls: extractUrls([sheet, c]), review: reviewFinding('cheat-sheet', c.slug!, sheet.title, parseChecked(sheet.checked), NOW, 'Checked against its sources') })
    }
  }
  if (want('walkthrough')) {
    for (const w of await all<Doc & Record<string, unknown>>('walkthroughs', 'where[status][not_equals]=planned')) {
      const d = parseChecked(w.contentUpdatedAt ?? w.updatedAt)
      items.push({ itemType: 'walkthrough', itemId: w.slug!, title: w.title ?? '', urls: extractUrls([getScene(w.slug ?? ''), w]), review: reviewFinding('walkthrough', w.slug!, w.title ?? '', d, NOW, 'Last updated') })
    }
  }
  if (want('app')) {
    const checked = toolCheckedDates()
    for (const t of await all<Doc & Record<string, unknown>>('apps', 'where[status][in]=live,beta')) {
      const lc = t.component ? checked.get(t.component) : undefined
      items.push({ itemType: 'app', itemId: t.slug!, title: t.name ?? t.title ?? '', urls: extractUrls(t), review: lc ? reviewFinding('app', t.slug!, t.name ?? '', parseChecked(lc), NOW, `"Last checked ${lc}":`) : null })
    }
  }
  return items
}

async function linkFindings(items: Item[]): Promise<{ findings: Finding[]; checked: number; skipped: number }> {
  const findings: Finding[] = []
  const urls = [...new Set(items.flatMap((i) => i.urls))]
  const verdict = new Map<string, string | null>()
  let skipped = 0
  for (const u of urls) {
    if (!(await allowed(u))) { skipped++; verdict.set(u, null); continue }
    const r = classifyLink((await fetchPage(u)).hops)
    verdict.set(u, r.outcome === 'broken' ? r.detail ?? 'broken' : null)
  }
  for (const i of items) for (const u of i.urls) {
    const why = verdict.get(u)
    if (why) findings.push({ itemType: i.itemType, itemId: i.itemId, title: i.title, signal: 'brokenLink', severity: 'high', url: u, detail: `${u}: ${why}` })
  }
  return { findings, checked: urls.length - skipped, skipped }
}

async function writeTasks(findings: Finding[]) {
  const types = ONLY ? [ONLY] : ['article', 'cheat-sheet', 'walkthrough', 'app']
  const open = await all<OpenTask>('improvement-tasks', `where[source][equals]=freshnessBot&where[status][in]=open,inProgress&where[itemType][in]=${types.join(',')}`)
  const plan = planSiteTasks(findings, open)
  const body = (f: Finding) => ({ itemType: f.itemType, itemId: f.itemId, source: 'freshnessBot', signal: f.signal, severity: f.severity, text: f.detail, evidence: { detail: f.detail, url: f.url ?? null, title: f.title, lastSeen: NOW.toISOString() } })
  for (const c of plan.create) await api('/improvement-tasks', { method: 'POST', body: JSON.stringify({ ...body(c), dedupeKey: c.dedupeKey, status: 'open' }) })
  for (const u of plan.update) await api(`/improvement-tasks/${u.id}`, { method: 'PATCH', body: JSON.stringify(body(u.finding)) })
  for (const id of plan.close) await api(`/improvement-tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'done', evidence: { detail: `No longer found on ${NOW.toISOString().slice(0, 10)}: fixed, removed or reviewed.` } }) })
  return plan
}

/** Add this run's section to this week's report issue (the guides step creates it just before). */
async function addToWeeklyIssue(section: string) {
  const repo = process.env.GITHUB_REPOSITORY, token = process.env.GITHUB_TOKEN
  if (!repo || !token) return
  const gh = (path: string, init: RequestInit = {}) => fetch(`https://api.github.com/repos/${repo}${path}`, { ...init, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } })
  const issues = (await (await gh('/issues?labels=guides-freshness&state=open&per_page=20')).json()) as { number: number; title: string; body?: string | null }[]
  const issue = issues.find((i) => i.title === weekTitle(NOW))
  if (!issue) { log('No weekly issue found to add to (the guides step creates it).'); return }
  const START = '<!-- site-freshness -->', END = '<!-- /site-freshness -->'
  const old = issue.body ?? ''
  const block = `${START}\n${section}\n${END}`
  const body = old.includes(START) ? old.replace(new RegExp(`${START}[\\s\\S]*?${END}`), block) : `${old}\n\n${block}`
  await gh(`/issues/${issue.number}`, { method: 'PATCH', body: JSON.stringify({ body }) })
}

async function main() {
  if (!BASE || !KEY) throw new Error('Set PAYLOAD_URL and PAYLOAD_SITE_BOT_KEY.')
  const items = await loadItems()
  const reviews = items.map((i) => i.review).filter((f): f is Finding => !!f)
  const { findings: broken, checked, skipped } = await linkFindings(items)
  const findings = [...broken, ...reviews]
  for (const f of findings) log(`${f.severity === 'high' ? '✗' : '·'} ${f.itemType} ${f.itemId}: ${f.detail}`)

  const label: Record<ItemType, string> = { article: 'Articles', 'cheat-sheet': 'Cheat sheets', walkthrough: 'Walkthroughs', app: 'Tools' }
  const rows = (Object.keys(label) as ItemType[]).filter((t) => !ONLY || ONLY === t).map((t) => {
    const n = items.filter((i) => i.itemType === t).length
    const b = broken.filter((f) => f.itemType === t).length
    const r = reviews.filter((f) => f.itemType === t).length
    return `| ${label[t]} | ${n} | ${b} | ${r} |`
  })
  let plan = { create: [] as unknown[], update: [] as unknown[], close: [] as unknown[] }
  if (!DRY) plan = await writeTasks(findings)
  const section = [
    '## Articles, cheat sheets, walkthroughs and tools',
    '',
    `${checked} external links checked (${skipped} skipped: robots.txt). Tasks: ${plan.create.length} new, ${plan.update.length} still open, ${plan.close.length} closed${DRY ? ' (dry run: nothing written)' : ''}. Work through them in Admin → Engagement → Improvement tasks.`,
    '',
    '| Type | Checked | Broken links | Due a 90-day review |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
    ...broken.slice(0, 40).map((f) => `- **${label[f.itemType]}** \`${f.itemId}\`: ${f.detail}`),
  ].join('\n')
  log(`\n${section}`)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${section}\n`)
  if (!DRY) await addToWeeklyIssue(section)
}

main().catch((e) => { console.error(e); process.exit(1) })
