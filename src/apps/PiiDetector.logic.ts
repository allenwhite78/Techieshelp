import { DEFAULT_OPTS, find, type Cat } from './Redactor.logic'

/** What Transformers.js returns for each word piece (no character offsets). */
export type NerToken = { entity: string; score: number; index: number; word: string }
export type NerType = 'PER' | 'ORG' | 'LOC' | 'MISC'
export type Kind = NerType | 'EMAIL' | 'PHONE' | 'IP' | 'ID' | 'SECRET' | 'HOST' | 'POSTCODE'
export type Finding = { start: number; end: number; text: string; kind: Kind; score: number; source: 'model' | 'pattern' }

export const KINDS: { key: Kind; label: string; tag: string; model: boolean; on: boolean; hue: string }[] = [
  { key: 'PER', label: 'People', tag: 'PERSON', model: true, on: true, hue: 'var(--lime)' },
  { key: 'ORG', label: 'Organisations', tag: 'ORG', model: true, on: true, hue: 'var(--violet)' },
  { key: 'LOC', label: 'Locations', tag: 'PLACE', model: true, on: true, hue: 'var(--amber)' },
  { key: 'MISC', label: 'Other names (products, events, nationalities)', tag: 'NAME', model: true, on: false, hue: 'var(--muted)' },
  { key: 'EMAIL', label: 'Email addresses', tag: 'EMAIL', model: false, on: true, hue: 'var(--cyan)' },
  { key: 'PHONE', label: 'Phone numbers', tag: 'PHONE', model: false, on: true, hue: 'var(--cyan)' },
  { key: 'POSTCODE', label: 'UK postcodes', tag: 'POSTCODE', model: false, on: true, hue: 'var(--amber)' },
  { key: 'ID', label: 'Card, NI numbers and IDs', tag: 'ID', model: false, on: true, hue: 'var(--rose)' },
  { key: 'IP', label: 'IP and MAC addresses', tag: 'IP', model: false, on: true, hue: 'var(--amber)' },
  { key: 'HOST', label: 'Hostnames and usernames', tag: 'HOST', model: false, on: true, hue: 'var(--violet)' },
  { key: 'SECRET', label: 'Keys, tokens and passwords', tag: 'SECRET', model: false, on: true, hue: 'var(--rose)' },
]

const CAT_KIND: Record<Cat, Kind | null> = {
  privkey: 'SECRET', secret: 'SECRET', email: 'EMAIL', ip: 'IP', ipv6: 'IP', mac: 'IP', guid: 'ID', sid: 'ID',
  host: 'HOST', user: 'HOST', card: 'ID', phone: 'PHONE', ni: 'ID', postcode: 'POSTCODE', term: null,
}

/** BERT handles 512 word pieces; split long text into pieces of about `max` characters at line or sentence breaks. */
export function splitForModel(text: string, max = 1200): { start: number; text: string }[] {
  const out: { start: number; text: string }[] = []
  let pos = 0
  while (pos < text.length) {
    let end = Math.min(text.length, pos + max)
    if (end < text.length) {
      const win = text.slice(pos, end)
      const cut = Math.max(win.lastIndexOf('\n'), win.lastIndexOf('. ') + 1, win.lastIndexOf(' '))
      if (cut > max * 0.4) end = pos + cut + (win[cut] === '\n' ? 1 : 0)
    }
    if (text.slice(pos, end).trim()) out.push({ start: pos, text: text.slice(pos, end) })
    pos = end
  }
  return out
}

/** Find each word piece in the original text, in order, so findings have character positions. */
export function align(text: string, tokens: NerToken[], offset = 0): (NerToken & { start: number; end: number; sub: boolean })[] {
  const out: (NerToken & { start: number; end: number; sub: boolean })[] = []
  let cursor = 0
  for (const t of [...tokens].sort((a, b) => a.index - b.index)) {
    const sub = t.word.startsWith('##')
    const w = sub ? t.word.slice(2) : t.word
    if (!w || w === '[UNK]') continue
    const at = text.indexOf(w, cursor)
    if (at < 0 || at - cursor > 200) continue
    out.push({ ...t, start: at + offset, end: at + w.length + offset, sub })
    cursor = at + w.length
  }
  return out
}

/** Merge B-/I- word pieces into whole entities. */
export function group(text: string, aligned: ReturnType<typeof align>): Finding[] {
  const out: (Finding & { n: number })[] = []
  for (const t of aligned) {
    const [bio, type] = t.entity.includes('-') ? t.entity.split('-') as [string, NerType] : ['I', t.entity as NerType]
    const prev = out[out.length - 1]
    const gap = prev ? text.slice(prev.end, t.start) : ''
    const joins = prev && prev.kind === type && (t.sub ? gap === '' : bio === 'I' && /^[\s'’.-]{0,2}$/.test(gap))
    const glued = prev && t.sub && gap === '' // a word piece always belongs to the word before it
    if (joins || glued) {
      prev.end = t.end
      prev.text = text.slice(prev.start, prev.end)
      prev.score = (prev.score * prev.n + t.score) / (prev.n + 1)
      prev.n++
    } else {
      out.push({ start: t.start, end: t.end, text: text.slice(t.start, t.end), kind: type, score: t.score, source: 'model', n: 1 })
    }
  }
  return out.map(({ n: _n, ...f }) => f)
}

/** Structured identifiers from the AI paste redactor’s patterns. */
export function patternFindings(text: string): Finding[] {
  const cats = DEFAULT_OPTS.cats.filter((c) => CAT_KIND[c]).concat(['card', 'ni', 'phone', 'postcode'] as Cat[])
  return find(text, { ...DEFAULT_OPTS, cats: [...new Set(cats)] }, [], [])
    .map((h) => ({ start: h.start, end: h.end, text: h.value, kind: CAT_KIND[h.cat]!, score: 1, source: 'pattern' as const }))
    .filter((f) => f.kind)
}

export type Settings = { kinds: Kind[]; minScore: number; allow: string[]; always: string[] }

/** Combine model and pattern findings: drop low scores, allow-listed text and overlaps (longer wins, then patterns). */
export function combine(text: string, model: Finding[], pattern: Finding[], s: Settings): Finding[] {
  const allow = new Set(s.allow.map((a) => a.toLowerCase()))
  const extra: Finding[] = []
  for (const term of s.always) {
    if (!term) continue
    const re = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')
    for (const m of text.matchAll(re)) extra.push({ start: m.index!, end: m.index! + m[0].length, text: m[0], kind: 'PER', score: 1, source: 'pattern' })
  }
  const all = [...pattern, ...extra, ...model.filter((f) => f.score >= s.minScore && f.text.trim().length > 1)]
    .filter((f) => s.kinds.includes(f.kind) || extra.includes(f))
    .filter((f) => !allow.has(f.text.toLowerCase()))
    .sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start) || (a.source === 'pattern' ? -1 : 1))
  const out: Finding[] = []
  for (const f of all) {
    const last = out[out.length - 1]
    if (last && f.start < last.end) {
      if (f.end - f.start > last.end - last.start) out[out.length - 1] = f
      continue
    }
    out.push(f)
  }
  return out
}

export type Mapping = { placeholder: string; original: string; kind: Kind; count: number }

/** Replace findings with consistent placeholders: the same name always becomes the same [PERSON_n]. */
export function redactText(text: string, found: Finding[], style: 'tag' | 'block' = 'tag'): { text: string; mapping: Mapping[]; spans: { start: number; end: number; kind: Kind }[] } {
  const map = new Map<string, Mapping>()
  const per: Partial<Record<Kind, number>> = {}
  const spans: { start: number; end: number; kind: Kind }[] = []
  let out = ''
  let pos = 0
  for (const f of found) {
    const key = `${f.kind}\u0000${f.text.toLowerCase()}`
    let m = map.get(key)
    if (!m) {
      per[f.kind] = (per[f.kind] ?? 0) + 1
      const tag = KINDS.find((k) => k.key === f.kind)!.tag
      m = { placeholder: style === 'block' ? '█'.repeat(Math.min(12, Math.max(3, f.text.length))) : `[${tag}_${per[f.kind]}]`, original: f.text, kind: f.kind, count: 0 }
      map.set(key, m)
    }
    m.count++
    out += text.slice(pos, f.start)
    spans.push({ start: out.length, end: out.length + m.placeholder.length, kind: f.kind })
    out += m.placeholder
    pos = f.end
  }
  out += text.slice(pos)
  return { text: out, mapping: [...map.values()], spans }
}

export function toCsv(found: Finding[]): string {
  const q = (s: string) => /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  return ['type,text,start,end,confidence,found_by', ...found.map((f) => [KINDS.find((k) => k.key === f.kind)!.label, q(f.text), f.start, f.end, f.score.toFixed(2), f.source].join(','))].join('\n')
}

/** Names the model found that no pattern would have: the point of using a model. */
export const modelOnly = (found: Finding[]) => found.filter((f) => f.source === 'model')

export const SAMPLE = `Subject: Follow-up on the Leeds office move

Hi Daniel,

Thanks for the call this morning. As agreed, Megan Okafor from Fabrikam will lead the network cut-over at the Wellington Street site on Saturday, with Tomasz Nowak from our side covering the server room.

Contoso's finance team have asked that nobody touches the payroll VLAN until Aisha Rahman in Manchester signs off. Her mobile is 07700 900123 and her email is aisha.rahman@contoso.example.com.

The temporary firewall is at 192.0.2.44 and the old file server FS-LDS-02 will be switched off after the move. The new desk phones arrive from Northwind Traders on Friday; deliver to LS1 4AP.

If anything slips, ring me or Grace Liu in the Sunderland service desk.

Regards,
Owen Price
IT Operations Manager, Contoso Ltd`
