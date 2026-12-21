/**
 * Compare versions (handoff §6): two documents' text, compared word by word. Layout is ignored: line breaks,
 * spacing and paragraph breaks don't count as changes, so a Word file can be compared with a PDF of a later
 * draft. Moved passages, and changed numbers and dates, are picked out separately because those are what people
 * miss in contracts. Rules and algorithms only, no AI (handoff §0.1).
 */
import { diffSeq } from './diff'

export type CompareOptions = {
  /** Ignore typed list numbering at the start of a paragraph ("1.", "2.3", "(a)", "iv)", "•"). */
  ignoreNumbering: boolean
  /** Treat "Supplier" and "supplier" as the same word. */
  ignoreCase: boolean
}
export const COMPARE_DEFAULTS: CompareOptions = { ignoreNumbering: true, ignoreCase: false }

/** A text document as paragraphs (Word paragraphs, PDF paragraphs rebuilt from lines, or text blocks). */
export type CompareDoc = { name: string; paragraphs: string[]; notes?: string[] }

/** Each document's limit: more than this and the page asks the reader to compare sections instead. */
export const COMPARE_MAX_WORDS = 300_000

/* ---------- Words ---------- */

/** A word, a number or date (kept whole: "1,250.00", "21/12/2026", "v2.3"), or one punctuation mark. */
const TOKEN = /[\p{L}\p{N}]+(?:[.,/:'’\-–][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}]/gu
const NUMBERING = /^\s*(?:(?:\d+[A-Za-z]?[.)]?)(?:\.\d+)*[.)]?|\(?[a-z][.)]|\(?(?:[ivxlc]+)[.)]|\([a-z\d]+\)|[•▪◦‣\-–*])\s+/i

export type Word = { text: string; para: number; start: number; end: number }

/** Words in document order with their paragraph and position in it. With `ignoreNumbering`, a leading list number is left out. */
export function words(doc: CompareDoc, o: CompareOptions): Word[] {
  const out: Word[] = []
  doc.paragraphs.forEach((p, para) => {
    const skip = o.ignoreNumbering ? (NUMBERING.exec(p)?.[0].length ?? 0) : 0
    TOKEN.lastIndex = skip
    for (let m = TOKEN.exec(p); m; m = TOKEN.exec(p)) {
      if (m.index < skip) continue
      out.push({ text: m[0], para, start: m.index, end: m.index + m[0].length })
    }
  })
  return out
}

const normQuotes = (s: string) => s.replace(/[‘’]/g, '\'').replace(/[“”]/g, '"').replace(/[–—]/g, '-')
export const wordKey = (w: string, o: CompareOptions) => { const t = normQuotes(w); return o.ignoreCase ? t.toLowerCase() : t }

/* ---------- Numbers and dates ---------- */

const MONTHS = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?'
const DATE = new RegExp(`\\b(?:\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS})\\b|(?:${MONTHS})\\s+\\d{1,2}(?:st|nd|rd|th)?\\b|(?:${MONTHS})\\s+\\d{4})`, 'i')
const DIGITS = /\d/
const NUMBER_WORDS = /^(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|ninety|hundred|thousand|million|billion|half|quarter)$/i

/** "date" if either side reads as a date, "number" if both sides hold a number (digits or a number word), else null. */
const MONTH = new RegExp(`^(?:${MONTHS})$`, 'i')
export function numberKind(before: string, after: string): 'date' | 'number' | null {
  if (DATE.test(before) || DATE.test(after)) return 'date'
  if (before && after && MONTH.test(before.trim()) && MONTH.test(after.trim())) return 'date'
  const num = (s: string) => DIGITS.test(s) || s.split(/\s+/).some((w) => NUMBER_WORDS.test(w))
  return before && after && num(before) && num(after) ? 'number' : null
}

/* ---------- The comparison ---------- */

export type Seg = { kind: 'same' | 'ins' | 'del'; text: string; change?: number }
/** One paragraph of a view. `side` says which document it comes from (the redline mixes both). */
export type ViewPara = { side: 'a' | 'b'; para: number; segs: Seg[]; deleted?: boolean; inserted?: boolean }

export type ChangeKind = 'insertion' | 'deletion' | 'replacement' | 'number' | 'date' | 'moved'
export type Change = {
  id: number
  kind: ChangeKind
  before: string
  after: string
  /** Paragraph indexes in each document, for jump-to. */
  aPara?: number
  bPara?: number
  /** For moved passages: the id of the other half (the deletion's partner is the insertion, and back). */
  moveOf?: number
}

export type CompareSummary = { insertions: number; deletions: number; replacements: number; moved: number; numbers: number; dates: number; wordsA: number; wordsB: number; same: number }

export type Comparison = {
  a: CompareDoc
  b: CompareDoc
  options: CompareOptions
  changes: Change[]
  /** Side by side: each document's paragraphs with its own highlights. */
  left: ViewPara[]
  right: ViewPara[]
  /** One redline: the revised document's paragraphs with deletions shown in place. */
  redline: ViewPara[]
  /** Left paragraph → the right paragraph it lines up with (for synchronised scrolling). */
  align: number[]
  summary: CompareSummary
}

/** Shortest moved passage, in words: below this, a deletion and an identical insertion are left as they are. */
const MOVE_MIN_WORDS = 6

export function compareDocs(a: CompareDoc, b: CompareDoc, options: CompareOptions = COMPARE_DEFAULTS): Comparison {
  const wa = words(a, options), wb = words(b, options)
  const runs = slideToParagraphs(diffSeq(wa, wb, (w) => wordKey(w.text, options)), wa, wb, options)

  // Per-word status, and change groups: consecutive del/ins runs between two equal runs.
  const sa = new Int32Array(wa.length).fill(-1), sb = new Int32Array(wb.length).fill(-1) // change id or -1
  const groups: { a0: number; a1: number; b0: number; b1: number }[] = []
  let open: { a0: number; a1: number; b0: number; b1: number } | null = null
  for (const r of runs) {
    if (r.op === 'eq') { open = null; continue }
    if (!open) { open = { a0: r.a, a1: r.a, b0: r.b, b1: r.b }; groups.push(open) }
    if (r.op === 'del') open.a1 = r.a + r.n
    else open.b1 = r.b + r.n
  }

  const text = (ws: Word[], i0: number, i1: number, doc: CompareDoc) => joinWords(ws.slice(i0, i1), doc)
  const changes: Change[] = []
  // Paragraphs that line up: an original paragraph and a revised one sharing an unchanged word.
  const pairs = new Set<string>()
  for (const r of runs) if (r.op === 'eq') for (let k = 0; k < r.n; k++) if (/[\p{L}\p{N}]/u.test(wa[r.a + k].text)) pairs.add(`${wa[r.a + k].para}|${wb[r.b + k].para}`)
  for (const g of groups.flatMap((x) => splitByParagraph(x, wa, wb, pairs))) {
    const before = text(wa, g.a0, g.a1, a), after = text(wb, g.b0, g.b1, b)
    const kind: ChangeKind = !before ? 'insertion' : !after ? 'deletion' : numberKind(before, after) ?? 'replacement'
    const id = changes.length
    changes.push({ id, kind, before, after, aPara: g.a1 > g.a0 ? wa[g.a0].para : undefined, bPara: g.b1 > g.b0 ? wb[g.b0].para : undefined })
    for (let i = g.a0; i < g.a1; i++) sa[i] = id
    for (let j = g.b0; j < g.b1; j++) sb[j] = id
  }

  // Moves: a pure deletion and a pure insertion elsewhere with the same words (at least MOVE_MIN_WORDS).
  // Words only: a moved paragraph still matches if a full stop landed on the other side of the change.
  const key = (s: string) => (normQuotes(options.ignoreCase ? s.toLowerCase() : s).match(/[\p{L}\p{N}]+/gu) ?? []).join(' ')
  const inserted = new Map<string, Change[]>()
  for (const c of changes) if (c.kind === 'insertion' && key(c.after).split(' ').length >= MOVE_MIN_WORDS) {
    const k = key(c.after); inserted.set(k, [...(inserted.get(k) ?? []), c])
  }
  for (const c of changes) {
    if (c.kind !== 'deletion' || key(c.before).split(' ').length < MOVE_MIN_WORDS) continue
    const twin = inserted.get(key(c.before))?.shift()
    if (!twin) continue
    c.kind = 'moved'; twin.kind = 'moved'; c.moveOf = twin.id; twin.moveOf = c.id
  }

  const left = viewOf(a, wa, sa, 'a', 'del')
  const right = viewOf(b, wb, sb, 'b', 'ins')
  const redline = redlineOf(a, b, wa, wb, sa, sb, runs)
  const align = alignment(a, wa, wb, runs)

  const count = (k: ChangeKind) => changes.filter((c) => c.kind === k).length
  const moved = changes.filter((c) => c.kind === 'moved' && c.after).length
  const summary: CompareSummary = {
    insertions: count('insertion'), deletions: count('deletion'), replacements: count('replacement'), moved,
    numbers: count('number'), dates: count('date'), wordsA: wa.length, wordsB: wb.length,
    same: runs.filter((r) => r.op === 'eq').reduce((n, r) => n + r.n, 0),
  }
  return { a, b, options, changes, left, right, redline, align, summary }
}

/**
 * A diff can place an insertion or deletion anywhere along a stretch of repeated words ("…fees. Clause three…"
 * vs "…fees. Clause three…"). Where it can slide, start it at a paragraph boundary, so a moved or added
 * paragraph reads as whole paragraphs. Only pure insertions or deletions between two unchanged runs slide.
 */
function slideToParagraphs(runs: ReturnType<typeof diffSeq>, wa: Word[], wb: Word[], o: CompareOptions): ReturnType<typeof diffSeq> {
  const rs = runs.map((r) => ({ ...r }))
  for (let i = 1; i < rs.length - 1; i++) {
    const prev = rs[i - 1], cur = rs[i], next = rs[i + 1]
    if (cur.op === 'eq' || prev.op !== 'eq' || next.op !== 'eq') continue
    const del = cur.op === 'del', ws = del ? wa : wb, at = del ? cur.a : cur.b
    const k = (j: number) => wordKey(ws[j].text, o)
    let left = 0
    while (left < prev.n && k(at - 1 - left) === k(at + cur.n - 1 - left)) left++
    let right = 0
    while (right < next.n && k(at + right) === k(at + cur.n + right)) right++
    const startsPara = (s: number) => s === 0 || ws[s].para !== ws[s - 1].para
    let shift = 0
    for (let d = -left; d <= right; d++) if (startsPara(at + d)) { shift = d; break }
    if (!shift) continue
    prev.n += shift; next.n -= shift; next.a += shift; next.b += shift
    if (del) cur.a += shift; else cur.b += shift
  }
  return rs.filter((r) => r.n > 0)
}

/**
 * One run of changes can span paragraphs, or join two that don't line up ("…late fees. [deleted paragraph]" or "£250,000 → £500,000. [new
 * clause]"). Split it so each paragraph's part stands alone: the first deleted and first inserted parts stay
 * paired (they're at the same place), the rest become their own deletions and insertions. That lets a whole
 * moved paragraph match, and keeps a new clause from being read as part of the change before it.
 */
function splitByParagraph(g: { a0: number; a1: number; b0: number; b1: number }, wa: Word[], wb: Word[], pairs: Set<string>) {
  const chunks = (ws: Word[], i0: number, i1: number) => {
    const out: [number, number][] = []
    for (let i = i0; i < i1; i++) if (!out.length || ws[i].para !== ws[i - 1].para) out.push([i, i + 1]); else out[out.length - 1][1] = i + 1
    return out
  }
  const dels = chunks(wa, g.a0, g.a1), inss = chunks(wb, g.b0, g.b1)
  // The first deleted and inserted parts stay one change only if their paragraphs line up.
  const paired = dels.length > 0 && inss.length > 0 && pairs.has(`${wa[dels[0][0]].para}|${wb[inss[0][0]].para}`)
  if (paired && dels.length === 1 && inss.length === 1) return [g]
  const out: { a0: number; a1: number; b0: number; b1: number }[] = []
  if (paired) out.push({ a0: dels[0][0], a1: dels[0][1], b0: inss[0][0], b1: inss[0][1] })
  for (const [a0, a1] of dels.slice(paired ? 1 : 0)) out.push({ a0, a1, b0: g.b0, b1: g.b0 })
  for (const [b0, b1] of inss.slice(paired ? 1 : 0)) out.push({ a0: g.a0, a1: g.a0, b0, b1 })
  return out
}

/** The original text between the first and last word, so spacing and punctuation read naturally (across paragraphs: one space). */
function joinWords(ws: Word[], doc: CompareDoc): string {
  if (!ws.length) return ''
  let out = '', i = 0
  while (i < ws.length) {
    const p = ws[i].para
    let j = i
    while (j + 1 < ws.length && ws[j + 1].para === p) j++
    out += (out ? ' ' : '') + doc.paragraphs[p].slice(ws[i].start, ws[j].end)
    i = j + 1
  }
  return out.replace(/\s+/g, ' ')
}

/** A document's paragraphs, each split into same and changed segments. Text between words keeps its status from the word after it. */
function viewOf(doc: CompareDoc, ws: Word[], status: Int32Array, side: 'a' | 'b', kind: 'ins' | 'del'): ViewPara[] {
  const byPara: Word[][] = doc.paragraphs.map(() => [])
  const idx: number[][] = doc.paragraphs.map(() => [])
  ws.forEach((w, i) => { byPara[w.para].push(w); idx[w.para].push(i) })
  return doc.paragraphs.map((p, para) => {
    const segs: Seg[] = []
    const add = (k: Seg['kind'], t: string, change?: number) => {
      if (!t) return
      const last = segs[segs.length - 1]
      if (last && last.kind === k && last.change === change) last.text += t
      else segs.push(change === undefined ? { kind: k, text: t } : { kind: k, text: t, change })
    }
    let pos = 0
    byPara[para].forEach((w, n) => {
      const c = status[idx[para][n]]
      const prevChanged = n > 0 && status[idx[para][n - 1]] >= 0 && status[idx[para][n - 1]] === c
      // The gap before a word belongs to the change only when the word before is in the same change.
      add(prevChanged ? kind : 'same', p.slice(pos, w.start), prevChanged ? c : undefined)
      if (c >= 0) add(kind, p.slice(w.start, w.end), c)
      else add('same', p.slice(w.start, w.end))
      pos = w.end
    })
    add('same', p.slice(pos))
    const changedAll = byPara[para].length > 0 && idx[para].every((i) => status[i] >= 0)
    return { side, para, segs, ...(changedAll ? (kind === 'del' ? { deleted: true } : { inserted: true }) : {}) }
  })
}

/**
 * The redline: the revised document's paragraphs, with deleted words shown where they were. A paragraph that was
 * deleted whole appears on its own (struck through), in its old place. Deleted words that start a new paragraph
 * of the original begin a new row, which the next revised paragraph then continues.
 */
function redlineOf(a: CompareDoc, b: CompareDoc, wa: Word[], wb: Word[], sa: Int32Array, sb: Int32Array, runs: ReturnType<typeof diffSeq>): ViewPara[] {
  const aWhole = new Set(viewOf(a, wa, sa, 'a', 'del').filter((v) => v.deleted).map((v) => v.para))
  const bWhole = new Set(viewOf(b, wb, sb, 'b', 'ins').filter((v) => v.inserted).map((v) => v.para))
  const rows: ViewPara[] = []
  let row: ViewPara | null = null
  let bPara = -1 // the b paragraph the current row shows; -2: a row waiting to adopt the next b paragraph
  let aPara = -1 // the a paragraph of the last word placed
  let bEnd = 0 // where the last b word ended in its paragraph
  let lastA = -1 // index of the last deleted a word placed
  const start = (r: ViewPara) => { row = r; rows.push(r) }
  const add = (k: Seg['kind'], t: string, change?: number) => {
    if (!t) return
    if (!row) start({ side: 'b', para: 0, segs: [] })
    const segs = row!.segs, last = segs[segs.length - 1]
    if (last && last.kind === k && last.change === change) last.text += t
    else segs.push(change === undefined ? { kind: k, text: t } : { kind: k, text: t, change })
  }
  const endsInSpace = () => { const segs = row?.segs ?? []; const t = segs[segs.length - 1]?.text ?? ''; return !t || /\s$/.test(t) }
  const finishB = () => { if (bPara >= 0) add('same', b.paragraphs[bPara].slice(bEnd)) }

  const placeB = (j: number, ai?: number) => {
    const w = wb[j]
    if (w.para !== bPara) {
      finishB()
      if (bPara === -2 && row) { row.side = 'b'; row.para = w.para; if (bWhole.has(w.para)) row.inserted = true }
      else start({ side: 'b', para: w.para, segs: [], ...(bWhole.has(w.para) ? { inserted: true } : {}) })
      bPara = w.para; bEnd = 0
    }
    const p = b.paragraphs[w.para], c = sb[j]
    const joined = c >= 0 && j > 0 && sb[j - 1] === c && wb[j - 1].para === w.para
    const gap = p.slice(bEnd, w.start)
    if (gap) add(joined ? 'ins' : 'same', gap, joined ? c : undefined)
    else if (!endsInSpace() && /^[\p{L}\p{N}]/u.test(w.text) && row!.segs.at(-1)?.kind === 'del') add('same', ' ')
    add(c >= 0 ? 'ins' : 'same', w.text, c >= 0 ? c : undefined)
    bEnd = w.end
    if (ai !== undefined) aPara = wa[ai].para
  }
  const placeA = (i: number) => {
    const w = wa[i]
    if (aWhole.has(w.para)) {
      if (!(row?.side === 'a' && row.para === w.para && row.deleted)) { finishB(); start({ side: 'a', para: w.para, segs: [], deleted: true }); bPara = -1 }
    } else if (w.para !== aPara) {
      // The first words of an original paragraph that otherwise survives: start its row now.
      finishB(); start({ side: 'a', para: w.para, segs: [] }); bPara = -2
    }
    const sameRun = lastA === i - 1 && i > 0 && wa[i - 1].para === w.para
    if (sameRun) add('del', a.paragraphs[w.para].slice(wa[i - 1].end, w.start), sa[i])
    else if (!endsInSpace() && /^[\p{L}\p{N}]/u.test(w.text)) add('same', ' ')
    add('del', w.text, sa[i])
    lastA = i; aPara = w.para
  }
  for (const r of runs) {
    if (r.op === 'del') for (let i = r.a; i < r.a + r.n; i++) placeA(i)
    else if (r.op === 'ins') for (let j = r.b; j < r.b + r.n; j++) placeB(j)
    else for (let k = 0; k < r.n; k++) placeB(r.b + k, r.a + k)
  }
  finishB()
  // A gap placed before deleted words can leave a trailing space on the "same" side; that's harmless.
  return rows.filter((rw) => rw.segs.some((s) => s.text.trim()))
}

/** For each left paragraph, the right paragraph its first unchanged word lines up with (or the previous one's). */
function alignment(a: CompareDoc, wa: Word[], wb: Word[], runs: ReturnType<typeof diffSeq>): number[] {
  const map = new Array<number>(a.paragraphs.length).fill(-1)
  for (const r of runs) if (r.op === 'eq') for (let k = 0; k < r.n; k++) { const p = wa[r.a + k].para; if (map[p] < 0) map[p] = wb[r.b + k].para }
  let last = 0
  return map.map((v) => (v < 0 ? last : (last = v)))
}

/** "12 insertions, 7 deletions, 2 moved passages, 3 changed numbers": the parts that aren't zero. */
export function summaryLine(s: CompareSummary): string {
  const part = (n: number, one: string, many = `${one}s`) => (n ? `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}` : '')
  const parts = [part(s.insertions, 'insertion'), part(s.deletions, 'deletion'), part(s.replacements, 'replacement'), part(s.moved, 'moved passage'), part(s.numbers, 'changed number'), part(s.dates, 'changed date')].filter(Boolean)
  return parts.length ? parts.join(', ') : 'No differences in the text'
}

/* ---------- Turning files into paragraphs ---------- */

/** Plain text: paragraphs are separated by blank lines; single line breaks inside a paragraph count as spaces. */
export function textParagraphs(text: string): string[] {
  return text.replace(/\r\n?/g, '\n').split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean)
}

/** One line of PDF text as PDF.js gives it (items joined), with its vertical position and height. */
export type PdfLine = { text: string; y: number; height: number }

const PAGE_NUMBER = /^(?:page\s+)?\d{1,4}(?:\s*(?:of|\/)\s*\d{1,4})?$|^-\s*\d{1,4}\s*-$/i

/**
 * PDF pages' lines → paragraphs. A paragraph ends at a gap noticeably bigger than the page's usual line gap, or
 * after a line that ends a sentence and is clearly shorter than its neighbours. Words hyphenated across lines
 * are joined. Lines that are only a page number ("12", "Page 3 of 9", "- 4 -") are dropped, since they'd show
 * as changes against a Word file.
 */
export function pdfParagraphs(pages: PdfLine[][]): { paragraphs: string[]; droppedPageNumbers: number } {
  const paragraphs: string[] = []
  let dropped = 0
  for (const raw of pages) {
    const lines = raw.map((l) => ({ ...l, text: l.text.replace(/\s+/g, ' ').trim() })).filter((l) => {
      if (!l.text) return false
      if (PAGE_NUMBER.test(l.text)) { dropped++; return false }
      return true
    })
    const gaps = lines.slice(1).map((l, i) => Math.abs(lines[i].y - l.y)).filter((g) => g > 0).sort((x, y) => x - y)
    const usual = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0
    const longest = Math.max(0, ...lines.map((l) => l.text.length))
    let cur = ''
    lines.forEach((l, i) => {
      if (cur) cur = /[A-Za-z]-$/.test(cur) && /^[a-z]/.test(l.text) ? cur.slice(0, -1) + l.text : `${cur} ${l.text}`
      else cur = l.text
      const next = lines[i + 1]
      const gap = next ? Math.abs(l.y - next.y) : Infinity
      const bigGap = usual > 0 && gap > usual * 1.4
      // A numbered clause or bullet on the next line starts a new paragraph.
      const nextNumbered = !!next && /^(?:\d+[A-Za-z]?(?:\.\d+)*[.)]|\([a-z\d]+\)|[•▪◦‣])\s/i.test(next.text)
      const shortEnd = /[.:;!?)]$/.test(l.text) && l.text.length < longest * 0.7
      if (!next || bigGap || shortEnd || nextNumbered) { paragraphs.push(cur); cur = '' }
    })
  }
  return { paragraphs, droppedPageNumbers: dropped }
}
