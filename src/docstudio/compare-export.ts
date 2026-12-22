/**
 * Compare versions, exports (handoff §6): a Word file with real tracked changes (w:ins and w:del, so the
 * recipient can accept or reject each one in Word), a marked-up PDF, and an HTML report. All built in the
 * browser from the comparison; nothing is uploaded.
 */
import JSZip from 'jszip'
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib'
import { summaryLine, type Change, type Comparison, type ViewPara } from './compare'
import { safeText } from './workbench'

export const EXPORT_AUTHOR = 'Document Studio comparison'
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
/** XML 1.0 can't carry most control characters; Word refuses a file that has them. */
const xmlText = (s: string) => esc(s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''))
const baseName = (n: string) => n.replace(/\.[^.]+$/, '') || 'document'
export const exportName = (c: Comparison, ext: string) => `${baseName(c.a.name)}-vs-${baseName(c.b.name)}-redline.${ext}`

/* ---------- Word with tracked changes ---------- */

/**
 * "of [-of-]," would leave "of ," once accepted: a change followed by a full stop or comma takes the space
 * before it, so either version reads cleanly.
 */
export function tidy(segs: ViewPara['segs']): ViewPara['segs'] {
  const out: ViewPara['segs'] = segs.map((x) => ({ ...x }))
  const closes = (t: string) => /^[.,;:!?)\]}%’”]/.test(t)
  for (let i = 1; i < out.length; i++) {
    const prev = out[i - 1]
    if (out[i].kind === 'same' || prev.kind !== 'same' || !/\s$/.test(prev.text)) continue
    let k = i
    while (out[k] && out[k].kind !== 'same') k++
    const cluster = out.slice(i, k), after = out[k]?.text ?? ''
    const first = (kind: 'del' | 'ins') => cluster.find((x) => x.kind === kind)
    const aClose = closes(first('del')?.text ?? after), bClose = closes(first('ins')?.text ?? after)
    if (!aClose && !bClose) continue
    const sp = prev.text.match(/\s+$/)![0]
    prev.text = prev.text.slice(0, -sp.length)
    // The space stays only in the version that has a word next.
    for (const [kind, close] of [['del', aClose], ['ins', bClose]] as const) {
      if (close) continue
      const f = first(kind)
      if (f) f.text = sp + f.text
      else out.splice(i, 0, { kind, text: sp, change: cluster[0].change })
    }
    i = k
  }
  return out.filter((x) => x.text)
}

const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'

/**
 * The redline as a .docx whose differences are Word revisions: accept all and you get the revised text, reject
 * all and you get the original (as text: Compare reads text, so formatting isn't carried over). A paragraph
 * deleted or inserted whole also has its paragraph mark tracked, so accepting or rejecting removes it cleanly.
 */
export async function redlineDocx(c: Comparison, date = new Date()): Promise<Uint8Array> {
  let id = 1
  const when = date.toISOString().replace(/\.\d{3}Z$/, 'Z')
  const attrs = () => `w:id="${id++}" w:author="${EXPORT_AUTHOR}" w:date="${when}"`
  const run = (t: string) => `<w:r><w:t xml:space="preserve">${xmlText(t)}</w:t></w:r>`
  // Each row ends in a paragraph mark. A mark where the original has no paragraph break is an inserted mark, and
  // one where the revised version has none is a deleted mark, so rejecting or accepting joins the rows back up.
  const rows = c.redline
  const nextOf = (k: 'aSpan' | 'bSpan', from: number) => { for (let r = from; r < rows.length; r++) { const s = rows[r][k]; if (s) return s[0] } return undefined }
  let lastA: number | undefined, lastB: number | undefined
  const marks = rows.map((p, r) => {
    if (p.aSpan) lastA = p.aSpan[1]
    if (p.bSpan) lastB = p.bSpan[1]
    const nA = nextOf('aSpan', r + 1), nB = nextOf('bSpan', r + 1)
    if (!p.bSpan || (nB !== undefined && nB === lastB)) return 'del'
    if (!p.aSpan || (nA !== undefined && nA === lastA)) return 'ins'
    return ''
  })
  // Joining two rows back up needs the space the other version had between them, tracked the other way round:
  // a deleted space where the original's text is joined (an inserted mark), an inserted one for the revised text.
  const tidied = new Map(rows.map((p) => [p, tidy(p.segs)]))
  const textOf = (p: ViewPara, side: 'a' | 'b') => tidied.get(p)!.filter((x) => x.kind === 'same' || x.kind === (side === 'a' ? 'del' : 'ins')).map((x) => x.text).join('')
  const joinSpace = (r: number) => {
    const m = marks[r], side = m === 'ins' ? 'a' : 'b', k = m === 'ins' ? 'aSpan' : 'bSpan'
    if (!m || !rows[r][k]) return ''
    const next = rows.slice(r + 1).find((x) => x[k])
    if (!next || /\s$/.test(textOf(rows[r], side)) || /^\s/.test(textOf(next, side))) return ''
    // Whether that version has a space here: its paragraph's text after what the rows so far have shown of it.
    const para = rows[r][k]![1], full = (side === 'a' ? c.a : c.b).paragraphs[para]
    const shown = rows.slice(0, r + 1).filter((x) => x[k]?.[0] === para && x[k]?.[1] === para).map((x) => textOf(x, side)).join('')
    // Matched on everything but spaces, which the rows may place differently.
    const want = shown.replace(/\s+/g, '')
    let at = 0, got = ''
    while (at < full.length && got.length < want.length) { if (!/\s/.test(full[at])) got += full[at]; at++ }
    const space = got === want ? /^\s/.test(full.slice(at)) : !/^[.,;:!?)\]}%’”]/.test(textOf(next, side))
    if (!space) return ''
    return m === 'ins' ? `<w:del ${attrs()}><w:r><w:delText xml:space="preserve"> </w:delText></w:r></w:del>` : `<w:ins ${attrs()}>${run(' ')}</w:ins>`
  }
  // A row that the other version joins to a next row starting with a full stop or comma: its trailing space
  // belongs only to the version that keeps the break.
  const segsOf = rows.map((p, r) => {
    const segs = tidied.get(p)!.map((x) => ({ ...x })), m = marks[r]
    if (!m) return segs
    const k = m === 'del' ? 'bSpan' : 'aSpan', side = m === 'del' ? 'b' : 'a', other = m === 'del' ? 'del' : 'ins'
    const next = rows.slice(r + 1).find((x) => x[k])
    if (!next || !/^[.,;:!?)\]}%’”]/.test(textOf(next, side).trimStart())) return segs
    let i = segs.length - 1
    while (i >= 0 && segs[i].kind === other) i--
    const last = segs[i]
    if (!last || last.kind !== 'same' || !/\s$/.test(last.text)) return segs
    const sp = last.text.match(/\s+$/)![0]
    last.text = last.text.slice(0, -sp.length)
    segs.splice(i + 1, 0, { kind: other, text: sp })
    return segs.filter((x) => x.text)
  })
  const para = (p: ViewPara, r: number) => {
    const mark = marks[r] ? `<w:pPr><w:rPr><w:${marks[r]} ${attrs()}/></w:rPr></w:pPr>` : ''
    const body = segsOf[r].map((s) => s.kind === 'same' ? run(s.text)
      : s.kind === 'ins' ? `<w:ins ${attrs()}>${run(s.text)}</w:ins>`
        : `<w:del ${attrs()}><w:r><w:delText xml:space="preserve">${xmlText(s.text)}</w:delText></w:r></w:del>`).join('')
    return `<w:p>${mark}${body}${joinSpace(r)}</w:p>`
  }
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="${W_NS}"><w:body>${rows.map(para).join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`
  const z = new JSZip()
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>')
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>')
  z.file('word/document.xml', doc)
  z.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/></Relationships>')
  z.file('word/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="${W_NS}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`)
  // trackRevisions: further edits by the recipient are tracked too.
  z.file('word/settings.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="${W_NS}"><w:trackRevisions/></w:settings>`)
  z.file('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xmlText(`Changes from ${c.a.name} to ${c.b.name}`)}</dc:title><dc:creator>${EXPORT_AUTHOR}</dc:creator></cp:coreProperties>`)
  // Folder entries in the ZIP can stop a cloud editor opening the file.
  for (const n of Object.keys(z.files)) if (z.files[n].dir) delete z.files[n]
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
}

/* ---------- Marked-up PDF ---------- */

const A4 = { w: 595.28, h: 841.89 }
const M = 50
const GREEN = rgb(0.08, 0.5, 0.24), RED = rgb(0.72, 0.11, 0.11), AMBER = rgb(0.7, 0.4, 0.02), INK = rgb(0.1, 0.1, 0.12), MUTED = rgb(0.38, 0.4, 0.45)

type Piece = { text: string; kind: 'same' | 'ins' | 'del'; num: boolean }
/** What wraps as one: "year" and the full stop after it, even when only one of them changed. */
type Word = Piece[]

class Writer {
  page!: PDFPage
  y = 0
  constructor(private pdf: PDFDocument, private font: PDFFont, private bold: PDFFont) { this.newPage() }
  newPage() { this.page = this.pdf.addPage([A4.w, A4.h]); this.y = A4.h - M }
  need(h: number) { if (this.y - h < M + 20) this.newPage() }
  line(text: string, size = 10, opts: { bold?: boolean; color?: ReturnType<typeof rgb> } = {}) {
    const f = opts.bold ? this.bold : this.font
    for (const l of this.wrap(safeText(f, text), f, size)) { this.need(size * 1.5); this.page.drawText(l, { x: M, y: this.y - size, size, font: f, color: opts.color ?? INK }); this.y -= size * 1.45 }
  }
  wrap(text: string, f: PDFFont, size: number): string[] {
    const out: string[] = []; let cur = ''
    for (const w of text.split(/\s+/)) { const t = cur ? `${cur} ${w}` : w; if (f.widthOfTextAtSize(t, size) > A4.w - 2 * M && cur) { out.push(cur); cur = w } else cur = t }
    if (cur) out.push(cur)
    return out
  }
  /** One paragraph of marked-up words: inserted green and underlined, deleted red and struck through, numbers boxed amber. */
  marked(words: Word[], size = 10.5, bar?: 'ins' | 'del') {
    const lh = size * 1.55, space = this.font.widthOfTextAtSize(' ', size)
    let x = M, first = true
    const top = this.y
    this.need(lh)
    for (const w of words) {
      const pieces = w.map((p) => ({ ...p, text: safeText(this.font, p.text) }))
      const width = pieces.reduce((n, p) => n + this.font.widthOfTextAtSize(p.text, size) + 3, 0)
      if (!first && x + width > A4.w - M) { x = M; this.y -= lh; this.need(lh) }
      const base = this.y - size
      let before: Piece['kind'] | null = null
      for (const p of pieces) {
        if (before && before !== p.kind && before !== 'same' && p.kind !== 'same') x += 3 // "must|shall": a gap between the two halves
        before = p.kind
        const pw = this.font.widthOfTextAtSize(p.text, size)
        const color = p.kind === 'ins' ? GREEN : p.kind === 'del' ? RED : INK
        this.page.drawText(p.text, { x, y: base, size, font: this.font, color })
        if (p.kind === 'ins') this.page.drawLine({ start: { x, y: base - 1.5 }, end: { x: x + pw, y: base - 1.5 }, thickness: 0.9, color: GREEN })
        if (p.kind === 'del') this.page.drawLine({ start: { x, y: base + size * 0.32 }, end: { x: x + pw, y: base + size * 0.32 }, thickness: 0.9, color: RED })
        if (p.num && p.kind !== 'same') this.page.drawRectangle({ x: x - 1, y: base - 3, width: pw + 2, height: size + 4, borderColor: AMBER, borderWidth: 0.9 })
        x += pw
      }
      x += space; first = false
    }
    this.y -= lh
    if (bar) this.page.drawLine({ start: { x: M - 8, y: Math.min(top, this.y + lh) }, end: { x: M - 8, y: this.y + lh * 0.35 }, thickness: 2, color: bar === 'ins' ? GREEN : RED })
    this.y -= size * 0.5
  }
}

function wordsOf(p: ViewPara, numbers: Set<number>): Word[] {
  const out: Word[] = []
  let open = false // whether the next piece continues the last word (no space between)
  for (const seg of p.segs) {
    const num = seg.change !== undefined && numbers.has(seg.change)
    for (const part of seg.text.split(/(\s+)/)) {
      if (!part) continue
      if (/^\s+$/.test(part)) { open = false; continue }
      const piece: Piece = { text: part, kind: seg.kind, num }
      if (open && out.length) out[out.length - 1].push(piece); else out.push([piece])
      open = true
    }
  }
  return out
}

export async function markedUpPdf(c: Comparison): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  pdf.setTitle(`Changes from ${c.a.name} to ${c.b.name}`)
  pdf.setCreator(EXPORT_AUTHOR); pdf.setProducer(EXPORT_AUTHOR)
  const font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const w = new Writer(pdf, font, bold)
  const numbers = new Set(c.changes.filter((x) => x.kind === 'number' || x.kind === 'date').map((x) => x.id))
  w.line('Comparison', 16, { bold: true })
  w.line(`Original: ${c.a.name}`, 10, { color: MUTED })
  w.line(`Revised: ${c.b.name}`, 10, { color: MUTED })
  w.line(`${summaryLine(c.summary)}.`, 11, { bold: true })
  w.y -= 4
  w.marked([[{ text: 'Key:', kind: 'same', num: false }], [{ text: 'inserted', kind: 'ins', num: false }], [{ text: 'deleted', kind: 'del', num: false }], [{ text: 'number or date', kind: 'ins', num: true }]], 9)
  w.y -= 6
  for (const p of c.redline) w.marked(wordsOf(p, numbers), 10.5, p.deleted ? 'del' : p.inserted ? 'ins' : undefined)
  // Page numbers and a footer on every page.
  const pages = pdf.getPages()
  pages.forEach((pg, i) => {
    const t = safeText(font, `Made with Document Studio: compares text only. Page ${i + 1} of ${pages.length}`)
    pg.drawText(t, { x: M, y: M - 18, size: 8, font, color: MUTED })
  })
  return pdf.save()
}

/* ---------- HTML report ---------- */

const KIND: Record<Change['kind'], string> = { insertion: 'Inserted', deletion: 'Deleted', replacement: 'Changed', number: 'Number changed', date: 'Date changed', moved: 'Moved' }

/** A self-contained HTML report (no scripts, no external files): summary, every change, and the redline. */
export function htmlReport(c: Comparison, date = new Date()): string {
  const numbers = new Set(c.changes.filter((x) => x.kind === 'number' || x.kind === 'date').map((x) => x.id))
  const seg = (s: ViewPara['segs'][number]) => s.kind === 'same' ? esc(s.text)
    : `<${s.kind}${s.change !== undefined && numbers.has(s.change) ? ' class="num"' : ''}>${esc(s.text)}</${s.kind}>`
  const rows = c.changes.map((x, i) => `<tr><td>${i + 1}</td><td>${x.kind === 'moved' ? (x.before ? 'Moved from' : 'Moved to') : KIND[x.kind]}</td><td>${x.before ? `<del>${esc(x.before)}</del>` : ''}</td><td>${x.after ? `<ins>${esc(x.after)}</ins>` : ''}</td></tr>`).join('\n')
  const notes = [...new Set([...(c.a.notes ?? []), ...(c.b.notes ?? [])])]
  return `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(`Changes from ${c.a.name} to ${c.b.name}`)}</title>
<style>
body{font:15px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;color:#16181d;background:#fff;max-width:900px;margin:32px auto;padding:0 20px}
h1{font-size:24px;margin:0 0 4px}h2{font-size:18px;margin:28px 0 8px}.muted{color:#555d6b}
ins{text-decoration:underline;text-decoration-thickness:2px;background:#d7f5e1;color:#14532d}
del{text-decoration:line-through;background:#fbe0e0;color:#7f1d1d}
del+ins{margin-left:3px}
.num{outline:2px solid #b45309}table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid #e2e5ea;padding:6px 8px;text-align:left;vertical-align:top}
.p{margin:0 0 10px}.p.whole-del{border-left:3px solid #b91c1c;padding-left:8px}.p.whole-ins{border-left:3px solid #15803d;padding-left:8px}
@media print{body{margin:0}}
</style></head><body>
<h1>Changes from ${esc(c.a.name)} to ${esc(c.b.name)}</h1>
<p class="muted">Made with Document Studio on ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. Text compared word by word; layout, spacing and line breaks ignored${c.options.ignoreNumbering ? ', typed list numbering ignored' : ''}${c.options.ignoreCase ? ', capitals ignored' : ''}.</p>
<p><b>${esc(summaryLine(c.summary))}.</b> ${c.summary.wordsA.toLocaleString('en-GB')} words in the original, ${c.summary.wordsB.toLocaleString('en-GB')} in the revised version.</p>
${notes.length ? `<ul>${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
<p class="muted">Key: <ins>inserted</ins> <del>deleted</del> <ins class="num">number or date</ins></p>
<h2>Changes</h2>
${c.changes.length ? `<table><thead><tr><th>#</th><th>What</th><th>Before</th><th>After</th></tr></thead><tbody>\n${rows}\n</tbody></table>` : '<p>No differences in the text.</p>'}
<h2>Redline</h2>
${c.redline.map((p) => `<p class="p${p.deleted ? ' whole-del' : ''}${p.inserted ? ' whole-ins' : ''}">${p.segs.map(seg).join('')}</p>`).join('\n')}
</body></html>
`
}
