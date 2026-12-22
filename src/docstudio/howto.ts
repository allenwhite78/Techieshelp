/**
 * Screenshots into a step-by-step guide (handoff §8): a Word document or a PDF with a title, an introduction, and one
 * numbered step per picture with its caption. Pure: runs the same in the browser and in tests.
 */
import JSZip from 'jszip'
import { PDFDocument, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib'
import { escapeXml } from './office/xml'
import { PAGE_SIZES, safeText, type PageSizeName } from './workbench'

export type HowtoImage = { kind: 'png' | 'jpeg'; bytes: Uint8Array; width: number; height: number }
export type HowtoStep = { caption: string; image: HowtoImage }
export type Howto = { title: string; intro: string; steps: HowtoStep[]; pageSize: PageSizeName }

/** A picture's size on the page, in points: its own size at 96 dpi, or smaller to fit the space. */
export function fitImage(i: Pick<HowtoImage, 'width' | 'height'>, maxW: number, maxH: number) {
  const k = Math.min(1, maxW / (i.width * 0.75), maxH / (i.height * 0.75))
  return { w: i.width * 0.75 * k, h: i.height * 0.75 * k }
}
const need = (h: Howto) => { if (!h.steps.length) throw new Error('Add at least one screenshot.') }

/* ---------- Word ---------- */

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"'
const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const MARGIN = 56.7 // 2 cm
/** Characters XML can't hold at all (control characters a paste can bring). */
// eslint-disable-next-line no-control-regex
const clean = (s: string) => escapeXml(s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, ''))
const runs = (t: string) => t.split(/\r?\n/).map((l, i) => `${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${clean(l)}</w:t>`).join('')
const para = (t: string, style?: string) => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}<w:r>${runs(t)}</w:r></w:p>`

export async function howtoDocx(h: Howto): Promise<Uint8Array> {
  need(h)
  const [pw, ph] = PAGE_SIZES[h.pageSize]
  const zip = new JSZip()
  const body: string[] = [para(h.title.trim() || 'How-to guide', 'Title')]
  if (h.intro.trim()) body.push(para(h.intro.trim()))
  const rels: string[] = []
  h.steps.forEach((s, i) => {
    const n = i + 1
    const file = `image${n}.${s.image.kind === 'png' ? 'png' : 'jpeg'}`
    zip.file(`word/media/${file}`, s.image.bytes)
    rels.push(`<Relationship Id="img${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${file}"/>`)
    const { w, h: ih } = fitImage(s.image, pw - 2 * MARGIN, (ph - 2 * MARGIN) * 0.7)
    const cx = Math.round(w * 12700), cy = Math.round(ih * 12700)
    const caption = s.caption.trim()
    const alt = clean(caption || `Screenshot for step ${n}`).replace(/\r?\n/g, ' ')
    body.push(para(`Step ${n}`, 'Heading1'))
    // keepNext holds the caption on the same page as its picture.
    if (caption) body.push(`<w:p><w:pPr><w:keepNext/></w:pPr><w:r>${runs(caption)}</w:r></w:p>`)
    body.push(`<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Step ${n}" descr="${alt}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="${file}" descr="${alt}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:ln w="6350"><a:solidFill><a:srgbClr val="BFBFBF"/></a:solidFill></a:ln></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`)
  })
  const tw = (v: number) => Math.round(v * 20)
  const style = (id: string, name: string, size: number, more = '', ppr = '') => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr><w:b/><w:sz w:val="${size * 2}"/>${more}</w:rPr></w:style>`
  zip.file('[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`)
  zip.file('_rels/.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`)
  zip.file('docProps/core.xml', `${X}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${clean(h.title.trim() || 'How-to guide')}</dc:title></cp:coreProperties>`)
  zip.file('word/_rels/document.xml.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="styles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${rels.join('')}</Relationships>`)
  zip.file('word/styles.xml', `${X}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:sz w:val="22"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${style('Title', 'Title', 24, '', '<w:spacing w:after="200"/>')}${style('Heading1', 'heading 1', 14, '', '<w:keepNext/><w:spacing w:before="280" w:after="80"/><w:outlineLvl w:val="0"/>')}</w:styles>`)
  zip.file('word/document.xml', `${X}<w:document ${NS}><w:body>${body.join('')}<w:sectPr><w:pgSz w:w="${tw(pw)}" w:h="${tw(ph)}"/><w:pgMar w:top="${tw(MARGIN)}" w:right="${tw(MARGIN)}" w:bottom="${tw(MARGIN)}" w:left="${tw(MARGIN)}" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`)
  // Folder entries in the ZIP can stop a cloud editor opening the file.
  for (const n of Object.keys(zip.files)) if (zip.files[n].dir) delete zip.files[n]
  return new Uint8Array(await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }))
}

/* ---------- PDF ---------- */

/** Text broken into lines that fit a width; a word longer than the line is split. */
export function wrap(font: PDFFont, text: string, size: number, width: number): string[] {
  const out: string[] = []
  const w = (t: string) => font.widthOfTextAtSize(t, size)
  for (const p of text.split(/\r?\n/)) {
    let line = ''
    for (let word of safeText(font, p.replace(/\t/g, ' ')).split(' ')) {
      while (w(word) > width) {
        let n = word.length - 1
        while (n > 1 && w(word.slice(0, n)) > width) n--
        if (line) { out.push(line); line = '' }
        out.push(word.slice(0, n)); word = word.slice(n)
      }
      const next = line ? `${line} ${word}` : word
      if (line && w(next) > width) { out.push(line); line = word } else line = next
    }
    out.push(line)
  }
  return out
}

export async function howtoPdf(h: Howto): Promise<Uint8Array> {
  need(h)
  const doc = await PDFDocument.create({ updateMetadata: false })
  const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const title = h.title.trim() || 'How-to guide'
  doc.setTitle(title, { showInWindowTitleBar: true }); doc.setLanguage('en-GB')
  const [pw, ph] = PAGE_SIZES[h.pageSize]
  const width = pw - 2 * MARGIN, full = ph - 2 * MARGIN
  let page: PDFPage = doc.addPage([pw, ph])
  let y = ph - MARGIN
  const room = (n: number) => { if (y - n < MARGIN && y < ph - MARGIN) { page = doc.addPage([pw, ph]); y = ph - MARGIN } }
  const lines = (t: string, f: PDFFont, size: number, after: number) => {
    for (const l of wrap(f, t, size, width)) { room(size * 1.35); page.drawText(l, { x: MARGIN, y: y - size, size, font: f }); y -= size * 1.35 }
    y -= after
  }
  lines(title, bold, 22, 6)
  if (h.intro.trim()) lines(h.intro.trim(), font, 11, 6)
  for (const [i, s] of h.steps.entries()) {
    const img = s.image.kind === 'png' ? await doc.embedPng(s.image.bytes) : await doc.embedJpg(s.image.bytes)
    const caption = s.caption.trim() ? wrap(font, s.caption.trim(), 11, width) : []
    const head = 14 * 1.35 + 4 + caption.length * 11 * 1.35 + 6
    // Heading, caption and picture stay together; a very long caption leaves the picture what's left of a page.
    const box = fitImage(s.image, width, Math.max(full * 0.3, Math.min(full * 0.7, full - head)))
    room(Math.min(full, head + box.h + 16))
    lines(`Step ${i + 1}`, bold, 14, 4)
    if (caption.length) lines(s.caption.trim(), font, 11, 6)
    room(box.h)
    page.drawImage(img, { x: MARGIN, y: y - box.h, width: box.w, height: box.h })
    y -= box.h + 22
  }
  return doc.save({ useObjectStreams: true })
}
