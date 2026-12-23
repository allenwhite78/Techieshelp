/**
 * Mail merge's own layouts (handoff §10): a letter, a certificate, sheets of address labels and email drafts, for
 * readers without a Word template. Letters and certificates are written as a Word template with placeholders and go
 * through the same engine as the reader's own (./word); the PDF is laid out here to match. Pure.
 */
import JSZip from 'jszip'
import { PDFDocument, rgb, StandardFonts, type PDFFont } from 'pdf-lib'
import { wrap } from '../howto'
import { escapeXml } from '../office/xml'
import { PLACEHOLDER, type RowValues } from './fields'

export type Letter = { from: string; to: string; date: string; body: string }
export type Certificate = { heading: string; before: string; name: string; after: string; foot: string }
export type LabelText = { text: string }
export type Email = { to: string; subject: string; body: string }

/* ---------- starting text, from the columns there are ---------- */

const ph = (c: string) => `{{${c}}}`
/** The name and address lines for a set of columns, one line each, first and last name together. */
export function addressBlock(columns: string[]): string {
  const find = (re: RegExp) => columns.find((c) => re.test(c.trim()))
  const first = find(/^(first|fore|given)[ _-]?names?$/i), last = find(/^(surname|(last|family)[ _-]?name)$/i)
  const name = first || last ? [first, last].filter(Boolean).map((c) => ph(c!)).join(' ') : ph(find(/^(full[ _-]?)?name$|^(recipient|contact|customer|company)([ _-]?name)?$/i) ?? columns[0] ?? 'Name')
  const lines = columns.filter((c) => /^(address|addr|street)/i.test(c.trim()) && !/e-?mail/i.test(c))
  for (const re of [/^(town|city|post[ _-]?town)/i, /^(county|region|state)$/i, /^(post[ _-]?code|zip)/i, /^country$/i]) { const c = find(re); if (c) lines.push(c) }
  return [name, ...lines.map(ph)].join('\n')
}
const greeting = (columns: string[]) => ph(columns.find((c) => /^(first|fore|given)[ _-]?names?$/i.test(c.trim())) ?? columns.find((c) => /name/i.test(c)) ?? columns[0] ?? 'Name')
const today = (d: Date) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(d)

export const startLetter = (c: string[], now = new Date()): Letter => ({ from: 'Your name or company\n1 Example Street\nTown\nAB1 2CD', to: addressBlock(c), date: today(now), body: `Dear ${greeting(c)},\n\nWrite your letter here.\n\nYours sincerely,\n\n\n\nYour name` })
export const startCertificate = (c: string[], now = new Date()): Certificate => ({ heading: 'Certificate of completion', before: 'This is to certify that', name: addressBlock(c).split('\n')[0], after: 'has completed the course', foot: today(now) })
export const startEmail = (c: string[]): Email => ({ to: c.find((x) => /e-?mail/i.test(x)) ? ph(c.find((x) => /e-?mail/i.test(x))!) : '', subject: '', body: `Hello ${greeting(c)},\n\nWrite your message here.\n\nKind regards,\nYour name` })

/* ---------- filling plain text ---------- */

const names = (s: string) => [...s.matchAll(PLACEHOLDER)].map((m) => m[1].trim())
/** Fill the placeholders in some text. A line with only empty ones goes, when asked, as in a Word template. */
export function fillText(text: string, v: RowValues, dropLines: boolean): string {
  return text.split(/\r?\n/).filter((line) => {
    const f = names(line)
    return !(dropLines && f.length && /^[\s,;.·|–-]*$/.test(line.replace(PLACEHOLDER, '')) && f.every((x) => v(x)?.trim() === ''))
  }).map((line) => line.replace(PLACEHOLDER, (all, n: string) => v(n.trim()) ?? all)).join('\n')
}

/* ---------- what the PDF's built-in font can draw ---------- */

let drawable: Promise<Set<number>> | null = null
/** The PDF's built-in font covers western European letters only: these are the characters it has. */
export function pdfCharacters(): Promise<Set<number>> {
  drawable ??= PDFDocument.create().then(async (d) => new Set((await d.embedFont(StandardFonts.Helvetica)).getCharacterSet()))
  return drawable
}
/** Characters in some text that the PDF can't show, once each. */
export const cannotDraw = (text: string, chars: Set<number>) => [...new Set(text.replace(/[\r\n\t]/g, ''))].filter((c) => !chars.has(c.codePointAt(0)!))

/* ---------- Word files ---------- */

const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
const MM = 72 / 25.4
const tw = (mm: number) => Math.round(mm * MM * 20)
const esc = (s: string) => escapeXml(s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, ''))
const p = (text: string, o: { ppr?: string; size?: number; bold?: boolean } = {}) => `<w:p>${o.ppr ? `<w:pPr>${o.ppr}</w:pPr>` : ''}${text ? `<w:r>${o.bold || o.size ? `<w:rPr>${o.bold ? '<w:b/>' : ''}${o.size ? `<w:sz w:val="${Math.round(o.size * 2)}"/>` : ''}</w:rPr>` : ''}<w:t xml:space="preserve">${esc(text.replace(/\t/g, ' '))}</w:t></w:r>` : ''}</w:p>`

async function pack(body: string, title: string): Promise<Uint8Array> {
  const zip = new JSZip()
  const add = (f: string, x: string) => zip.file(f, X + x, { createFolders: false })
  add('[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>')
  add('_rels/.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>')
  add('docProps/core.xml', `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(title)}</dc:title></cp:coreProperties>`)
  add('word/_rels/document.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="styles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>')
  add('word/styles.xml', `<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="22"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>`)
  add('word/document.xml', `<w:document ${W}><w:body>${body}</w:body></w:document>`)
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
}
const gap = (mm: number) => `<w:p><w:pPr><w:spacing w:line="${tw(mm)}" w:lineRule="exact"/></w:pPr></w:p>`

export function letterDocx(l: Letter): Promise<Uint8Array> {
  const lines = (t: string, ppr?: string) => t.split(/\r?\n/).map((x) => p(x, { ppr })).join('')
  return pack(`${lines(l.from, '<w:jc w:val="right"/>')}${gap(8)}${lines(l.to)}${gap(8)}${lines(l.date)}${gap(8)}${lines(l.body)}<w:sectPr><w:pgSz w:w="${tw(210)}" w:h="${tw(297)}"/><w:pgMar w:top="${tw(20)}" w:right="${tw(22)}" w:bottom="${tw(20)}" w:left="${tw(22)}" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>`, 'Letter')
}
export function certificateDocx(c: Certificate): Promise<Uint8Array> {
  const line = (t: string, size: number, before: number, bold = false) => t.split(/\r?\n/).map((x, i) => p(x, { size, bold, ppr: `<w:spacing w:before="${i ? 0 : tw(before)}"/><w:jc w:val="center"/>` })).join('')
  const side = (s: string) => `<w:${s} w:val="double" w:sz="12" w:space="24" w:color="1F4E5F"/>`
  return pack(`${line(c.heading, 34, 28, true)}${line(c.before, 16, 14)}${line(c.name, 30, 10, true)}${line(c.after, 16, 10)}${line(c.foot, 13, 22)}<w:sectPr><w:pgSz w:w="${tw(297)}" w:h="${tw(210)}" w:orient="landscape"/><w:pgMar w:top="${tw(20)}" w:right="${tw(25)}" w:bottom="${tw(15)}" w:left="${tw(25)}" w:header="708" w:footer="708" w:gutter="0"/><w:pgBorders w:offsetFrom="page">${['top', 'left', 'bottom', 'right'].map(side).join('')}</w:pgBorders></w:sectPr>`, 'Certificate')
}

/* ---------- PDFs ---------- */

async function pdf(title: string) {
  const doc = await PDFDocument.create({ updateMetadata: false })
  doc.setTitle(title, { showInWindowTitleBar: true }); doc.setLanguage('en-GB')
  return { doc, regular: await doc.embedFont(StandardFonts.Helvetica), bold: await doc.embedFont(StandardFonts.HelveticaBold) }
}
const A4 = [210 * MM, 297 * MM] as const

export async function letterPdf(l: Letter, rows: RowValues[], dropLines: boolean): Promise<Uint8Array> {
  const { doc, regular } = await pdf('Letter')
  const [W4, H4] = A4, x = 22 * MM, width = W4 - 2 * x, low = 20 * MM, size = 11, step = size * 1.32
  for (const v of rows) {
    let page = doc.addPage([W4, H4]), y = H4 - 20 * MM
    const put = (t: string, right = false) => {
      for (const s of wrap(regular, t, size, width)) {
        if (y - step < low) { page = doc.addPage([W4, H4]); y = H4 - 20 * MM }
        if (s) page.drawText(s, { x: right ? W4 - x - regular.widthOfTextAtSize(s, size) : x, y: y - size, size, font: regular })
        y -= step
      }
    }
    for (const [text, right] of [[l.from, true], [l.to, false], [l.date, false], [l.body, false]] as const) { put(fillText(text, v, dropLines), right); y -= 8 * MM }
  }
  return doc.save({ useObjectStreams: true })
}

export async function certificatePdf(c: Certificate, rows: RowValues[], dropLines: boolean): Promise<Uint8Array> {
  const { doc, regular, bold } = await pdf('Certificate')
  const [H, WL] = A4, width = WL - 50 * MM, colour = rgb(0x1f / 255, 0x4e / 255, 0x5f / 255)
  for (const v of rows) {
    const page = doc.addPage([WL, H])
    for (const [inset, thick] of [[9, 1.5], [10.6, 0.75]]) page.drawRectangle({ x: inset * MM, y: inset * MM, width: WL - 2 * inset * MM, height: H - 2 * inset * MM, borderColor: colour, borderWidth: thick })
    const parts = ([[c.heading, 34, 0, bold], [c.before, 16, 14, regular], [c.name, 30, 10, bold], [c.after, 16, 10, regular], [c.foot, 13, 22, regular]] as const).map(([t, size, before, font]) => {
      const text = fillText(t, v, dropLines)
      // A long name gets smaller before it wraps.
      const widest = Math.max(1, ...text.split('\n').map((s) => font.widthOfTextAtSize(wrap(font, s, 1, 1e6).join(' '), 1)))
      const s = Math.max(size * 0.6, Math.min(size, width / widest))
      return { lines: text.trim() ? wrap(font, text, s, width) : [], size: s, before: before * MM, font }
    })
    let k = 1
    const tall = (f: number) => parts.reduce((a, b) => a + b.before * f + b.lines.length * b.size * f * 1.3, 0)
    while (tall(k) > H - 40 * MM && k > 0.4) k -= 0.05
    let y = (H + tall(k)) / 2
    for (const b of parts) {
      y -= b.before * k
      for (const s of b.lines) { const z = b.size * k; if (s) page.drawText(s, { x: (WL - b.font.widthOfTextAtSize(s, z)) / 2, y: y - z, size: z, font: b.font }); y -= z * 1.3 }
    }
  }
  return doc.save({ useObjectStreams: true })
}

/* ---------- labels ---------- */

/** A sheet of labels in millimetres. `px` and `py` are from the edge of one label to the same edge of the next. */
export type Layout = { across: number; down: number; w: number; h: number; left: number; top: number; px: number; py: number }
/** Common A4 sheets, by how many labels they hold. Each adds up to a full A4 page (tested). */
export const LAYOUTS: Record<string, Layout> = {
  8: { across: 2, down: 4, w: 99.06, h: 67.73, left: 4.67, top: 13.04, px: 101.6, py: 67.73 },
  10: { across: 2, down: 5, w: 99.06, h: 57, left: 4.67, top: 6, px: 101.6, py: 57 },
  14: { across: 2, down: 7, w: 99.06, h: 38.1, left: 4.67, top: 15.15, px: 101.6, py: 38.1 },
  18: { across: 3, down: 6, w: 63.5, h: 46.56, left: 7.21, top: 8.82, px: 66.04, py: 46.56 },
  21: { across: 3, down: 7, w: 63.5, h: 38.1, left: 7.2, top: 15.15, px: 66.04, py: 38.1 },
  24: { across: 3, down: 8, w: 64, h: 33.86, left: 6.46, top: 13.06, px: 66.54, py: 33.86 },
  65: { across: 5, down: 13, w: 38.1, h: 21.17, left: 4.67, top: 10.9, px: 40.64, py: 21.17 },
}
/** What's wrong with a sheet's measurements, or null. */
export function layoutProblem(l: Layout): string | null {
  if (Object.values(l).some((n) => !Number.isFinite(n) || n < 0) || ![l.across, l.down].every((n) => Number.isInteger(n) && n >= 1 && n <= 30)) return 'Fill in every measurement with a number.'
  if (l.w < 10 || l.h < 8) return 'Labels need to be at least 10 mm wide and 8 mm tall.'
  if ((l.across > 1 && l.px < l.w - 0.01) || (l.down > 1 && l.py < l.h - 0.01)) return 'The labels overlap: the distance from one label to the next can’t be less than the label itself.'
  if (l.left + (l.across - 1) * l.px + l.w > 210.6 || l.top + (l.down - 1) * l.py + l.h > 297.6) return 'These labels don’t fit on an A4 sheet (210 × 297 mm).'
  return null
}

export type LabelOptions = { layout: Layout; size: number; centre: boolean; /** First label to use, counting across then down, from 1. */ start: number; /** Printer adjustment in mm: right and down. */ dx: number; dy: number; outlines: boolean }
const MIN_SIZE = 6
const pad = (l: Layout) => (Math.min(l.w, l.h) < 25 ? 1.5 : 3)

/** The largest size, up to the one chosen, at which every line fits its label; null when even 6 pt is too big. */
export function labelSize(lines: string[], l: Layout, size: number, width: (t: string) => number): number | null {
  const w = (l.w - 2 * pad(l)) * MM, h = (l.h - 2 * pad(l)) * MM
  const s = Math.min(size, w / Math.max(0.001, ...lines.map(width)), h / (Math.max(1, lines.length) * 1.2))
  return s >= MIN_SIZE ? Math.floor(s * 2) / 2 : null
}
/** Text widths at 1 pt in the PDF's font, which Arial matches, so Word labels fit too. Other letters count as wide. */
export async function measurer(): Promise<(t: string) => number> {
  const font: PDFFont = (await pdf('')).regular, chars = await pdfCharacters()
  return (t) => font.widthOfTextAtSize([...t].map((c) => (chars.has(c.codePointAt(0)!) ? c : 'W')).join(''), 1)
}
export const labelLines = (text: string, v: RowValues) => fillText(text, v, true).replace(/\t/g, ' ').split('\n').map((x) => x.trimEnd())
export const sheetsFor = (labels: number, o: Pick<LabelOptions, 'layout' | 'start'>) => Math.ceil((labels + o.start - 1) / (o.layout.across * o.layout.down))

export async function labelsPdf(text: string, rows: RowValues[], o: LabelOptions): Promise<Uint8Array> {
  const { doc, regular } = await pdf('Labels')
  const width = await measurer(), l = o.layout, each = l.across * l.down
  const pages = Array.from({ length: sheetsFor(rows.length, o) }, () => doc.addPage([A4[0], A4[1]]))
  // Outlines cover the whole sheet, so a test on plain paper can be held against the labels.
  if (o.outlines) for (const page of pages) for (let i = 0; i < each; i++) page.drawRectangle({ x: (l.left + o.dx + (i % l.across) * l.px) * MM, y: A4[1] - (l.top + o.dy + Math.floor(i / l.across) * l.py + l.h) * MM, width: l.w * MM, height: l.h * MM, borderWidth: 0.4, borderColor: rgb(0.6, 0.6, 0.6) })
  for (const [k, v] of rows.entries()) {
    const at = k + o.start - 1, page = pages[Math.floor(at / each)], i = at % each
    const lines = labelLines(text, v), size = labelSize(lines, l, o.size, width) ?? MIN_SIZE, step = size * 1.2
    const x = (l.left + o.dx + (i % l.across) * l.px) * MM, mid = A4[1] - (l.top + o.dy + Math.floor(i / l.across) * l.py + l.h / 2) * MM
    let y = mid + (lines.length * step) / 2
    for (const s of lines) {
      const t = wrap(regular, s, size, 1e6)[0]
      if (t) page.drawText(t, { x: o.centre ? x + (l.w * MM - regular.widthOfTextAtSize(t, size)) / 2 : x + pad(l) * MM, y: y - size * 0.95, size, font: regular })
      y -= step
    }
  }
  return doc.save({ useObjectStreams: true })
}

/** The same sheet as a Word table with exact row heights, for names the PDF can't write. */
export async function labelsDocx(text: string, rows: RowValues[], o: LabelOptions): Promise<Uint8Array> {
  const width = await measurer(), l = o.layout, each = l.across * l.down
  const between = l.across > 1 ? l.px - l.w : 0, below = l.down > 1 ? l.py - l.h : 0
  const cols = Array.from({ length: l.across }, (_, i) => (i && between > 0.05 ? [between, l.w] : [l.w])).flat()
  const line = o.outlines ? '<w:tcBorders><w:top w:val="single" w:sz="4" w:color="999999"/><w:left w:val="single" w:sz="4" w:color="999999"/><w:bottom w:val="single" w:sz="4" w:color="999999"/><w:right w:val="single" w:sz="4" w:color="999999"/></w:tcBorders>' : ''
  const cell = (w: number, inner: string, label: boolean) => `<w:tc><w:tcPr><w:tcW w:w="${tw(w)}" w:type="dxa"/>${label ? line : ''}<w:vAlign w:val="center"/></w:tcPr>${inner || '<w:p/>'}</w:tc>`
  const row = (h: number, cells: string) => `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${tw(h)}" w:hRule="exact"/></w:trPr>${cells}</w:tr>`
  const out: string[] = []
  const total = sheetsFor(rows.length, o) * each
  for (let r = 0; r * l.across < total; r++) {
    if (r % l.down && below > 0.05) out.push(row(below, cols.map((w) => cell(w, '', false)).join('')))
    let cells = ''
    for (let c = 0; c < l.across; c++) {
      if (c && between > 0.05) cells += cell(between, '', false)
      const v = rows[r * l.across + c - (o.start - 1)]
      const lines = v ? labelLines(text, v) : [], size = labelSize(lines, l, o.size, width) ?? MIN_SIZE
      cells += cell(l.w, lines.map((t) => p(t, { size, ppr: `<w:spacing w:line="${Math.round(size * 1.2 * 20)}" w:lineRule="exact"/><w:ind w:left="${tw(pad(l))}" w:right="${tw(pad(l))}"/>${o.centre ? '<w:jc w:val="center"/>' : ''}` })).join(''), true)
    }
    out.push(row(l.h, cells))
  }
  const top = Math.max(0, l.top + o.dy), left = Math.max(0, l.left + o.dx)
  // A little less than what's left, so rounding never pushes a sheet's last row over; too little for another row.
  const bottom = Math.max(0, 297 - top - (l.down - 1) * l.py - l.h - 1.5)
  const table = `<w:tbl><w:tblPr><w:tblW w:w="${cols.reduce((a, b) => a + tw(b), 0)}" w:type="dxa"/><w:tblInd w:w="0" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map((w) => `<w:gridCol w:w="${tw(w)}"/>`).join('')}</w:tblGrid>${out.join('')}</w:tbl>`
  return pack(`${table}<w:p><w:pPr><w:spacing w:line="20" w:lineRule="exact"/></w:pPr></w:p><w:sectPr><w:pgSz w:w="${tw(210)}" w:h="${tw(297)}"/><w:pgMar w:top="${tw(top)}" w:right="0" w:bottom="${tw(bottom)}" w:left="${tw(left)}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`, 'Labels')
}

/* ---------- email drafts ---------- */

const ADDRESS = /^[^\s@<>()",;:\\[\]]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i
/** The addresses in a value ("a@x.com; Jo <b@x.com>"), and whether every one of them looks right. */
export function addresses(v: string): { list: string[]; ok: boolean } {
  const list = v.split(/[;,\n]/).map((s) => (/<([^<>]+)>\s*$/.exec(s)?.[1] ?? s).replace(/^\s*mailto:/i, '').trim()).filter(Boolean)
  // Addresses with letters outside plain English ones need special mail servers, so they're worth a look.
  return { list, ok: list.length > 0 && list.every((a) => ADDRESS.test(a) && /^[\x21-\x7e]+$/.test(a)) }
}
const b64 = (bytes: Uint8Array) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s) }
const utf8 = (s: string) => new TextEncoder().encode(s)
const body64 = (s: string) => b64(utf8(s.replace(/\r?\n/g, '\r\n'))).replace(/.{76}(?=.)/g, '$&\r\n')
/** A header value as RFC 2047 encoded words of at most 75 characters when it isn't short, plain ASCII. */
function headerText(s: string): string {
  const one = s.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim()
  if (/^[\x20-\x7e]{0,66}$/.test(one) && !one.includes('=?')) return one
  const words: string[] = []
  let part = ''
  for (const ch of one) { if (utf8(part + ch).length > 45) { words.push(part); part = ch } else part += ch }
  words.push(part)
  return words.map((w) => `=?UTF-8?B?${b64(utf8(w))}?=`).join('\r\n ')
}

/**
 * One draft as an .eml file. X-Unsent asks the mail program to open it ready to send: Outlook and Thunderbird do. The
 * same words go in as plain text and simple HTML, because some versions of the new Outlook lost plain-text ones.
 */
export function eml(e: Email, v: RowValues, dropLines: boolean): Uint8Array {
  const to = addresses(fillText(e.to, v, false)).list.filter((a) => ADDRESS.test(a) && /^[\x21-\x7e]+$/.test(a))
  const text = fillText(e.body, v, dropLines)
  const html = `<html><body><div style="font-family:Calibri,Arial,sans-serif;font-size:11pt">${text.split('\n').map((l) => (l ? `<div>${escapeXml(l)}</div>` : '<div><br></div>')).join('')}</div></body></html>`
  const mark = 'techies-help-draft-part'
  const part = (type: string, s: string) => [`--${mark}`, `Content-Type: ${type}; charset=utf-8`, 'Content-Transfer-Encoding: base64', '', body64(s)]
  return utf8(['X-Unsent: 1', ...(to.length ? [`To: ${to.join(',\r\n ')}`] : []), `Subject: ${headerText(fillText(e.subject, v, false))}`, 'MIME-Version: 1.0', `Content-Type: multipart/alternative; boundary="${mark}"`, '', ...part('text/plain', text), ...part('text/html', html), `--${mark}--`, ''].join('\r\n'))
}
