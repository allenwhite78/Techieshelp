/**
 * Setup guides freshness signals (setup guides handoff §3.2). Pure functions only, tested with fixtures in
 * checks.test.ts; run.ts does the fetching, CLI calls and writes. The bot never edits instructions: these
 * functions only decide what to flag.
 */
import { createHash } from 'node:crypto'
import type { Fingerprint, FreshnessSignal, FreshnessState, GuideStep, Severity, Signal } from '../../src/guides/types'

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

/** A page with less text than this is a shell filled in by scripts, or an error page: we can't judge it. */
const MIN_TEXT = 200
const DATE = String.raw`(?:\d{4}-\d{2}-\d{2}|\d{1,2}(?:st|nd|rd|th)? [a-z]{3,9},? \d{4}|[a-z]{3,9} \d{1,2}(?:st|nd|rd|th)?,? \d{4}|\d{1,2}/\d{1,2}/\d{4})`
const COSMETIC: RegExp[] = [
  // "Last updated 21 Dec 2026", "Published on 2026-12-21 10:04 UTC". Other dates stay: a support date that moves matters.
  new RegExp(String.raw`\b(?:last )?(?:updated|modified|published|reviewed|edited|revised|generated|built|created)(?: on| at| by [a-z .]{1,40} on)?:? ${DATE}(?:[ ,t]+\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?)?(?: ?(?:utc|gmt|z|am|pm)\b)?`, 'g'),
  // "Updated on Wed Dec 16 19:48:42 PST 2026" (Palo Alto Networks)
  /\bupdated on [a-z]{3} [a-z]{3} \d{1,2} \d{1,2}:\d{2}:\d{2} [a-z]{2,5} \d{4}\b/g,
  /\b(?:about |over )?(?:an?|\d+) (?:second|minute|hour|day|week|month|year)s? ago\b/g,
  /\b(?:yesterday|last (?:week|month|year))\b/g,
  // Repository counters. Not "release 1.31", "3 tags" or "100 pulls per 6 hours": those can be the content.
  /\b\d[\d,.]*[km]? (?:stars?|forks?|watching|watchers?|likes?|contributors?|commits?)\b/g,
  /\b(?:stars?|forks?|issues|pull requests|contributors|watching) \d[\d,.]*[km]?\b/g,
  /\b\d+ min(?:ute)?s? read\b/g,
  /\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}\b/g, // commit and build ids
  /\baws[- ]cli[ /]v?\d+\.\d+\.\d+\b/g, // the AWS CLI reference prints its own version on every page
]

/** Page text with what vendors change without changing the words taken out: their dates, counters and build ids. */
export function stableText(html: string): string {
  let t = mainText(html).toLowerCase()
  for (const re of COSMETIC) t = t.replace(re, ' ')
  return t.replace(/\s+/g, ' ').trim()
}

const sha = (s: string, n = 16) => createHash('sha256').update(s).digest('hex').slice(0, n)

/** The labels and command names a guide's steps take from a source: a change near one of these matters more. */
export function citedTerms(steps: Pick<GuideStep, 'portal' | 'cli' | 'powershell'>[]): string[] {
  const out = new Set<string>()
  const add = (t: string | null | undefined) => {
    const v = (t ?? '').replace(/\{\{[^}]*\}\}/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()
    if (v.length >= 4) out.add(v)
  }
  for (const s of steps) {
    for (const b of s.portal?.breadcrumb ?? []) add(b.item)
    for (const x of s.portal?.settings ?? []) add(x.setting)
    const code = s.cli?.code ?? ''
    for (const m of code.matchAll(/(?:^|\s)(--[a-z][a-z0-9-]+)/g)) add(m[1])
    for (const call of parseCli(code)) add(call.words.at(-1))
    for (const call of parsePowerShell(s.powershell ?? '')) add(call.cmdlet)
  }
  return [...out].sort()
}

/** Hash of the text around each cited term (150 characters each side), wherever on the page it now sits. "" if none appear. */
function nearHash(text: string, terms: string[]): string {
  const around: string[] = []
  for (const t of terms) for (let i = text.indexOf(t), n = 0; i >= 0 && n < 5; i = text.indexOf(t, i + t.length), n++) around.push(text.slice(Math.max(0, i - 150), i + t.length + 150))
  return around.length ? sha(around.join('\n')) : ''
}

/**
 * What a cited page looks like this week. Only its words decide whether it has changed: vendors republish whole doc
 * sites every few days, so ETag, Last-Modified and even ms.date move when nothing else does (21 Dec 2026: about 150
 * of 161 tasks). An unchanged ETag or Last-Modified still proves nothing changed. Everything is packed into `value`,
 * so the stored shape, and the database, stay as they were. Returns undefined if the page has no readable text, or came
 * back in another language (every source is cited in English).
 */
export function fingerprint(page: { url: string; html: string; headers?: Record<string, string | undefined> }, terms: string[] = [], now = new Date().toISOString()): Fingerprint | undefined {
  const lang = /<html\b[^>]*\slang=["']?([a-z]{2,3})/i.exec(page.html)?.[1]?.toLowerCase()
  if (lang && lang !== 'en') return undefined
  const text = stableText(page.html)
  if (text.length < MIN_TEXT) return undefined
  const etag = page.headers?.etag
  const mark = etag && !etag.startsWith('W/') ? etag : page.headers?.['last-modified'] ?? ''
  const stated = meta(page.html, 'ms.date') ?? meta(page.html, 'article:modified_time') ?? meta(page.html, 'dcterms.modified') ?? meta(page.html, 'last-modified')
    ?? /last (?:updated|modified)(?: on)?:?\s+([a-z]+ \d{1,2},? \d{4}|\d{4}-\d{2}-\d{2}|\d{1,2} [a-z]+ \d{4})/i.exec(mainText(page.html))?.[1]
  const value = [sha(text, 32), nearHash(text, terms), sha(terms.join('\n'), 8), mark ? sha(mark, 8) : '', (stated && normaliseDate(stated)) || ''].join('|')
  return { url: page.url, kind: 'text', value, recordedAt: now }
}

const unpack = (v: string) => { const [text, near, terms, mark, date] = v.split('|'); return { text, near, terms, mark, date } }

export type FingerprintResult = { outcome: 'baseline' | 'same' } | { outcome: 'changed'; severity: Severity; changedOn: string; detail: string }

/**
 * Compare a source's stored fingerprint with today's. A changed page is Low, or Medium when the change is next to a
 * label or command the guide uses. A fingerprint recorded before the guide was last reviewed is re-baselined silently
 * ("Mark reviewed" means a human checked against the current page), and so is one from the older header-based check.
 */
export function compareFingerprint(prev: Fingerprint | undefined, next: Fingerprint, lastReviewedAt?: string | null): FingerprintResult {
  if (!prev || prev.kind !== next.kind) return { outcome: 'baseline' }
  if (lastReviewedAt && prev.recordedAt < lastReviewedAt) return { outcome: 'baseline' }
  const a = unpack(prev.value), b = unpack(next.value)
  if (a.text === b.text || (a.mark && a.mark === b.mark)) return { outcome: 'same' }
  // If the guide's own steps changed since, the two "near" hashes looked for different terms and can't be compared.
  const near = a.terms === b.terms && a.near !== b.near
  const changedOn = b.date && b.date !== a.date ? b.date : next.recordedAt.slice(0, 10)
  return { outcome: 'changed', severity: near ? 'medium' : 'low', changedOn, detail: near ? 'the text next to a label or command this guide uses has changed' : 'the page’s text has changed, away from the labels and commands this guide uses' }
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
  if (final.status === 401 || final.status === 403 || final.status === 406) return { outcome: 'unknown', detail: `HTTP ${final.status}: blocked, behind a login or refusing the request type` }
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

/** The part of `--help` output before the options list (az "Arguments", gcloud "FLAGS", aws and oci "OPTIONS"/"Options"). */
export function commandSection(help: string): string {
  const m = /^[ \t]*(Arguments|Global Arguments|OPTIONS|Options|FLAGS|REQUIRED FLAGS|OPTIONAL FLAGS|POSITIONAL ARGUMENTS)[ \t]*:?[ \t]*$/m.exec(help)
  return m ? help.slice(0, m.index) : help
}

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
  // Only the command's own description counts: help text also tags individual options "[Deprecated]", and an
  // option the guide doesn't use mustn't flag the whole command (az aks create, 14 Dec 2026).
  const dep = /(this command (group )?(has been|is) deprecated|deprecated and will be removed|\[deprecated\])/i.exec(commandSection(resolved.text))
  if (dep) return { severity: 'medium', signal: 'cliDeprecated', detail: `\`${call.tool} ${call.words.slice(0, depth).join(' ')}\` is marked deprecated` }
  // The words must say the option is deprecated. "--stage [CURRENT|DEPRECATED|LATEST]" only lists a value it accepts (oci secrets, 21 Dec 2026).
  for (const f of call.flags) if (new RegExp(`${f}(?![a-z0-9-])[^\\n]*(?:\\[[Dd]eprecated|\\(([Dd]eprecated|DEPRECATED)\\)|\\b(?:is|are|been|now) deprecated|\\bDeprecated[.:]|\\bDEPRECATED:)`).test(resolved.text)) return { severity: 'medium', signal: 'cliDeprecated', detail: `${f} is marked deprecated` }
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

/** A source page is one job however many steps cite it, so its tasks are per guide + page; the rest are per step. */
const PER_PAGE: Signal[] = ['sourceChanged', 'brokenLink']
export const taskKey = (guideId: string | number, s: Pick<FreshnessSignal, 'stepKey' | 'signal' | 'pageUrl'>) =>
  PER_PAGE.includes(s.signal) && s.pageUrl ? `guide:${guideId}:${s.signal}:${s.pageUrl}` : `guide:${guideId}:${s.stepKey ?? '-'}:${s.signal}`

type OpenTask = { id: string | number; dedupeKey?: string | null; signal?: string | null }
type Planned = { dedupeKey: string; signal: FreshnessSignal; steps: string[] }
export type TaskPlan = { create: Planned[]; update: (Planned & { id: string | number })[]; close: { id: string | number; why: string }[] }

/**
 * One open task per guide + page (or guide + step + signal): re-runs update the evidence instead of adding duplicates.
 * Open tasks this run no longer finds are closed, but only if it really looked: `unchecked` holds the pages it couldn't
 * read, and `ran` says which kinds of check happened at all. Review-due tasks stay for "Mark reviewed".
 */
export function planTasks(guideId: string | number, signals: FreshnessSignal[], open: OpenTask[], seen: { unchecked?: string[]; ran?: Signal[] } = {}): TaskPlan {
  const byKey = new Map(open.filter((t) => t.dedupeKey).map((t) => [t.dedupeKey!, t]))
  const found = new Map<string, Planned>()
  const rank = { low: 0, medium: 1, high: 2 }
  for (const s of signals) {
    const key = taskKey(guideId, s)
    const had = found.get(key)
    if (!had) { found.set(key, { dedupeKey: key, signal: s, steps: s.stepKey ? [s.stepKey] : [] }); continue }
    if (s.stepKey && !had.steps.includes(s.stepKey)) had.steps.push(s.stepKey)
    if (rank[s.severity] > rank[had.signal.severity]) had.signal = s
  }
  const plan: TaskPlan = { create: [], update: [], close: [] }
  for (const p of found.values()) {
    const t = byKey.get(p.dedupeKey)
    if (t) plan.update.push({ ...p, id: t.id })
    else plan.create.push(p)
  }
  for (const t of open) {
    if (!t.dedupeKey || found.has(t.dedupeKey) || !seen.ran?.includes(t.signal as Signal)) continue
    const perPage = PER_PAGE.includes(t.signal as Signal)
    const url = perPage ? new RegExp(`:${t.signal}:(https?://.*)$`).exec(t.dedupeKey)?.[1] : undefined
    if (url && seen.unchecked?.includes(url)) continue
    if (perPage && !url) plan.close.push({ id: t.id, why: 'Opened by the older check, which raised one task per step and trusted page headers. This run checked the page again and tracks it under one task if anything is wrong.' })
    else plan.close.push({ id: t.id, why: t.signal === 'sourceChanged' ? 'The page reads the same as when the guide was last checked, or the guide no longer cites it.' : 'No longer found: fixed or removed.' })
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

// ---------- Weekly report issue ----------

/** This week's report issue title (the week starts on Monday, UTC). */
export function weekTitle(now: Date): string {
  const monday = new Date(now); monday.setUTCDate(now.getUTCDate() - ((now.getUTCDay() + 6) % 7))
  return `Site freshness: week of ${monday.toISOString().slice(0, 10)}`
}

// ---------- Setup preflight (live runs) ----------

/** The setup check is shared by every job the site bot runs: see scripts/site-bot/bot.ts. */
export { siteBotProblem as setupProblem, type SetupProblem } from '../site-bot/bot'
