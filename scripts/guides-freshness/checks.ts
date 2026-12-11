/**
 * Setup guides freshness signals (setup guides handoff §3.2). Pure functions only, tested with fixtures in
 * checks.test.ts; run.ts does the fetching, CLI calls and writes. The bot never edits instructions: these
 * functions only decide what to flag.
 */
import { createHash } from 'node:crypto'
import type { Fingerprint, FreshnessSignal, FreshnessState, Severity, Signal } from '../../src/guides/types'

// ---------- Review due ----------

export function reviewDue(lastReviewedAt: string | null | undefined, intervalDays: number | null | undefined, now = new Date()): boolean {
  if (!lastReviewedAt) return true
  return now.getTime() - new Date(lastReviewedAt).getTime() > (intervalDays ?? 180) * 86_400_000
}

/**
 * Focus plan C.2.4: vendor portals move faster than the review interval, so every guide is re-checked 30 days
 * after it was last reviewed (for a new guide, 30 days after publishing, which sets lastReviewedAt).
 */
export const RECHECK_DAYS = 30
export function recheckDue(lastReviewedAt: string | null | undefined, now = new Date(), days = RECHECK_DAYS): boolean {
  return reviewDue(lastReviewedAt, days, now)
}

// ---------- Source fingerprints ----------

const meta = (html: string, name: string): string | undefined => {
  const re = new RegExp(`<meta\\s+[^>]*(?:name|property)=["']${name.replace(/[.:]/g, '\\$&')}["'][^>]*>`, 'i')
  const tag = re.exec(html)?.[0]
  return tag ? /content=["']([^"']+)["']/i.exec(tag)?.[1]?.trim() : undefined
}

/** "12/03/2026" (Microsoft Learn's ms.date is US order) or an ISO-like date → YYYY-MM-DD. */
export function normaliseDate(raw: string): string | undefined {
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw.trim())
  if (us) return `${us[3]}-${us[1]!.padStart(2, '0')}-${us[2]!.padStart(2, '0')}`
  const iso = /(\d{4})-(\d{2})-(\d{2})/.exec(raw)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10)
}

/** Main text of a page, without scripts, styles, navigation or markup, for the hash fallback. */
export function mainText(html: string): string {
  const body = /<main[\s\S]*?<\/main>/i.exec(html)?.[0] ?? /<article[\s\S]*?<\/article>/i.exec(html)?.[0] ?? html
  return body
    .replace(/<(script|style|noscript|nav|header|footer|aside|svg)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * The best "has this document changed?" marker a page offers, in order: Microsoft Learn ms.date, a
 * published "last updated"/modified date, ETag, Last-Modified, then a hash of the main article text.
 */
export function fingerprint(page: { url: string; html: string; headers?: Record<string, string | undefined> }, now = new Date().toISOString()): Fingerprint {
  const at = { url: page.url, recordedAt: now }
  const ms = meta(page.html, 'ms.date')
  if (ms && normaliseDate(ms)) return { ...at, kind: 'msDate', value: normaliseDate(ms)! }
  const mod = meta(page.html, 'article:modified_time') ?? meta(page.html, 'dcterms.modified') ?? meta(page.html, 'last-modified') ?? meta(page.html, 'date')
  if (mod && normaliseDate(mod)) return { ...at, kind: 'lastUpdated', value: normaliseDate(mod)! }
  const text = mainText(page.html)
  const lu = /Last (?:updated|modified)(?: on)?:?\s+([A-Z][a-z]+ \d{1,2},? \d{4}|\d{4}-\d{2}-\d{2}|\d{1,2} [A-Z][a-z]+ \d{4})/.exec(text)
  if (lu && normaliseDate(lu[1]!)) return { ...at, kind: 'lastUpdated', value: normaliseDate(lu[1]!)! }
  const etag = page.headers?.etag
  if (etag && !etag.startsWith('W/')) return { ...at, kind: 'etag', value: etag }
  const lm = page.headers?.['last-modified']
  if (lm && normaliseDate(lm)) return { ...at, kind: 'lastModified', value: normaliseDate(lm)! }
  return { ...at, kind: 'hash', value: createHash('sha256').update(text).digest('hex').slice(0, 32) }
}

export type FingerprintResult = { outcome: 'baseline' | 'same' | 'changed'; changedOn?: string; detail?: string }

/**
 * Compare a source's stored fingerprint with today's. A fingerprint recorded before the guide was last
 * reviewed is re-baselined silently ("Mark reviewed" means a human checked against the current page).
 */
export function compareFingerprint(prev: Fingerprint | undefined, next: Fingerprint, lastReviewedAt?: string | null): FingerprintResult {
  if (!prev || prev.kind !== next.kind) return { outcome: 'baseline' }
  if (lastReviewedAt && prev.recordedAt < lastReviewedAt) return { outcome: 'baseline' }
  if (prev.value === next.value) return { outcome: 'same' }
  const dated = next.kind === 'msDate' || next.kind === 'lastUpdated' || next.kind === 'lastModified'
  if (dated && next.value < prev.value) return { outcome: 'same' } // a page reverting its date isn't a change worth a task
  return { outcome: 'changed', changedOn: dated ? next.value : next.recordedAt.slice(0, 10), detail: `${next.kind} ${prev.value.slice(0, 16)} → ${next.value.slice(0, 16)}` }
}

// ---------- Links ----------

export type Hop = { url: string; status: number }
export type LinkResult = { outcome: 'ok' } | { outcome: 'broken'; detail: string } | { outcome: 'autofix'; url: string; detail: string } | { outcome: 'unknown'; detail: string }

const pathOf = (u: string) => { try { const x = new URL(u); return x.pathname.replace(/\/+$/, '').toLowerCase() } catch { return '' } }
const LOCALE = /^\/[a-z]{2}(-[a-z]{2})?(?=\/|$)/
/** A generic landing page: the site root, a locale root, or a bare section like /docs or /documentation. */
export function isLandingPage(u: string): boolean {
  const p = pathOf(u).replace(LOCALE, '')
  return p === '' || /^\/(docs?|documentation|help|support|learn|products?|home|index(\.html?)?)$/.test(p)
}
const lastSegment = (u: string) => pathOf(u).split('/').filter(Boolean).pop()?.replace(/\.(html?|aspx)$/, '') ?? ''

/**
 * What a chain of HTTP hops means for a source link. 404/410 or a redirect to a landing page is broken (High).
 * A chain of only permanent redirects (301/308) to a page that is plainly the same document is the one fix the
 * bot may make itself. Server errors and timeouts are "unknown": try again next week, don't raise a task.
 */
export function classifyLink(hops: Hop[]): LinkResult {
  const final = hops.at(-1)
  if (!final) return { outcome: 'unknown', detail: 'no response' }
  if (final.status === 404 || final.status === 410) return { outcome: 'broken', detail: `HTTP ${final.status}` }
  if (final.status >= 500 || final.status === 429 || final.status === 0) return { outcome: 'unknown', detail: `HTTP ${final.status || 'timeout'}` }
  if (final.status === 401 || final.status === 403) return { outcome: 'unknown', detail: `HTTP ${final.status}: blocked or behind a login` }
  if (hops.length === 1) return final.status < 400 ? { outcome: 'ok' } : { outcome: 'broken', detail: `HTTP ${final.status}` }
  const first = hops[0]!.url
  if (isLandingPage(final.url) && !isLandingPage(first)) return { outcome: 'broken', detail: `redirects to a landing page: ${final.url}` }
  const redirects = hops.slice(0, -1)
  const permanent = redirects.every((h) => h.status === 301 || h.status === 308)
  // Locale or trailing-slash normalisation only: the same URL in all but form.
  const canon = (u: string) => pathOf(u).replace(LOCALE, '')
  if (canon(first) === canon(final.url)) return { outcome: 'ok' }
  if (permanent && lastSegment(first) && lastSegment(first) === lastSegment(final.url)) return { outcome: 'autofix', url: final.url, detail: `moved permanently to ${final.url}` }
  if (permanent) return { outcome: 'broken', detail: `moved permanently to a different page: ${final.url}` }
  return { outcome: 'ok' } // temporary redirects (302/307) are the site's business
}

// ---------- CLI commands ----------

export type CliCall = { tool: 'az' | 'aws' | 'gcloud' | 'oci'; words: string[]; flags: string[]; line: number }

/** Join continuation lines and drop comments, keeping the line number each command started on. */
function logicalLines(snippet: string): { text: string; line: number }[] {
  const out: { text: string; line: number }[] = []
  let buf = '', start = 0
  snippet.split('\n').forEach((raw, i) => {
    const l = raw.replace(/\s+#.*$/, '').replace(/^\s*#.*$/, '')
    if (!buf) start = i + 1
    if (/\\\s*$/.test(l)) { buf += `${l.replace(/\\\s*$/, '')} `; return }
    buf += l
    if (buf.trim()) out.push({ text: buf.trim(), line: start })
    buf = ''
  })
  if (buf.trim()) out.push({ text: buf.trim(), line: start })
  return out
}

/** Every az / aws / gcloud / oci call in a bash snippet: the command words before the first flag, and every --flag. */
export function parseCli(snippet: string): CliCall[] {
  const calls: CliCall[] = []
  for (const { text, line } of logicalLines(snippet)) {
    // Each command in a pipeline, list or $(…) substitution.
    for (const part of text.split(/\|\||&&|\||;|\$\(|`/)) {
      const toks = part.trim().replace(/\)\s*$/, '').match(/"[^"]*"|'[^']*'|\S+/g) ?? []
      let i = 0
      while (toks[i] && (/^[A-Z_][A-Z0-9_]*=/.test(toks[i]!) || toks[i] === 'sudo' || toks[i] === 'time')) i++
      const tool = toks[i]
      if (tool !== 'az' && tool !== 'aws' && tool !== 'gcloud' && tool !== 'oci') continue
      const words: string[] = []
      let j = i + 1
      for (; j < toks.length && /^[a-z][a-z0-9-]*$/.test(toks[j]!); j++) words.push(toks[j]!)
      const flags = [...new Set(toks.slice(j).filter((t) => /^--[a-z][a-z0-9-]*/.test(t)).map((t) => t.replace(/=.*$/, '')))]
      calls.push({ tool, words, flags, line })
    }
  }
  return calls
}

/** Global flags every CLI accepts, which a sub-command's help may not repeat. */
export const GLOBAL_FLAGS: Record<CliCall['tool'], string[]> = {
  az: ['--output', '--query', '--only-show-errors', '--verbose', '--debug', '--help', '--subscription', '--yes', '--no-wait'],
  aws: ['--output', '--query', '--region', '--profile', '--debug', '--no-cli-pager', '--endpoint-url', '--no-paginate', '--cli-input-json', '--generate-cli-skeleton'],
  gcloud: ['--format', '--project', '--quiet', '--verbosity', '--account', '--filter', '--limit', '--sort-by', '--flatten', '--region', '--zone'],
  oci: ['--output', '--query', '--profile', '--region', '--config-file', '--auth', '--debug', '--raw-output', '--force', '--wait-for-state'],
}

export type CliHelp = { ok: boolean; text: string }

/**
 * Check one call against the help output for its longest valid command path. `help(words)` returns the
 * `--help` result for those words. Commands with arguments mixed in (aws s3 cp src dst) resolve to the
 * longest prefix that has help.
 */
export function checkCliCall(call: CliCall, help: (words: string[]) => CliHelp): { severity: Severity; signal: Signal; detail: string } | null {
  let resolved: CliHelp | undefined, depth = call.words.length
  for (; depth > 0; depth--) { const h = help(call.words.slice(0, depth)); if (h.ok) { resolved = h; break } }
  if (!resolved || depth === 0) return { severity: 'high', signal: 'cliMissing', detail: `\`${call.tool} ${call.words.join(' ')}\` not found in the current ${call.tool} CLI` }
  if (depth < Math.min(2, call.words.length)) return { severity: 'high', signal: 'cliMissing', detail: `\`${call.tool} ${call.words.join(' ')}\`: only \`${call.tool} ${call.words.slice(0, depth).join(' ')}\` exists` }
  const known = new Set([...(resolved.text.match(/--[a-z][a-z0-9-]*/g) ?? []), ...GLOBAL_FLAGS[call.tool]])
  const missing = call.flags.filter((f) => !known.has(f))
  if (missing.length) return { severity: 'high', signal: 'cliMissing', detail: `\`${call.tool} ${call.words.slice(0, depth).join(' ')}\`: no longer accepts ${missing.join(', ')}` }
  const dep = /(this command (group )?(has been|is) deprecated|deprecated and will be removed|\[deprecated\])/i.exec(resolved.text)
  if (dep) return { severity: 'medium', signal: 'cliDeprecated', detail: `\`${call.tool} ${call.words.slice(0, depth).join(' ')}\` is marked deprecated` }
  for (const f of call.flags) if (new RegExp(`${f}[^\\n]*\\[?deprecated`, 'i').test(resolved.text)) return { severity: 'medium', signal: 'cliDeprecated', detail: `${f} is marked deprecated` }
  return null
}

// ---------- PowerShell ----------

export type PsCall = { cmdlet: string; params: string[] }

/** Verb-Noun cmdlets (Get-MgUser, New-AzResourceGroup…) and the -Parameters passed to each. */
export function parsePowerShell(snippet: string): PsCall[] {
  const out: PsCall[] = []
  const text = snippet.replace(/<#[\s\S]*?#>/g, ' ').split('\n').map((l) => l.replace(/(^|\s)#.*$/, '')).join('\n').replace(/`\s*\n/g, ' ')
  for (const seg of text.split(/[|;\n]|\(|\{/)) {
    const m = /^\s*(?:\$\w+\s*=\s*)?([A-Z][a-z]+-[A-Za-z0-9]+)\b(.*)$/.exec(seg)
    if (!m) continue
    const params = [...new Set([...m[2]!.matchAll(/(?:^|\s)-([A-Za-z][A-Za-z0-9]*)/g)].map((p) => p[1]!))]
    out.push({ cmdlet: m[1]!, params })
  }
  return out
}

export function checkPsCall(call: PsCall, known: { exists: boolean; params: string[]; deprecated?: boolean } | undefined): { severity: Severity; signal: Signal; detail: string } | null {
  if (!known) return null // module not installed in the runner: can't tell
  if (!known.exists) return { severity: 'high', signal: 'cliMissing', detail: `${call.cmdlet} not found in the current module` }
  const names = new Set(known.params.map((p) => p.toLowerCase()))
  const missing = call.params.filter((p) => !names.has(p.toLowerCase()) && !['Verbose', 'Debug', 'ErrorAction', 'WarningAction', 'Confirm', 'WhatIf', 'OutVariable', 'ErrorVariable'].includes(p))
  if (missing.length) return { severity: 'high', signal: 'cliMissing', detail: `${call.cmdlet}: no parameter ${missing.map((p) => `-${p}`).join(', ')}` }
  if (known.deprecated) return { severity: 'medium', signal: 'cliDeprecated', detail: `${call.cmdlet} is marked deprecated` }
  return null
}

// ---------- New major versions ----------

/** The major version a guide says it works with, e.g. "PAN-OS 11.x" → 11, "OPNsense 25.7" → 25. */
export function worksWithMajor(worksWith: string | null | undefined, product: RegExp): number | undefined {
  if (!worksWith) return undefined
  const m = new RegExp(`${product.source}\\D{0,12}(\\d+)`, 'i').exec(worksWith)
  return m ? Number(m[1]) : undefined
}

export const majorOf = (tag: string) => { const m = /(\d+)/.exec(tag.replace(/^v/i, '')); return m ? Number(m[1]) : undefined }

/** Products with public release feeds (GitHub), matched against a guide's "Works with" line. */
export const RELEASE_WATCH: { product: RegExp; repo: string; label: string }[] = [
  { product: /OPNsense/, repo: 'opnsense/core', label: 'OPNsense' },
  { product: /Caddy/, repo: 'caddyserver/caddy', label: 'Caddy' },
  { product: /Terraform(?! provider)/, repo: 'hashicorp/terraform', label: 'Terraform' },
  { product: /azurerm/, repo: 'hashicorp/terraform-provider-azurerm', label: 'Terraform AzureRM provider' },
  { product: /Terraform AWS provider|hashicorp\/aws/, repo: 'hashicorp/terraform-provider-aws', label: 'Terraform AWS provider' },
  { product: /Azure CLI/, repo: 'Azure/azure-cli', label: 'Azure CLI' },
  { product: /AWS CLI/, repo: 'aws/aws-cli', label: 'AWS CLI' },
  { product: /k3s/, repo: 'k3s-io/k3s', label: 'k3s' },
  { product: /Proxmox/, repo: 'proxmox/pve-manager', label: 'Proxmox VE' },
]

export function newMajor(worksWith: string | null | undefined, latestTags: Record<string, string>): { severity: Severity; signal: Signal; detail: string }[] {
  const out: { severity: Severity; signal: Signal; detail: string }[] = []
  for (const w of RELEASE_WATCH) {
    const have = worksWithMajor(worksWith, w.product)
    const tag = latestTags[w.repo]
    const latest = tag ? majorOf(tag) : undefined
    if (have !== undefined && latest !== undefined && latest > have) out.push({ severity: 'medium', signal: 'newMajorVersion', detail: `${w.label} ${tag} is out; the guide says ${worksWith}` })
  }
  return out
}

// ---------- State and tasks ----------

export function stateOf(signals: Pick<FreshnessSignal, 'severity'>[]): FreshnessState {
  if (signals.some((s) => s.severity === 'high')) return 'broken'
  if (signals.some((s) => s.severity === 'medium')) return 'needsReview'
  if (signals.some((s) => s.severity === 'low')) return 'due'
  return 'fresh'
}

export const taskKey = (guideId: string | number, step: string | null | undefined, signal: string) => `guide:${guideId}:${step ?? '-'}:${signal}`

export type TaskPlan = { create: { dedupeKey: string; signal: FreshnessSignal }[]; update: { id: string | number; dedupeKey: string; signal: FreshnessSignal }[] }

/** One open task per guide + step + signal: re-runs update the evidence instead of adding duplicates. */
export function planTasks(guideId: string | number, signals: FreshnessSignal[], open: { id: string | number; dedupeKey?: string | null }[]): TaskPlan {
  const byKey = new Map(open.filter((t) => t.dedupeKey).map((t) => [t.dedupeKey!, t]))
  const plan: TaskPlan = { create: [], update: [] }
  const seen = new Set<string>()
  for (const s of signals) {
    const key = taskKey(guideId, s.stepKey, s.signal)
    if (seen.has(key)) continue // several sources on one step with the same signal: one task
    seen.add(key)
    const existing = byKey.get(key)
    if (existing) plan.update.push({ id: existing.id, dedupeKey: key, signal: s })
    else plan.create.push({ dedupeKey: key, signal: s })
  }
  return plan
}

// ---------- robots.txt ----------

/** Paths the "*" group disallows (we identify ourselves, but follow the generic rules). */
export function robotsDisallows(robots: string, path: string): boolean {
  let inStar = false
  const rules: string[] = []
  for (const raw of robots.split('\n')) {
    const l = raw.replace(/#.*$/, '').trim()
    const [k, ...rest] = l.split(':')
    const v = rest.join(':').trim()
    if (/^user-agent$/i.test(k ?? '')) inStar = v === '*'
    else if (inStar && /^disallow$/i.test(k ?? '') && v) rules.push(v)
  }
  return rules.some((r) => path.startsWith(r.replace(/\*$/, '')))
}

// ---------- Setup preflight (live runs) ----------

/** What the job summary says when the bot can't run, and how Chalks fixes it. */
export type SetupProblem = { title: string; fix: string }

const BOT_FIX = 'In the admin panel: Users → the freshness-bot user (role “freshness-bot”) → tick Enable API Key → copy the key. In GitHub: Settings → Secrets and variables → Actions → New repository secret PAYLOAD_FRESHNESS_BOT_KEY → paste it.'

/**
 * Decide from the site's answer to GET /api/access (Payload's "what may this caller do", sent with the bot's API key)
 * whether the weekly check can run. The freshness-bot can update guides (only its freshness fields, enforced by the
 * collection) and create improvement tasks, but can't open the admin panel. A key that opens the admin panel belongs
 * to a person (editor or admin) and is refused, so an admin's key can never end up running the bot. A key the site
 * doesn't recognise gets the public answer, which can't update guides.
 */
export function setupProblem(input: { url: string; key: string; status?: number; body?: unknown; error?: string }): SetupProblem | null {
  if (!input.url) return { title: 'PAYLOAD_URL isn’t set', fix: 'Set PAYLOAD_URL in the workflow (it should be https://techieshelp.com).' }
  if (!input.key) return { title: 'The PAYLOAD_FRESHNESS_BOT_KEY secret is missing or empty', fix: BOT_FIX }
  if (input.error) return { title: `Couldn’t reach ${input.url}: ${input.error}`, fix: 'Check the site is up and reachable from GitHub (firewall, Cloudflare or rate limits blocking GitHub’s runners).' }
  if (input.status === 401 || input.status === 403) return { title: `The site refused the bot’s API key (HTTP ${input.status})`, fix: `The key may be old or API keys may be turned off for the user. ${BOT_FIX}` }
  if (!input.status || input.status >= 400) return { title: `The site answered HTTP ${input.status ?? 'nothing'} to /api/access`, fix: 'Check the site and its logs (docker compose logs techieshelp), then run the workflow again.' }
  const a = (input.body ?? {}) as { canAccessAdmin?: boolean; collections?: Record<string, Record<string, unknown>> }
  const can = (c: string, op: string) => { const v = a.collections?.[c]?.[op]; return v === true || (typeof v === 'object' && v !== null && (v as { permission?: boolean }).permission === true) }
  if (a.canAccessAdmin) return { title: 'The key belongs to an admin-panel user, not the freshness-bot', fix: `Only the least-privilege freshness-bot user may run this check: replace the secret with that user’s key, and rotate the key you used. ${BOT_FIX}` }
  if (!can('guides', 'update') || !can('improvement-tasks', 'create')) return { title: 'The site didn’t accept the key as the freshness-bot', fix: `The key doesn’t match the freshness-bot user, or that user’s role isn’t “freshness-bot”. ${BOT_FIX}` }
  return null
}
