/**
 * Setup guides freshness check (setup guides handoff §3). Runs in GitHub Actions, never on the droplet.
 *
 *   npm run guides:freshness                     every published guide: check, write `freshness`, raise tasks, update the digest issue
 *   npm run guides:freshness -- --guide <slug>   one guide
 *   npm run guides:freshness -- --dry-run        check and print, write nothing
 *   npm run guides:freshness -- --preflight      check only that the site, key and bot role are set up
 *   npm run guides:freshness -- --seeds          PR mode: check src/seed/guides (standard, links, CLI, IaC); no API; exit 1 on errors or High
 *
 * Env: PAYLOAD_URL (the site), PAYLOAD_SITE_BOT_KEY (API key of the one site bot: it can only write the freshness
 * group and its own tasks; the old PAYLOAD_FRESHNESS_BOT_KEY is still read as a fallback), GITHUB_TOKEN +
 * GITHUB_REPOSITORY (release feeds and the weekly digest issue).
 *
 * The bot never edits instructions. The only automatic fix is a source URL that permanently redirects to the same
 * document; it's logged on a task as auto-fixed.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, appendFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { GUIDE_SEEDS } from '../../src/seed/guides'
import { validateGuide } from '../../src/guides/validate'
import { fill } from '../../src/guides/template'
import type { Fingerprint, FreshnessSignal, GuideData, GuideStep, Severity, Signal } from '../../src/guides/types'
import {
  RELEASE_WATCH, checkCliCall, checkPsCall, classifyLink, compareFingerprint, fingerprint, newMajor, parseCli, parsePowerShell,
  planTasks, recheckDue, RECHECK_DAYS, reviewDue, robotsDisallows, setupProblem, stateOf, weekTitle, type CliHelp, type Hop, type PsCall,
} from './checks'
import { permissionReport, siteBotKey } from '../site-bot/bot'

const args = process.argv.slice(2)
const flag = (f: string) => args.includes(f)
const opt = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined }
const SEEDS = flag('--seeds')
const PREFLIGHT_ONLY = flag('--preflight')
const DRY = flag('--dry-run') || SEEDS
const ONLY = opt('--guide')
const NOW = new Date()
const NOW_ISO = NOW.toISOString()
const UA = 'TechiesHelpFreshnessBot/1.0 (+https://techieshelp.com/guides; checks that guide sources still exist)'
const BASE = (process.env.PAYLOAD_URL ?? '').replace(/\/$/, '')
const { key: KEY, from: KEY_FROM } = siteBotKey(process.env)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const log = (...m: unknown[]) => console.log(...m)

type Guide = GuideData & { id: number | string }
type Found = FreshnessSignal & { autofix?: { from: string; to: string } }

// ---------- Payload REST (bot API key) ----------

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(`${BASE}/api${path}`, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `users API-Key ${KEY}`, ...(init.headers ?? {}) } })
  if (!r.ok) throw new Error(`${init.method ?? 'GET'} ${path}: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`)
  return (await r.json()) as T
}

async function loadGuides(): Promise<Guide[]> {
  if (SEEDS) return GUIDE_SEEDS.filter((g) => !ONLY || g.slug === ONLY).map((g) => ({ ...g, id: g.slug })) as unknown as Guide[]
  if (!BASE || !KEY) throw new Error('Set PAYLOAD_URL and PAYLOAD_FRESHNESS_BOT_KEY (or use --seeds).')
  const out: Guide[] = []
  for (let page = 1; ; page++) {
    const q = `where[status][equals]=published${ONLY ? `&where[slug][equals]=${encodeURIComponent(ONLY)}` : ''}&depth=0&limit=50&page=${page}`
    const r = await api<{ docs: Guide[]; hasNextPage: boolean }>(`/guides?${q}`)
    out.push(...r.docs)
    if (!r.hasNextPage) break
  }
  return out
}

// ---------- Fetching sources, politely ----------

const robotsCache = new Map<string, string>()
const lastHit = new Map<string, number>()
async function polite(host: string) {
  const wait = (lastHit.get(host) ?? 0) + 1500 - Date.now()
  if (wait > 0) await sleep(wait)
  lastHit.set(host, Date.now())
}
async function allowed(url: string): Promise<boolean> {
  const u = new URL(url)
  if (!robotsCache.has(u.host)) {
    try {
      const r = await fetch(`${u.origin}/robots.txt`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) })
      robotsCache.set(u.host, r.ok ? await r.text() : '')
    } catch { robotsCache.set(u.host, '') }
  }
  return !robotsDisallows(robotsCache.get(u.host)!, u.pathname)
}

const pageCache = new Map<string, { hops: Hop[]; html: string; headers: Record<string, string> }>()
async function fetchPage(url: string) {
  if (pageCache.has(url)) return pageCache.get(url)!
  const hops: Hop[] = []
  let cur = url, html = '', headers: Record<string, string> = {}
  for (let i = 0; i < 6; i++) {
    await polite(new URL(cur).host)
    try {
      const r = await fetch(cur, { redirect: 'manual', headers: { 'User-Agent': UA, Accept: 'text/html' }, signal: AbortSignal.timeout(20000) })
      hops.push({ url: cur, status: r.status })
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { cur = new URL(r.headers.get('location')!, cur).toString(); continue }
      if (r.ok) { html = await r.text(); headers = Object.fromEntries(r.headers.entries()) }
      break
    } catch { hops.push({ url: cur, status: 0 }); break }
  }
  const res = { hops, html, headers }
  pageCache.set(url, res)
  return res
}

// ---------- CLIs and PowerShell on the runner ----------

const has = (bin: string) => spawnSync(bin, ['--version'], { encoding: 'utf8', timeout: 60000 }).status === 0
const tools = { az: has('az'), aws: has('aws'), gcloud: has('gcloud'), oci: has('oci'), pwsh: has('pwsh'), terraform: has('terraform') }
const quietEnv = { ...process.env, AWS_PAGER: '', PAGER: 'cat', MANPAGER: 'cat', CLOUDSDK_CORE_DISABLE_PROMPTS: '1', AZURE_CORE_COLLECT_TELEMETRY: 'no', AZURE_CORE_NO_COLOR: '1', OCI_CLI_SUPPRESS_FILE_PERMISSIONS_WARNING: 'True' }
const helpCache = new Map<string, CliHelp>()
function cliHelp(tool: 'az' | 'aws' | 'gcloud' | 'oci', words: string[]): CliHelp {
  const k = `${tool} ${words.join(' ')}`
  if (!helpCache.has(k)) {
    // aws uses a "help" sub-command; the others take --help.
    const r = spawnSync(tool, tool === 'aws' ? [...words, 'help'] : [...words, '--help'], { encoding: 'utf8', timeout: 90000, env: quietEnv })
    helpCache.set(k, { ok: r.status === 0, text: `${r.stdout ?? ''}\n${r.stderr ?? ''}` })
  }
  return helpCache.get(k)!
}

type PsInfo = { exists: boolean; params: string[]; deprecated?: boolean }
function psInfo(cmdlets: string[]): Map<string, PsInfo | undefined> {
  const out = new Map<string, PsInfo | undefined>()
  if (!tools.pwsh || !cmdlets.length) return out
  const script = `$ErrorActionPreference='SilentlyContinue'; $names = ConvertFrom-Json '${JSON.stringify(cmdlets).replace(/'/g, "''")}'
$res = @{}; foreach ($n in $names) { $c = Get-Command -Name $n -ErrorAction SilentlyContinue | Select-Object -First 1
 if ($c) { $dep = [bool]($c.ScriptBlock -and $c.ScriptBlock.Attributes | Where-Object { $_.TypeId.Name -eq 'ObsoleteAttribute' }); $res[$n] = @{ exists = $true; params = @($c.Parameters.Keys); deprecated = $dep } } else { $res[$n] = @{ exists = $false; params = @() } } }
$res | ConvertTo-Json -Depth 4 -Compress`
  const r = spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', timeout: 600000 })
  let parsed: Record<string, PsInfo> = {}
  try { parsed = JSON.parse(r.stdout || '{}') } catch { return out }
  // A missing cmdlet only counts if its module is one we install (Graph "Mg", Az); otherwise we can't tell.
  for (const n of cmdlets) out.set(n, parsed[n]?.exists ? parsed[n] : /-(Mg|Az)[A-Z]/.test(n) ? { exists: false, params: [] } : undefined)
  return out
}

// ---------- IaC ----------

/** Concatenate a guide's snippets (defaults filled) and map error lines back to steps. */
function combined(g: Guide, field: 'bicep' | 'terraform') {
  const parts: { key: string; from: number; to: number }[] = []
  let text = '', line = 1
  for (const s of g.steps) {
    const code = s[field]
    if (!code) continue
    const body = fill(code, g.variables ?? [], {}, field).trimEnd() + '\n\n'
    const n = body.split('\n').length - 1
    parts.push({ key: s.key, from: line, to: line + n - 1 })
    text += body
    line += n
  }
  return { text, stepAt: (l: number) => parts.find((p) => l >= p.from && l <= p.to)?.key ?? parts[0]?.key }
}

function iacSignals(g: Guide): Found[] {
  const out: Found[] = []
  const add = (step: string | undefined, detail: string) => out.push({ stepKey: step, signal: 'iacInvalid', severity: 'high', detail: detail.slice(0, 300), at: NOW_ISO })
  const bicep = combined(g, 'bicep')
  if (bicep.text.trim() && tools.az) {
    const dir = mkdtempSync(join(tmpdir(), 'gd-bicep-'))
    writeFileSync(join(dir, 'main.bicep'), bicep.text)
    const r = spawnSync('az', ['bicep', 'build', '--file', join(dir, 'main.bicep'), '--stdout'], { encoding: 'utf8', timeout: 300000, env: quietEnv })
    if (r.status !== 0) for (const m of `${r.stderr}`.matchAll(/main\.bicep\((\d+),\d+\)\s*:\s*Error\s+([^\n]+)/g)) add(bicep.stepAt(Number(m[1])), `Bicep: ${m[2]}`)
    if (r.status !== 0 && !out.length) add(bicep.stepAt(1), `Bicep build failed: ${(r.stderr || '').split('\n')[0]}`)
    rmSync(dir, { recursive: true, force: true })
  }
  const tf = combined(g, 'terraform')
  if (tf.text.trim() && tools.terraform) {
    const dir = mkdtempSync(join(tmpdir(), 'gd-tf-'))
    writeFileSync(join(dir, 'main.tf'), tf.text)
    const init = spawnSync('terraform', ['init', '-backend=false', '-input=false', '-no-color'], { cwd: dir, encoding: 'utf8', timeout: 600000 })
    if (init.status !== 0) add(tf.stepAt(1), `terraform init failed: ${(init.stderr || init.stdout).split('\n').find((l) => l.trim()) ?? ''}`)
    else {
      const v = spawnSync('terraform', ['validate', '-json', '-no-color'], { cwd: dir, encoding: 'utf8', timeout: 300000 })
      try {
        const j = JSON.parse(v.stdout) as { valid: boolean; diagnostics: { severity: string; summary: string; range?: { start: { line: number } } }[] }
        for (const d of j.diagnostics.filter((x) => x.severity === 'error')) add(tf.stepAt(d.range?.start.line ?? 1), `Terraform: ${d.summary}`)
        for (const d of j.diagnostics.filter((x) => x.severity === 'warning' && /deprecat/i.test(x.summary))) out.push({ stepKey: tf.stepAt(d.range?.start.line ?? 1), signal: 'cliDeprecated', severity: 'medium', detail: `Terraform: ${d.summary}`, at: NOW_ISO })
      } catch { if (v.status !== 0) add(tf.stepAt(1), 'terraform validate failed') }
    }
    rmSync(dir, { recursive: true, force: true })
  }
  return out
}

// ---------- Release feeds ----------

async function latestTags(): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const w of RELEASE_WATCH) {
    try {
      const r = await fetch(`https://api.github.com/repos/${w.repo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': UA, ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) }, signal: AbortSignal.timeout(15000) })
      if (r.ok) out[w.repo] = ((await r.json()) as { tag_name: string }).tag_name
    } catch { /* feed unavailable this week */ }
  }
  return out
}

// ---------- One guide ----------

const stepsCiting = (g: Guide, url: string) => g.steps.filter((s) => (s.sources ?? []).some((x) => x.url === url))

async function checkGuide(g: Guide, tags: Record<string, string>, ps: Map<string, PsInfo | undefined>) {
  const signals: Found[] = []
  const add = (s: Omit<Found, 'at'>) => signals.push({ ...s, at: NOW_ISO })
  const prevFp = new Map((g.freshness?.fingerprints ?? []).map((f) => [f.url, f]))
  const fps: Fingerprint[] = []
  const skipped: string[] = []

  if (!SEEDS && reviewDue(g.lastReviewedAt, g.reviewIntervalDays, NOW)) add({ signal: 'reviewDue', severity: 'low', detail: `Last reviewed ${g.lastReviewedAt?.slice(0, 10) ?? 'never'}; interval ${g.reviewIntervalDays ?? 180} days` })
  else if (!SEEDS && recheckDue(g.lastReviewedAt, NOW)) add({ signal: 'reviewDue', severity: 'low', detail: `${RECHECK_DAYS}-day re-check: last reviewed ${g.lastReviewedAt?.slice(0, 10)}. Check portal paths, setting labels and rollbacks against the sources, then mark the guide reviewed.` })

  const urls = [...new Set(g.steps.flatMap((s) => (s.sources ?? []).map((x) => x.url)))]
  for (const url of urls) {
    if (!(await allowed(url))) { skipped.push(url); if (prevFp.has(url)) fps.push(prevFp.get(url)!); continue }
    const page = await fetchPage(url)
    const link = classifyLink(page.hops)
    const steps = stepsCiting(g, url)
    if (link.outcome === 'broken') for (const s of steps) add({ stepKey: s.key, signal: 'brokenLink', severity: 'high', detail: `${url}: ${link.detail}`, sourceUrl: url })
    if (link.outcome === 'autofix') for (const s of steps) add({ stepKey: s.key, signal: 'brokenLink', severity: 'low', detail: `Auto-fixed: ${url} ${link.detail}`, sourceUrl: link.url, autofix: { from: url, to: link.url } })
    if (link.outcome === 'unknown') { skipped.push(`${url} (${link.detail})`); if (prevFp.has(url)) fps.push(prevFp.get(url)!); continue }
    if (!page.html) continue
    const finalUrl = link.outcome === 'autofix' ? link.url : url
    const next = fingerprint({ url: finalUrl, html: page.html, headers: page.headers }, NOW_ISO)
    const prev = prevFp.get(url) ?? prevFp.get(finalUrl)
    const cmp = compareFingerprint(prev, next, g.lastReviewedAt)
    if (cmp.outcome === 'changed') {
      for (const s of steps) add({ stepKey: s.key, signal: 'sourceChanged', severity: 'medium', detail: `${url}: ${cmp.detail}`, sourceUrl: finalUrl, changedOn: cmp.changedOn })
      fps.push(prev!) // keep the old marker until someone marks the guide reviewed
    } else fps.push(cmp.outcome === 'same' ? prev! : next)
  }

  for (const s of g.steps) {
    const bash = [s.cli?.code, s.verify?.shell !== 'powershell' ? s.verify?.code : null].filter(Boolean).join('\n')
    for (const call of parseCli(fill(bash, g.variables ?? [], {}, 'bash'))) {
      if (!tools[call.tool]) continue
      const r = checkCliCall(call, (w) => cliHelp(call.tool, w))
      if (r) add({ stepKey: s.key, ...r })
    }
    const pwsh = [s.powershell, s.verify?.shell === 'powershell' ? s.verify.code : null].filter(Boolean).join('\n')
    for (const call of parsePowerShell(pwsh)) {
      const r = checkPsCall(call, ps.get(call.cmdlet))
      if (r) add({ stepKey: s.key, ...r })
    }
  }
  signals.push(...iacSignals(g))
  for (const n of newMajor(g.worksWith, tags)) add(n)
  return { signals, fps, skipped }
}

function psCallsOf(guides: Guide[]): string[] {
  const calls: PsCall[] = guides.flatMap((g) => g.steps.flatMap((s: GuideStep) => parsePowerShell([s.powershell, s.verify?.shell === 'powershell' ? s.verify.code : ''].filter(Boolean).join('\n'))))
  return [...new Set(calls.map((c) => c.cmdlet))]
}

// ---------- Writing results ----------

type TaskDoc = { id: number; dedupeKey?: string; severity?: Severity; status: string; source: string; step?: string; reports?: number }

async function writeResults(g: Guide, signals: Found[], fps: Fingerprint[]) {
  const open = (await api<{ docs: TaskDoc[] }>(`/improvement-tasks?where[guide][equals]=${g.id}&where[status][in]=open,inProgress&limit=500&depth=0`)).docs
  // Open reader reports are signals too (Medium, or High at 3+ reports).
  const readerSignals: FreshnessSignal[] = open.filter((t) => t.source === 'readerReport').map((t) => ({ stepKey: t.step, signal: 'readerReport' as Signal, severity: t.severity ?? 'medium', detail: `${t.reports ?? 1} reader report(s)`, at: NOW_ISO }))
  const autofix = signals.filter((s) => s.autofix)
  const publicSignals = [...signals.filter((s) => !s.autofix), ...(readerSignals as Found[])].map(({ autofix: _a, ...s }) => s as FreshnessSignal)
  const data: Record<string, unknown> = { freshness: { state: stateOf(publicSignals), lastCheckedAt: NOW_ISO, signals: publicSignals, fingerprints: fps } }
  if (autofix.length) {
    const map = new Map(autofix.map((a) => [a.autofix!.from, a.autofix!.to]))
    data.steps = g.steps.map((s) => ({ ...s, sources: (s.sources ?? []).map((x) => ({ ...x, url: map.get(x.url) ?? x.url })) }))
  }
  await api(`/guides/${g.id}`, { method: 'PATCH', body: JSON.stringify(data) })

  const plan = planTasks(g.slug, signals.map(({ autofix: _a, ...s }) => s), open.filter((t) => t.source === 'freshnessBot'))
  const created: { severity: Severity; title: string }[] = []
  const body = (s: FreshnessSignal) => ({ itemType: 'guide', itemId: g.slug, guide: g.id, step: s.stepKey ?? undefined, source: 'freshnessBot', signal: s.signal, severity: s.severity, evidence: { detail: s.detail, sourceUrl: s.sourceUrl, changedOn: s.changedOn, checkedAt: NOW_ISO }, autoFixed: /^Auto-fixed/.test(s.detail) })
  for (const c of plan.create) {
    await api('/improvement-tasks', { method: 'POST', body: JSON.stringify({ ...body(c.signal), dedupeKey: c.dedupeKey, status: 'open' }) })
    created.push({ severity: c.signal.severity, title: `${g.title}${c.signal.stepKey ? ` · step ${c.signal.stepKey}` : ''}: ${c.signal.detail}` })
  }
  for (const u of plan.update) await api(`/improvement-tasks/${u.id}`, { method: 'PATCH', body: JSON.stringify(body(u.signal)) })
  return created
}

// ---------- Weekly digest issue ----------

/** Scheduled catch-up runs (Tuesday to Thursday) skip themselves once this week's report issue exists. */
async function alreadyRanThisWeek(): Promise<boolean> {
  const repo = process.env.GITHUB_REPOSITORY, token = process.env.GITHUB_TOKEN
  if (!repo || !token) return false
  const r = await fetch(`https://api.github.com/repos/${repo}/issues?labels=guides-freshness&state=all&per_page=10`, { headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` } }).catch(() => undefined)
  if (!r?.ok) return false
  const issues = (await r.json()) as { title: string }[]
  return issues.some((i) => i.title === weekTitle(NOW))
}

async function digest(items: { severity: Severity; title: string }[], summary: string) {
  const repo = process.env.GITHUB_REPOSITORY, token = process.env.GITHUB_TOKEN
  if (!repo || !token) return
  const gh = (path: string, init: RequestInit = {}) => fetch(`https://api.github.com/repos/${repo}${path}`, { ...init, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'User-Agent': UA, 'Content-Type': 'application/json' } })
  const title = weekTitle(NOW)
  const important = items.filter((i) => i.severity !== 'low')
  const text = [`New High and Medium tasks from the weekly setup-guides freshness check. Fix them in the admin panel (Setup guides → Improvement tasks), then use “Mark reviewed” on the guide.`, '', ...(important.length ? important.map((i) => `- **${i.severity.toUpperCase()}** ${i.title}`) : ['Nothing new this week.']), '', summary].join('\n')
  await gh('/labels', { method: 'POST', body: JSON.stringify({ name: 'guides-freshness', color: 'c58a1d' }) }).catch(() => undefined)
  const issues = (await (await gh('/issues?labels=guides-freshness&state=open&per_page=20')).json()) as { number: number; title: string }[]
  const current = issues.find((i) => i.title === title)
  if (current) await gh(`/issues/${current.number}`, { method: 'PATCH', body: JSON.stringify({ body: text }) })
  else {
    for (const old of issues) await gh(`/issues/${old.number}`, { method: 'PATCH', body: JSON.stringify({ state: 'closed' }) })
    const made = (await (await gh('/issues', { method: 'POST', body: JSON.stringify({ title, body: text, labels: ['guides-freshness'] }) })).json()) as { number?: number }
    // Pinning needs GraphQL, which the gh CLI on the runner has.
    if (made.number) spawnSync('gh', ['issue', 'pin', String(made.number), '--repo', repo], { encoding: 'utf8', env: { ...process.env, GH_TOKEN: token } })
  }
}

// ---------- Setup preflight ----------

/** Live runs only: prove the site answers, the key works and it's the freshness-bot's, before doing anything. */
async function preflight() {
  let status: number | undefined, body: unknown, error: string | undefined
  if (BASE && KEY) {
    try {
      const r = await fetch(`${BASE}/api/access`, { headers: { Authorization: `users API-Key ${KEY}`, 'User-Agent': UA }, signal: AbortSignal.timeout(20000) })
      status = r.status
      body = await r.json().catch(() => undefined)
    } catch (e) { error = (e as Error).message }
  }
  const problem = setupProblem({ url: BASE, key: KEY, from: KEY_FROM, status, body, error })
  const report = body ? permissionReport(body) : []
  const used = KEY_FROM ? `Key from the ${KEY_FROM} secret${KEY_FROM === 'PAYLOAD_SITE_BOT_KEY' ? '' : ' (an old name: move it to PAYLOAD_SITE_BOT_KEY)'}.` : ''
  if (!problem) {
    log(`Setup OK: ${BASE} accepts the site bot key. ${used}\n${report.join('\n')}`)
    if (PREFLIGHT_ONLY && process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Site bot: set up ✅\n\n${used}\n\n${report.map((l) => `- ${l}`).join('\n')}\n`)
    return
  }
  console.log(`::error title=Site bot isn’t set up::${problem.title}`)
  log(`✗ ${problem.title}\n  How to fix: ${problem.fix}\n${report.join('\n')}`)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Site bot: not set up\n\n**${problem.title}**\n\n**How to fix:** ${problem.fix}\n\n${used}\n\n${report.map((l) => `- ${l}`).join('\n')}\n\nThen run the workflow again with “setup_check” ticked.\n`)
  process.exit(1)
}

// ---------- Main ----------

async function main() {
  if (process.env.GITHUB_EVENT_NAME === 'schedule' && (await alreadyRanThisWeek())) {
    log(`This week's check has already run (issue “${weekTitle(NOW)}” exists): this catch-up run has nothing to do.`)
    return
  }
  if (!SEEDS) await preflight()
  if (PREFLIGHT_ONLY) return
  const guides = await loadGuides()
  log(`Checking ${guides.length} guide(s)${SEEDS ? ' from seed files' : ''}. CLIs: ${Object.entries(tools).filter(([, v]) => v).map(([k]) => k).join(', ') || 'none'}`)
  const tags = await latestTags()
  const ps = psInfo(psCallsOf(guides))
  const created: { severity: Severity; title: string }[] = []
  const lines: string[] = ['| Guide | State | High | Medium | Low | Skipped sources |', '| --- | --- | --- | --- | --- | --- |']
  let failed = false

  for (const g of guides) {
    if (SEEDS) {
      const errs = validateGuide(g).filter((i) => i.level === 'error')
      for (const e of errs) log(`✗ ${g.slug} ${e.where}: ${e.msg}`)
      if (errs.length) failed = true
    }
    const { signals, fps, skipped } = await checkGuide(g, tags, ps)
    const n = (s: Severity) => signals.filter((x) => x.severity === s && !x.autofix).length
    for (const s of signals) log(`${s.severity === 'high' ? '✗' : s.severity === 'medium' ? '!' : '·'} ${g.slug}${s.stepKey ? ` [${s.stepKey}]` : ''} ${s.signal}: ${s.detail}`)
    lines.push(`| ${g.slug} | ${stateOf(signals.filter((s) => !s.autofix))} | ${n('high')} | ${n('medium')} | ${n('low')} | ${skipped.length} |`)
    if (SEEDS && n('high')) failed = true
    if (!DRY) {
      try { created.push(...(await writeResults(g, signals, fps))) } catch (e) { log(`✗ couldn't write results for ${g.slug}: ${(e as Error).message}`); failed = true }
    }
  }

  const summary = lines.join('\n')
  log(`\n${summary}`)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Setup guides freshness\n\n${summary}\n`)
  if (!DRY) await digest(created, summary)
  if (failed) process.exit(1)
}

main().catch((e) => { console.error(e); process.exit(1) })
