/**
 * Pure helpers for the site-wide freshness check (roadmap C2 item 2, Chalks 12 Dec 2026): which links to check,
 * when content is due a review, and how this week's findings map onto improvement tasks. No network here.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export const REVIEW_DAYS = 90
export type ItemType = 'article' | 'cheat-sheet' | 'walkthrough' | 'app'
export type Finding = { itemType: ItemType; itemId: string; title: string; signal: 'brokenLink' | 'reviewDue'; severity: 'high' | 'low'; url?: string; detail: string }
export type OpenTask = { id: number | string; itemType: string; itemId: string; signal?: string | null; dedupeKey?: string | null; source?: string | null }

/** Hosts that only ever appear as examples (RFC 2606/5737 ranges, Microsoft's sample companies) or are local. */
const EXAMPLE_HOST = /(^|\.)(example(\.com|\.org|\.net)?|contoso\.[a-z]+|fabrikam\.[a-z]+|localhost|invalid|test)$/i
const PRIVATE_IP = /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.)/

/**
 * External links worth checking in a piece of content: every string value that is a whole URL (link fields,
 * sources, rich-text link nodes). URLs inside prose or code examples aren't whole values, so they're never
 * picked up, which keeps commands and sample configs out of the check.
 */
export function extractUrls(value: unknown, ownHost = 'techieshelp.com'): string[] {
  const out = new Set<string>()
  const walk = (v: unknown) => {
    if (typeof v === 'string') {
      const s = v.trim()
      if (!/^https?:\/\/[^\s<>"'{}$]+$/.test(s)) return
      let u: URL
      try { u = new URL(s) } catch { return }
      const h = u.hostname.toLowerCase()
      if (h === ownHost || h.endsWith(`.${ownHost}`) || EXAMPLE_HOST.test(h) || PRIVATE_IP.test(h) || !h.includes('.')) return
      out.add(u.toString())
    } else if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') Object.values(v).forEach(walk)
  }
  walk(value)
  return [...out].sort()
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

/** A "last checked" value: an ISO date, or "December 2026" (read as the end of that month). */
export function parseChecked(v: string | null | undefined): Date | null {
  if (!v) return null
  const m = /^\s*([a-z]+)\s+(\d{4})\s*$/i.exec(v)
  if (m) {
    const i = MONTHS.indexOf(m[1]!.toLowerCase())
    return i < 0 ? null : new Date(Date.UTC(+m[2]!, i + 1, 0, 23, 59, 59))
  }
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}

export const ageDays = (d: Date, now: Date) => Math.floor((now.getTime() - d.getTime()) / 86400000)

export function reviewFinding(itemType: ItemType, itemId: string, title: string, checked: Date | null, now: Date, what: string): Finding | null {
  if (!checked) return null
  const age = ageDays(checked, now)
  if (age <= REVIEW_DAYS) return null
  return { itemType, itemId, title, signal: 'reviewDue', severity: 'low', detail: `${what} ${age} days ago (${checked.toISOString().slice(0, 10)}): due a ${REVIEW_DAYS}-day review` }
}

export const dedupeKey = (f: Pick<Finding, 'itemType' | 'itemId' | 'signal' | 'url'>) => `site:${f.itemType}:${f.itemId}:${f.signal}${f.url ? `:${f.url}` : ''}`

/**
 * This week's findings against the bot's open tasks for these item types: create new ones, refresh the evidence on
 * ones still found, and close (status "done") the ones no longer found, because the link was fixed or removed or
 * the content was reviewed. Tasks raised by readers or editors are never touched.
 */
export function planSiteTasks(findings: Finding[], open: OpenTask[]) {
  const mine = open.filter((t) => t.source === 'freshnessBot' && t.dedupeKey?.startsWith('site:'))
  const byKey = new Map(mine.map((t) => [t.dedupeKey!, t]))
  const seen = new Set<string>()
  const create: (Finding & { dedupeKey: string })[] = []
  const update: { id: OpenTask['id']; finding: Finding }[] = []
  for (const f of findings) {
    const k = dedupeKey(f)
    if (seen.has(k)) continue
    seen.add(k)
    const t = byKey.get(k)
    if (t) update.push({ id: t.id, finding: f })
    else create.push({ ...f, dedupeKey: k })
  }
  const close = mine.filter((t) => !seen.has(t.dedupeKey!)).map((t) => t.id)
  return { create, update, close }
}

/**
 * Each coded tool's "last checked" date and its official sources, read from its source files
 * (LAST_CHECKED = 'December 2026'; SOURCES = [{ label, url }], the machine-readable list from C1's #194).
 */
export function toolFacts(root = process.cwd()): Map<string, { checked?: string; sources: string[] }> {
  const dir = join(root, 'src/apps')
  const registry = readFileSync(join(dir, 'registry.tsx'), 'utf8')
  const files = readdirSync(dir).filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('.test.ts'))
  const out = new Map<string, { checked?: string; sources: string[] }>()
  for (const m of registry.matchAll(/'([a-z0-9-]+)':\s*dynamic\(\(\)\s*=>\s*import\('\.\/([A-Za-z0-9]+)'\)\)/g)) {
    const [, key, base] = m
    const facts: { checked?: string; sources: string[] } = { sources: [] }
    for (const f of files.filter((f) => f === `${base}.tsx` || f.startsWith(`${base}.`))) {
      const text = readFileSync(join(dir, f), 'utf8')
      facts.checked ??= /LAST_CHECKED\s*=\s*'([^']+)'/.exec(text)?.[1]
      const block = /export const SOURCES[^=]*=\s*\[([\s\S]*?)\n\]/.exec(text)?.[1]
      if (block) facts.sources.push(...[...block.matchAll(/url:\s*'(https?:\/\/[^']+)'/g)].map((x) => x[1]!))
    }
    if (facts.checked || facts.sources.length) out.set(key!, facts)
  }
  return out
}
