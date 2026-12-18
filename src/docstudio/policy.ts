/**
 * Redact policies (handoff §2.7): a named set of rules, lists, label codes and output style, such as "DSAR
 * standard" or "Logs for a vendor". Exported and imported as `.json`, so a team can share one without a server.
 * Imports are checked: unknown rules are dropped, patterns are tested, and sizes are capped.
 */
import { checkPattern, RULES, type CustomPattern } from './rules'
import { DEFAULT_REDACT, EMPTY_LISTS, type LabelMode, type RedactLists, type RedactSettings } from './redact'
import type { FindQuery, TextStyle } from './detect'

export const POLICY_FORMAT = 'techieshelp-redact-policy'

export type Policy = { format: typeof POLICY_FORMAT; version: 1; name: string; settings: RedactSettings; lists: RedactLists }

const ids = (cats: string[], extra: string[] = [], without: string[] = []) => [...RULES.filter((r) => cats.includes(r.category) && !without.includes(r.id)).map((r) => r.id), ...extra]

/** Ready-made starting points. The reader adds their own lists before using them. */
export const BUILT_IN: Policy[] = [
  {
    format: POLICY_FORMAT, version: 1, name: 'DSAR standard',
    settings: { rules: ids(['contact', 'uk-ids', 'finance', 'dob']), textStyle: 'tag', labelMode: 'redacted', codes: ['s.40'] },
    lists: { ...EMPTY_LISTS },
  },
  {
    format: POLICY_FORMAT, version: 1, name: 'FOI response (exemption codes)',
    settings: { rules: ids(['contact', 'uk-ids', 'finance', 'dob']), textStyle: 'tag', labelMode: 'codes', codes: ['s.40', 's.41', 's.43'] },
    lists: { ...EMPTY_LISTS },
  },
  {
    format: POLICY_FORMAT, version: 1, name: 'Logs or screenshots for a vendor',
    settings: { rules: ids(['it', 'secrets'], ['email'], ['url']), textStyle: 'placeholder', labelMode: 'none', codes: [] },
    lists: { ...EMPTY_LISTS },
  },
]

export const toPolicy = (name: string, settings: RedactSettings, lists: RedactLists): Policy => ({ format: POLICY_FORMAT, version: 1, name: name.trim().slice(0, 80) || 'My policy', settings, lists })

export const policyJson = (p: Policy) => JSON.stringify(p, null, 2) + '\n'

/** "DSAR standard" → "dsar-standard-policy.json" */
export const policyFileName = (p: Policy) => `${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'redact'}-policy.json`

const STYLES: TextStyle[] = ['bar', 'tag', 'placeholder']
const LABELS: LabelMode[] = ['none', 'redacted', 'codes']
const strs = (v: unknown, max: number, len = 200) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map((x) => x.slice(0, len)).filter((x) => x.trim()).slice(0, max) : [])

/** Read a policy file. Anything not understood is left out, and the warnings say what. */
export function readPolicy(text: string): { ok: true; policy: Policy; warnings: string[] } | { ok: false; reason: string } {
  let raw: Record<string, unknown>
  try { raw = JSON.parse(text) } catch { return { ok: false, reason: 'That isn’t a JSON file.' } }
  if (!raw || typeof raw !== 'object' || raw.format !== POLICY_FORMAT) return { ok: false, reason: 'That isn’t a Document Studio redaction policy.' }
  if (raw.version !== 1) return { ok: false, reason: 'That policy was made by a newer version of Document Studio.' }
  const warnings: string[] = []
  const s = (raw.settings ?? {}) as Record<string, unknown>
  const l = (raw.lists ?? {}) as Record<string, unknown>
  const known = new Set(RULES.map((r) => r.id))
  const asked = strs(s.rules, 500)
  const rules = asked.filter((id) => known.has(id))
  if (rules.length < asked.length) warnings.push(`${asked.length - rules.length} rule${asked.length - rules.length === 1 ? '' : 's'} this version doesn’t have ${asked.length - rules.length === 1 ? 'was' : 'were'} left out.`)
  const custom: CustomPattern[] = []
  for (const c of Array.isArray(l.custom) ? l.custom.slice(0, 50) : []) {
    const pat = c as Record<string, unknown>
    if (typeof pat?.pattern !== 'string') continue
    const flags: '' | 'i' = pat.flags === 'i' ? 'i' : ''
    if (!checkPattern(pat.pattern, flags).ok) { warnings.push(`The pattern “${String(pat.name ?? pat.pattern).slice(0, 40)}” isn’t valid and was left out.`); continue }
    custom.push({ id: String(pat.id ?? custom.length).slice(0, 20), name: String(pat.name ?? pat.pattern).slice(0, 80), pattern: pat.pattern.slice(0, 500), flags })
  }
  const searches: FindQuery[] = []
  for (const q of Array.isArray(l.searches) ? l.searches.slice(0, 100) : []) {
    const x = q as Record<string, unknown>
    if (typeof x?.text === 'string' && x.text.trim()) searches.push({ text: x.text.slice(0, 200), regex: !!x.regex, matchCase: !!x.matchCase, wholeWord: !!x.wholeWord })
  }
  const policy: Policy = {
    format: POLICY_FORMAT, version: 1, name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 80) : 'Imported policy',
    settings: {
      rules,
      textStyle: STYLES.includes(s.textStyle as TextStyle) ? (s.textStyle as TextStyle) : DEFAULT_REDACT.textStyle,
      labelMode: LABELS.includes(s.labelMode as LabelMode) ? (s.labelMode as LabelMode) : DEFAULT_REDACT.labelMode,
      codes: strs(s.codes, 20, 20),
    },
    lists: {
      always: strs((Array.isArray(l.always) ? l.always : []).map((t: unknown) => (typeof t === 'string' ? t : (t as { text?: unknown })?.text)), 2000).map((text) => ({ text })),
      alwaysMatchCase: !!l.alwaysMatchCase,
      alwaysWholeWord: l.alwaysWholeWord !== false,
      never: strs(l.never, 2000),
      searches,
      custom,
    },
  }
  return { ok: true, policy, warnings }
}
