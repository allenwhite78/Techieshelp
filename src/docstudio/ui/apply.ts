'use client'
/**
 * Apply (handoff §2.4–2.5), the browser steps: draw PDF pages and images with solid boxes burnt in, rebuild, then
 * read every output back and search it for every redacted value. A value found blocks the download.
 */
import { buildPdf, findSurvivors, normalise, pad, pageRuns, redactUnitText, valuesToVerify, verifiedSummary, type Survivor } from '../apply'
import type { Candidate } from '../detect'
import { inspectImage, inspectPdf } from '../inspect'
import { redactDocx, redactXlsx, type OfficeOptions } from '../office/redact'
import { decodeText } from '../intake'
import { outputName } from '../project'
import { labelFor, type ManualBox, type RedactSettings } from '../redact'
import type { TrayFile } from '../types'
import { pdfRects, type PageGeometry, type Rect, type TextUnit } from '../units'
import { measureText, openPdf } from './pdfjs'

export type Match = Candidate & { label?: string }

export type ApplyInput = {
  file: TrayFile
  units: TextUnit[]
  pages: PageGeometry[]
  matches: Match[]
  boxes: ManualBox[]
  settings: RedactSettings
  dpi: number
  /** Word and Excel: remove comments (on by default) and which pictures to remove. */
  office?: OfficeOptions
  onProgress?: (done: number, total: number) => void
}

export type ApplyResult = {
  ok: boolean
  name: string
  mime: string
  bytes?: Uint8Array
  summary: string
  survivors: Survivor[]
  /** Parts of the output that should have gone and didn't (blocks the download, like a survivor). */
  leftovers: string[]
  removed: string[]
  /** Things the reader should know about the output, such as formulas replaced by values. */
  warnings?: string[]
  count: number
}

const TEXT_MIME: Record<string, string> = { text: 'text/plain', csv: 'text/csv', eml: 'message/rfc822', json: 'application/json', markdown: 'text/markdown' }

export async function applyRedaction(i: ApplyInput): Promise<ApplyResult> {
  if (i.file.type === 'pdf') return applyPdf(i)
  if (i.file.type === 'png' || i.file.type === 'jpeg' || i.file.type === 'webp') return applyImage(i)
  if (i.file.type === 'docx' || i.file.type === 'xlsx') return applyOffice(i)
  return applyText(i)
}

const accepted = <T extends { accepted: boolean }>(xs: T[]) => xs.filter((x) => x.accepted)

function verifyValues(i: ApplyInput) {
  return valuesToVerify([...i.matches.map((m) => ({ value: m.value, accepted: m.accepted })), ...i.boxes.map((b) => ({ value: '', accepted: b.accepted, kind: 'box' }))])
}

/* ---------- text, logs, email, JSON, Markdown, CSV ---------- */

async function applyText(i: ApplyInput): Promise<ApplyResult> {
  const unit = i.units[0]
  const text = unit ? redactUnitText(unit, i.matches, i.settings) : decodeText(i.file.bytes)
  const bytes = new TextEncoder().encode(text)
  const { check, keptElsewhere } = verifyValues(i)
  // Read the output back from its bytes, as a reader would.
  const survivors = findSurvivors([{ where: 'the output', text: decodeText(bytes) }], check)
  const count = accepted(i.matches).length
  return { ok: !survivors.length, name: outputName(i.file.name, 'redacted'), mime: TEXT_MIME[i.file.type] ?? 'text/plain', bytes, survivors, leftovers: [], removed: [], count, summary: verifiedSummary(count, undefined, [], keptElsewhere.length) }
}

/* ---------- Word and Excel ---------- */

const OFFICE_MIME: Record<string, string> = { docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }

async function applyOffice(i: ApplyInput): Promise<ApplyResult> {
  const o = i.office ?? { removeComments: true, removeImages: [] }
  const r = await (i.file.type === 'docx' ? redactDocx : redactXlsx)(i.file.bytes, i.units, i.matches, i.settings, o)
  return { ok: !r.survivors.length && !r.leftovers.length, name: outputName(i.file.name, 'redacted'), mime: OFFICE_MIME[i.file.type], bytes: r.bytes, survivors: r.survivors, leftovers: r.leftovers, removed: r.removed, warnings: r.warnings, count: r.count, summary: verifiedSummary(r.count, undefined, r.removed, r.keptElsewhere) }
}

/* ---------- drawing boxes ---------- */

function burn(ctx: CanvasRenderingContext2D, w: number, h: number, boxes: { r: Rect; label?: string }[]) {
  ctx.fillStyle = '#000'
  for (const { r, label } of boxes) {
    const x = Math.floor(r.x * w), y = Math.floor(r.y * h)
    const bw = Math.ceil(r.w * w) + 1, bh = Math.ceil(r.h * h) + 1
    ctx.fillRect(x, y, bw, bh)
    if (!label) continue
    // The label is drawn in the box, never the hidden value.
    const size = Math.min(bh * 0.7, 48)
    if (size < 7) continue
    ctx.font = `bold ${size}px sans-serif`
    if (ctx.measureText(label).width > bw - 4) continue
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(label, x + bw / 2, y + bh / 2)
    ctx.fillStyle = '#000'
  }
}

const toBytes = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<Uint8Array>((res, rej) => c.toBlob((b) => (b ? b.arrayBuffer().then((a) => res(new Uint8Array(a)), rej) : rej(new Error('The page couldn’t be drawn.'))), type, q))

const labelOf = (s: RedactSettings, chosen?: string) => labelFor(s.labelMode, s.codes, chosen)

/* ---------- images ---------- */

async function applyImage(i: ApplyInput): Promise<ApplyResult> {
  const bmp = await createImageBitmap(new Blob([i.file.bytes.slice()], { type: `image/${i.file.type}` }))
  const c = document.createElement('canvas')
  c.width = bmp.width; c.height = bmp.height
  const ctx = c.getContext('2d')!
  ctx.drawImage(bmp, 0, 0)
  bmp.close()
  const boxes = accepted(i.boxes).map((b) => ({ r: b, label: labelOf(i.settings, b.label) }))
  burn(ctx, c.width, c.height, boxes)
  const bytes = await toBytes(c, 'image/png')
  // Check: no metadata in the output, and every box is solid where its label isn't drawn.
  const leftovers = inspectImage(bytes).map((e) => e.label)
  const check = ctx.getImageData(0, 0, c.width, c.height).data
  for (const { r } of boxes) {
    for (const [fx, fy] of [[0.05, 0.1], [0.95, 0.1], [0.05, 0.9], [0.95, 0.9]]) {
      const px = Math.min(c.width - 1, Math.floor((r.x + r.w * fx) * c.width)), py = Math.min(c.height - 1, Math.floor((r.y + r.h * fy) * c.height))
      const k = (py * c.width + px) * 4
      if (check[k] > 8 || check[k + 1] > 8 || check[k + 2] > 8) { leftovers.push('a box that isn’t solid'); break }
    }
  }
  const removed = inspectImage(i.file.bytes).map((e) => e.label)
  const ok = !leftovers.length
  return { ok, name: outputName(i.file.name, 'redacted', '.png'), mime: 'image/png', bytes, survivors: [], leftovers, removed, count: boxes.length, summary: verifiedSummary(boxes.length, undefined, removed, 0) }
}

/* ---------- PDF: flatten and rebuild ---------- */

/** The boxes to burn into one page: matches in its text, annotations with an accepted match, boxes drawn by hand. */
export function pageBoxes(n: number, units: TextUnit[], g: PageGeometry, matches: Match[], boxes: ManualBox[], s: RedactSettings): { r: Rect; label?: string; ranges?: [number, number] }[] {
  const out: { r: Rect; label?: string; ranges?: [number, number] }[] = []
  const unit = units.find((u) => u.id === `p${n}`)
  for (const m of accepted(matches)) {
    const u = units.find((x) => x.id === m.unitId)
    if (!u) continue
    if (u === unit) {
      // Character places are measured in a similar browser font, not the PDF's own, so boxes get about a third of
      // the text height extra on each side to cover any difference.
      pdfRects(u, m.start, m.end, measureText).forEach((r, k) => out.push({ r: pad(g.toView(r), Math.max(1, r.h * 0.3) / g.width, 1 / g.height), label: k === 0 ? labelOf(s, m.label) : undefined, ranges: [m.start, m.end] }))
    } else if (u.location.kind === 'annotation' && u.location.page === n) {
      out.push({ r: u.location.rect, label: labelOf(s, m.label) })
    }
  }
  for (const b of accepted(boxes)) if (b.page === n) out.push({ r: b, label: labelOf(s, b.label) })
  return out
}

async function applyPdf(i: ApplyInput): Promise<ApplyResult> {
  const { doc, close } = await openPdf(i.file.bytes)
  const rebuilt = []
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      const g = i.pages[n - 1]
      const page = await doc.getPage(n)
      const vp = page.getViewport({ scale: i.dpi / 72 })
      const c = document.createElement('canvas')
      c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height)
      const ctx = c.getContext('2d')!
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height)
      await page.render({ canvas: c, viewport: vp, background: '#ffffff' }).promise
      const boxes = pageBoxes(n, i.units, g, i.matches, i.boxes, i.settings)
      burn(ctx, c.width, c.height, boxes)
      const jpeg = await toBytes(c, 'image/jpeg', 0.9)
      c.width = 0; c.height = 0
      const unit = i.units.find((u) => u.id === `p${n}`)
      const runs = unit ? pageRuns(unit, g.toView, g.width, g.height, boxes.flatMap((b) => (b.ranges ? [b.ranges] : [])), boxes.filter((b) => !b.ranges).map((b) => b.r), measureText) : []
      rebuilt.push({ jpeg, width: g.width, height: g.height, runs })
      page.cleanup()
      i.onProgress?.(n, doc.numPages)
    }
  } finally { await close() }
  const bytes = await buildPdf(rebuilt)

  // Verify: read the output back with PDF.js (text and any annotations) and search for every redacted value; check
  // nothing but pages came across.
  const { check, keptElsewhere } = verifyValues(i)
  const texts: { where: string; text: string }[] = []
  const out = await openPdf(bytes)
  try {
    for (let n = 1; n <= out.doc.numPages; n++) {
      const p = await out.doc.getPage(n)
      const tc = await p.getTextContent()
      texts.push({ where: `page ${n}`, text: tc.items.map((it) => ('str' in it ? it.str : '')).join(' ') })
      const ann = (await p.getAnnotations()) as { contentsObj?: { str?: string }; fieldValue?: unknown }[]
      for (const a of ann) texts.push({ where: `page ${n} (annotation)`, text: `${a.contentsObj?.str ?? ''} ${typeof a.fieldValue === 'string' ? a.fieldValue : ''}` })
    }
  } finally { await out.close() }
  const survivors = dedupe(findSurvivors(texts, check))
  const leftovers = (await inspectPdf(bytes)).map((e) => e.label)
  const removed = (await inspectPdf(i.file.bytes)).map((e) => e.label)
  const count = accepted(i.matches).length + accepted(i.boxes).length
  return { ok: !survivors.length && !leftovers.length, name: outputName(i.file.name, 'redacted'), mime: 'application/pdf', bytes, survivors, leftovers, removed, count, summary: verifiedSummary(count, doc.numPages, removed, keptElsewhere.length) }
}

function dedupe(s: Survivor[]): Survivor[] {
  const seen = new Set<string>()
  return s.filter((x) => { const k = `${normalise(x.value)}|${x.where}`; if (seen.has(k)) return false; seen.add(k); return true })
}

/** Save bytes as a download (an object URL on a temporary link; nothing leaves the browser). */
export function download(name: string, bytes: Uint8Array | string, mime: string) {
  const blob = new Blob([typeof bytes === 'string' ? bytes : bytes.slice()], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
