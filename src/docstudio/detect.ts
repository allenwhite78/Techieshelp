/**
 * Detection for Redact (handoff §2.2 B–C): the reader's "always redact" and "never redact" lists, find, and the step
 * that runs the chosen rules, lists and searches over a file's text units and settles overlaps. Pure functions.
 */
import { CATEGORIES, RULE_BY_ID, customRule, type Category, type CustomPattern, type Rule, type RuleMatch } from './rules'
import type { TextUnit } from './units'

export const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/* ---------- the reader's lists ---------- */

export type ListTerm = { text: string; matchCase?: boolean; wholeWord?: boolean }

/**
 * The forms of a list term to look for: the term, its possessive and plural, and for a two-word name the usual
 * other orders ("Jo Smith" → "Smith, Jo", "J. Smith", "J Smith").
 */
export function termVariants(term: string): string[] {
  const t = term.trim().replace(/\s+/g, ' ')
  if (!t) return []
  const out = new Set([t])
  const words = t.split(' ')
  if (words.length === 2 && /^\p{Lu}/u.test(words[0]) && /^\p{Lu}/u.test(words[1])) {
    const [first, last] = words
    out.add(`${last}, ${first}`)
    out.add(`${first[0]}. ${last}`)
    out.add(`${first[0]} ${last}`)
  }
  return [...out]
}

/** One regular expression for a list term, with every variant, possessives ('s, ’s, s') and plurals (s, es). */
export function termPattern(term: ListTerm): RegExp | null {
  const variants = termVariants(term.text)
  if (!variants.length) return null
  const body = variants.sort((a, b) => b.length - a.length).map((v) => escapeRe(v).replace(/ /g, '\\s+')).join('|')
  const suffix = String.raw`(?:['’]s|s['’]|es|s)?`
  const whole = term.wholeWord !== false
  const src = whole ? String.raw`(?<![\p{L}\p{N}_])(?:${body})${suffix}(?![\p{L}\p{N}_])` : `(?:${body})${suffix}`
  return new RegExp(src, `gu${term.matchCase ? '' : 'i'}`)
}

function listRule(terms: ListTerm[]): Rule | null {
  const patterns = terms.map(termPattern).filter((r): r is RegExp => !!r)
  if (!patterns.length) return null
  const reason = 'On your “Always redact” list'
  return {
    id: 'list', name: 'Always redact list', category: 'other', defaultOn: true, reason,
    find: (text) => patterns.flatMap((re) => [...text.matchAll(re)].map((m): RuleMatch => ({ ruleId: 'list', start: m.index!, end: m.index! + m[0].length, value: m[0], reason }))),
  }
}

/** Whether a match is on the "never redact" list (exact value, case and spacing ignored). */
export function isAllowed(value: string, never: string[]): boolean {
  const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()
  const v = norm(value)
  return never.some((n) => norm(n) === v)
}

/* ---------- find ---------- */

export type FindQuery = { text: string; regex?: boolean; matchCase?: boolean; wholeWord?: boolean }

export function findRe(q: FindQuery): RegExp | null {
  if (!q.text) return null
  let src = q.regex ? q.text : escapeRe(q.text)
  if (q.wholeWord) src = String.raw`(?<![\p{L}\p{N}_])(?:${src})(?![\p{L}\p{N}_])`
  try {
    const re = new RegExp(src, `gu${q.matchCase ? '' : 'i'}`)
    return re.test('') ? null : (re.lastIndex = 0, re)
  } catch { return null }
}

export function findMatches(text: string, q: FindQuery): RuleMatch[] {
  const re = findRe(q)
  if (!re) return []
  const reason = q.regex ? `Matches your search /${q.text}/` : `Matches your search “${q.text}”`
  return [...text.matchAll(re)].filter((m) => m[0]).map((m) => ({ ruleId: 'find', start: m.index!, end: m.index! + m[0].length, value: m[0], reason }))
}

/* ---------- detection ---------- */

/** Where a candidate came from: a rule, the reader's list, a search, or a box drawn by hand. */
export type Source = 'rule' | 'list' | 'find' | 'manual'

export type Candidate = {
  id: string
  unitId: string
  start: number
  end: number
  value: string
  ruleId: string
  /** The group shown in review: a rule's name, "Always redact list", "Your searches". */
  type: string
  category: Category | 'list' | 'find'
  reason: string
  source: Source
  accepted: boolean
}

export type DetectOptions = {
  rules: string[]
  custom?: CustomPattern[]
  always?: ListTerm[]
  never?: string[]
  searches?: FindQuery[]
}

/** Earlier in the list wins an overlap: the reader's own list and searches first, then secrets, then the rest. */
const PRIORITY: Record<string, number> = { list: 0, find: 1 }
const priority = (ruleId: string) => PRIORITY[ruleId] ?? (ruleId.startsWith('secret-') ? 2 : ruleId.startsWith('custom-') ? 3 : 4)

/**
 * Keep one candidate per stretch of text: where two overlap, the higher-priority one wins, then the longer. A rule
 * that matches a longer span (a credentialed URL around a hostname) swallows the shorter.
 */
export function resolveOverlaps<T extends { start: number; end: number; ruleId: string }>(ms: T[]): T[] {
  const sorted = [...ms].sort((a, b) => priority(a.ruleId) - priority(b.ruleId) || (b.end - b.start) - (a.end - a.start) || a.start - b.start)
  const kept: T[] = []
  for (const m of sorted) if (!kept.some((k) => m.start < k.end && k.start < m.end)) kept.push(m)
  return kept.sort((a, b) => a.start - b.start)
}

/** Run the chosen rules, the reader's lists and searches over every text unit. Everything starts accepted. */
export function detect(units: TextUnit[], o: DetectOptions): Candidate[] {
  const rules: Rule[] = o.rules.map((id) => RULE_BY_ID.get(id)).filter((r): r is Rule => !!r)
  for (const c of o.custom ?? []) { const r = customRule(c); if (r) rules.push(r) }
  const list = listRule(o.always ?? [])
  if (list) rules.unshift(list)
  const out: Candidate[] = []
  for (const u of units) {
    if (!u.text) continue
    const found: RuleMatch[] = []
    for (const r of rules) found.push(...r.find(u.text))
    for (const q of o.searches ?? []) found.push(...findMatches(u.text, q))
    for (const m of resolveOverlaps(found)) {
      if (m.ruleId !== 'list' && m.ruleId !== 'find' && isAllowed(m.value, o.never ?? [])) continue
      const rule = m.ruleId === 'list' || m.ruleId === 'find' ? undefined : rules.find((r) => r.id === m.ruleId)
      out.push({
        id: `${u.id}:${m.start}-${m.end}`, unitId: u.id, start: m.start, end: m.end, value: m.value, ruleId: m.ruleId,
        type: m.ruleId === 'list' ? 'Always redact list' : m.ruleId === 'find' ? 'Your searches' : rule?.name ?? m.ruleId,
        category: m.ruleId === 'list' ? 'list' : m.ruleId === 'find' ? 'find' : rule?.category ?? 'other',
        reason: m.reason, source: m.ruleId === 'list' ? 'list' : m.ruleId === 'find' ? 'find' : 'rule', accepted: true,
      })
    }
  }
  return out
}

/* ---------- review decisions ---------- */

export const setOne = (cs: Candidate[], id: string, accepted: boolean) => cs.map((c) => (c.id === id ? { ...c, accepted } : c))
/** Every match of the same value, wherever it is (case and spacing ignored). */
export const setSameValue = (cs: Candidate[], value: string, accepted: boolean) => {
  const v = value.trim().toLowerCase().replace(/\s+/g, ' ')
  return cs.map((c) => (c.value.trim().toLowerCase().replace(/\s+/g, ' ') === v ? { ...c, accepted } : c))
}
export const setType = (cs: Candidate[], type: string, accepted: boolean) => cs.map((c) => (c.type === type ? { ...c, accepted } : c))

/** Candidates grouped by type, in category order, for the side list. */
export function groupByType(cs: Candidate[]): { type: string; category: Candidate['category']; items: Candidate[] }[] {
  const order = ['list', 'find', ...CATEGORIES.map((c) => c.id)]
  const groups = new Map<string, { type: string; category: Candidate['category']; items: Candidate[] }>()
  for (const c of cs) {
    const g = groups.get(c.type) ?? { type: c.type, category: c.category, items: [] }
    g.items.push(c)
    groups.set(c.type, g)
  }
  return [...groups.values()].sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category) || a.type.localeCompare(b.type))
}

/* ---------- output styles for text-type files (handoff §2.3) ---------- */

export type TextStyle = 'bar' | 'tag' | 'placeholder'

/** Placeholder prefixes by category (`[PERSON-1]`, `[EMAIL-2]`). The same value always gets the same number. */
const PREFIX: Record<string, string> = { email: 'EMAIL', 'uk-phone': 'PHONE', 'intl-phone': 'PHONE', 'uk-postcode': 'POSTCODE', ipv4: 'IP', ipv6: 'IP', mac: 'MAC', 'card-number': 'CARD', iban: 'IBAN', 'ni-number': 'NI', 'nhs-number': 'NHS', 'date-of-birth': 'DOB', hostname: 'HOST', url: 'URL', 'credential-url': 'URL', list: 'PERSON', guid: 'ID', 'windows-sid': 'SID', 'windows-account': 'ACCOUNT' }
export const placeholderPrefix = (ruleId: string) => PREFIX[ruleId] ?? (ruleId.startsWith('secret-') ? 'SECRET' : 'REDACTED')

export type Span = { start: number; end: number; value: string; ruleId: string; label?: string }

/** The text that replaces one span in the chosen style; placeholders are numbered through `numbering`. */
export function spanReplacement(s: Span, style: TextStyle, numbering = new Map<string, string>()): string {
  if (style === 'bar') return '█'.repeat(Math.max(3, Math.min(s.end - s.start, 12)))
  if (style === 'tag') return s.label ? `[${s.label}]` : '[REDACTED]'
  const prefix = placeholderPrefix(s.ruleId)
  const key = `${prefix}|${s.value.trim().toLowerCase()}`
  let ph = numbering.get(key)
  if (!ph) {
    const n = [...numbering.values()].filter((v) => v.startsWith(`[${prefix}-`)).length + 1
    ph = `[${prefix}-${n}]`
    numbering.set(key, ph)
  }
  return ph
}

/**
 * Replace accepted spans in one unit's text. `numbering` is shared across units so a value keeps its placeholder
 * everywhere in a file (and across a batch, if the caller shares it).
 */
export function replaceSpans(text: string, spans: Span[], style: TextStyle, numbering = new Map<string, string>()): string {
  let out = ''
  let at = 0
  for (const s of [...spans].sort((a, b) => a.start - b.start)) {
    if (s.start < at) continue
    out += text.slice(at, s.start) + spanReplacement(s, style, numbering)
    at = s.end
  }
  return out + text.slice(at)
}
