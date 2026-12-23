/**
 * Spreadsheet workbench: one format per column (handoff §9, "Standardise"). Rules only. A value that doesn't fit is
 * left exactly as it was and listed with the reason, so nothing is guessed.
 *
 * Checked 22 December 2026:
 * - postcodes: NHS Data Dictionary (formats, letters never used, GIR 0AA) and the UPU's address guide for Great Britain;
 * - phone numbers: Ofcom's National Telephone Numbering Plan and the list of UK dialling codes (area code lengths);
 * - two-digit years: Microsoft, "How Excel works with two-digit year numbers" (00–29 are 2000s, 30–99 are 1900s).
 */
export type Fixed = { ok: true; value: string; note?: string } | { ok: false; why: string }
const bad = (why: string): Fixed => ({ ok: false, why })
const good = (value: string, note?: string): Fixed => ({ ok: true, value, ...(note ? { note } : {}) })

/* ---------- dates ---------- */

export type DateOrder = 'dmy' | 'mdy'
export type DateOut = 'iso' | 'dmy' | 'mdy' | 'long'
export const DATE_OUT: { id: DateOut; label: string }[] = [
  { id: 'iso', label: '2026-12-25 (sorts correctly)' }, { id: 'dmy', label: '25/12/2026' }, { id: 'mdy', label: '12/25/2026' }, { id: 'long', label: '25 Dec 2026' },
]
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const FULL = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const monthNo = (s: string) => { const w = s.toLowerCase().replace(/\.$/, ''); const i = FULL.indexOf(w); return (i >= 0 ? i : w === 'sept' ? 8 : MONTHS.indexOf(w)) + 1 }
const two = (n: number) => String(n).padStart(2, '0')
const year = (s: string) => (s.length === 2 ? (Number(s) < 30 ? 2000 : 1900) + Number(s) : Number(s))
const TIME = String.raw`(?:(?:T|,?\s+)(\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?\s*(?:[ap]m)?\s*(?:Z|[+-]\d{2}:?\d{2})?))?`
const NUMERIC = new RegExp(String.raw`^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4}|\d{2})${TIME}$`, 'i')
const ISO = new RegExp(String.raw`^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})${TIME}$`, 'i')
const COMPACT = /^(\d{4})(\d{2})(\d{2})$/
const DAY_FIRST = new RegExp(String.raw`^(?:[a-z]{3,9},?\s+)?(\d{1,2})(?:st|nd|rd|th)?[\s\-](?:of\s+)?([a-z]{3,9}\.?)[\s\-,]+(\d{4}|\d{2})${TIME}$`, 'i')
const MONTH_FIRST = new RegExp(String.raw`^(?:[a-z]{3,9},?\s+)?([a-z]{3,9}\.?)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})${TIME}$`, 'i')

const exists = (y: number, m: number, d: number) => m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(y, m, 0)).getUTCDate()

function writeDate(y: number, m: number, d: number, time: string | undefined, out: DateOut): string {
  const date = out === 'iso' ? `${String(y).padStart(4, '0')}-${two(m)}-${two(d)}` : out === 'dmy' ? `${two(d)}/${two(m)}/${y}` : out === 'mdy' ? `${two(m)}/${two(d)}/${y}` : `${d} ${MONTHS[m - 1][0].toUpperCase()}${MONTHS[m - 1].slice(1)} ${y}`
  return time ? `${date} ${time.trim()}` : date
}

export function fixDate(raw: string, order: DateOrder, out: DateOut): Fixed {
  const s = raw.replace(/\s+/g, ' ').trim()
  const done = (y: number, m: number, d: number, time?: string, note?: string) => (exists(y, m, d) ? good(writeDate(y, m, d, time, out), note) : bad('That date doesn’t exist.'))
  let m = ISO.exec(s)
  if (m) return done(Number(m[1]), Number(m[2]), Number(m[3]), m[4])
  m = NUMERIC.exec(s)
  if (m) {
    const [a, b, y] = [Number(m[1]), Number(m[2]), year(m[3])]
    const note = m[3].length === 2 ? 'two-digit year' : undefined
    // One number over 12 can only be the day, whichever order the column uses.
    if (order === 'dmy' ? b > 12 && a <= 12 : a > 12 && b <= 12) return bad(order === 'dmy' ? 'Month first, in a day-first column.' : 'Day first, in a month-first column.')
    return order === 'dmy' ? done(y, b, a, m[4], note) : done(y, a, b, m[4], note)
  }
  m = DAY_FIRST.exec(s)
  if (m && monthNo(m[2])) return done(year(m[3]), monthNo(m[2]), Number(m[1]), m[4], m[3].length === 2 ? 'two-digit year' : undefined)
  m = MONTH_FIRST.exec(s)
  if (m && monthNo(m[1])) return done(Number(m[3]), monthNo(m[1]), Number(m[2]), m[4])
  m = COMPACT.exec(s)
  if (m && Number(m[1]) >= 1900 && Number(m[1]) < 2100 && exists(Number(m[1]), Number(m[2]), Number(m[3]))) return done(Number(m[1]), Number(m[2]), Number(m[3]))
  if (/^\d{5}$/.test(s)) return bad('Looks like an Excel day number. In Excel, format the column as a date and save again.')
  return bad('Not a date the workbench recognises.')
}

export type DateEvidence = { dmy: number; mdy: number; ambiguous: number; example: string; order: DateOrder | null }

/** What a column's numeric dates prove about their order. 13/02 can only be day first; 03/04 proves nothing. */
export function dateEvidence(values: string[]): DateEvidence {
  const e: DateEvidence = { dmy: 0, mdy: 0, ambiguous: 0, example: '', order: null }
  for (const v of values) {
    const m = NUMERIC.exec(v.trim())
    if (!m) continue
    const [a, b] = [Number(m[1]), Number(m[2])]
    if (a > 12 && b <= 12) e.dmy++
    else if (b > 12 && a <= 12) e.mdy++
    else if (a <= 12 && b <= 12 && a !== b) { e.ambiguous++; e.example ||= v.trim() }
  }
  if (e.dmy && !e.mdy) e.order = 'dmy'
  else if (e.mdy && !e.dmy) e.order = 'mdy'
  return e
}

/* ---------- UK phone numbers ---------- */

export type PhoneOut = 'national' | 'international' | 'e164'
export const PHONE_OUT: { id: PhoneOut; label: string }[] = [
  { id: 'national', label: '020 7946 0958' }, { id: 'international', label: '+44 20 7946 0958' }, { id: 'e164', label: '+442079460958 (for systems)' },
]
/** Area codes with five digits after the 0 (015396 and so on). */
const LONG_CODES = ['13873', '15242', '15394', '15395', '15396', '16973', '16974', '16977', '17683', '17684', '17687', '19467']

/** A UK number without its 0, in its usual groups; null when the length or start is wrong. */
function groupUk(n: string): string[] | null {
  const cut = (...at: number[]) => { const out: string[] = []; let i = 0; for (const w of at) { out.push(n.slice(i, i + w)); i += w } if (i < n.length) out.push(n.slice(i)); return out }
  if (n.length === 10) {
    if (/^2[03489]/.test(n)) return cut(2, 4)
    if (/^1(?:1\d|\d1)/.test(n)) return cut(3, 3)
    if (LONG_CODES.some((c) => n.startsWith(c))) return cut(5)
    if (/^1[2-9]/.test(n)) return cut(4)
    if (/^7[0-9]/.test(n)) return cut(4)
    if (/^[389]/.test(n)) return cut(3, 3)
    if (/^5[56]/.test(n)) return cut(2, 4)
    return null
  }
  if (n.length === 9) {
    if (n.startsWith('16977')) return cut(5)
    if (/^1[2-9]/.test(n) && !/^1(?:1\d|\d1)/.test(n)) return cut(4)
    if (/^800/.test(n)) return cut(3)
  }
  return null
}

export function fixPhone(raw: string, out: PhoneOut): Fixed {
  const s = raw.trim()
  if (/(?:ext?|extension|x|#)\.?\s*\d+\s*$/i.test(s) && /\d{6}/.test(s.replace(/\D/g, ''))) return bad('Has an extension. Put it in its own column first.')
  if (/[a-z]/i.test(s)) return bad('Has letters in it.')
  if ((s.match(/\d/g) ?? []).length > 15) return bad('More than one number, or too long.')
  const plus = /^\(?\s*\+/.test(s)
  let d = s.replace('(0)', '').replace(/\D/g, '')
  let note: string | undefined
  if (plus || d.startsWith('00')) {
    if (!plus) d = d.slice(2)
    if (!d.startsWith('44')) return bad('Not a UK number, so it’s left alone.')
    d = d.slice(2).replace(/^0/, '')
  } else if (d.startsWith('44') && d.length === 12) d = d.slice(2)
  else if (d.startsWith('0')) d = d.slice(1)
  else if (d.length === 10) note = 'leading 0 put back'
  else return bad('Too short, or no area code.')
  const g = groupUk(d)
  if (!g) return bad('Not a valid length or start for a UK number.')
  return good(out === 'e164' ? `+44${d}` : out === 'international' ? `+44 ${g.join(' ')}` : `0${g.join(' ')}`, note)
}

/* ---------- UK postcodes ---------- */

const POSTCODE = /^(?:[A-PR-UWYZ](?:\d{1,2}|\d[A-HJKPSTUW]|[A-HK-Y]\d{1,2}|[A-HK-Y]\d[ABEHMNPRVWXY]))\d[ABD-HJLNP-UW-Z]{2}$/

export function fixPostcode(raw: string): Fixed {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (!POSTCODE.test(s) && s !== 'GIR0AA') return bad('Not a full UK postcode.')
  return good(`${s.slice(0, -3)} ${s.slice(-3)}`)
}

/* ---------- email ---------- */

export function fixEmail(raw: string): Fixed {
  const s = raw.trim().replace(/^mailto:/i, '').replace(/^<(.*)>$/, '$1').toLowerCase()
  if (!/^[^\s@<>(),;:"[\]\\]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(s) || /\.\.|^\.|\.@/.test(s)) return bad(/[,;]|@.*@/.test(s) ? 'More than one address.' : 'Not an email address.')
  return good(s)
}

/* ---------- names ---------- */

const PARTICLES = new Set(['de', 'da', 'di', 'du', 'del', 'della', 'der', 'den', 'van', 'von', 'la', 'le', 'y', 'e', 'bin', 'ibn', 'al', 'ap', 'ab'])
const cap = (w: string) => w.replace(/^(\P{L}*)(\p{L})/u, (_, p: string, c: string) => p + c.toLocaleUpperCase('en-GB'))

/** One word of a name. Mixed case (MacLeod, DeShawn) is somebody's choice, so only all-capitals and all-lower-case words change. */
function nameWord(w: string, edge: boolean): string {
  const lower = w.toLocaleLowerCase('en-GB')
  if (w !== lower && w !== w.toLocaleUpperCase('en-GB')) return w
  if (!edge && PARTICLES.has(lower)) return lower
  if (/^(?:II|III|IV)$/.test(w)) return w
  return lower.split('-').map((p) => p
    .split(/(?<=^\p{L})['’](?=\p{L}{2})/u).map(cap).join(w.includes('’') ? '’' : "'")
    .replace(/^Mc(\p{L})(?=\p{L}{2})/u, (_, c: string) => `Mc${c.toLocaleUpperCase('en-GB')}`)).join('-')
}

export function fixName(raw: string): Fixed {
  const s = raw.replace(/\s+/g, ' ').trim()
  if (/[\d@]/.test(s)) return bad('Has a number or an @ in it, so it may not be a name.')
  // "van der Berg" keeps its small words, but not at either end: "Van der Berg", "Jo Le".
  const words = s.split(' ')
  return good(words.map((w, i) => nameWord(w, i === 0 || i === words.length - 1 || words[i - 1].endsWith(',') || w.endsWith(','))).join(' '))
}

/* ---------- all of them ---------- */

export type Kind = 'date' | 'phone' | 'postcode' | 'email' | 'name'
export type KindOptions = { order?: DateOrder; dateOut?: DateOut; phoneOut?: PhoneOut }
export const KINDS: { id: Kind; label: string }[] = [
  { id: 'date', label: 'Dates' }, { id: 'phone', label: 'UK phone numbers' }, { id: 'postcode', label: 'UK postcodes' }, { id: 'email', label: 'Email addresses' }, { id: 'name', label: 'Names' },
]

export function standardise(kind: Kind, v: string, o: KindOptions = {}): Fixed {
  if (v.trim() === '') return good(v)
  switch (kind) {
    case 'date': return fixDate(v, o.order ?? 'dmy', o.dateOut ?? 'iso')
    case 'phone': return fixPhone(v, o.phoneOut ?? 'national')
    case 'postcode': return fixPostcode(v)
    case 'email': return fixEmail(v)
    case 'name': return fixName(v)
  }
}
