/**
 * Clean before sharing (handoff §3), for images and PDFs: remove what a file carries besides what it shows, without
 * re-encoding where possible. Word, Excel and PowerPoint cleaning live in `office/`. Pure: runs in tests.
 */
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRef, PDFStream, type PDFObject } from 'pdf-lib'

/* ---------- images: lossless ---------- */

/** The EXIF orientation (1–8) of a JPEG, or 1. Removing EXIF from a rotated photo would show it turned. */
export function jpegOrientation(bytes: Uint8Array): number {
  for (const seg of jpegSegments(bytes)) {
    if (seg.marker !== 0xe1 || ascii(seg.body, 0, 4) !== 'Exif') continue
    const t = seg.body.subarray(6)
    const le = t[0] === 0x49
    const u16 = (o: number) => (le ? t[o] | (t[o + 1] << 8) : (t[o] << 8) | t[o + 1])
    const u32 = (o: number) => (le ? (t[o] | (t[o + 1] << 8) | (t[o + 2] << 16) | (t[o + 3] << 24)) >>> 0 : ((t[o] << 24) | (t[o + 1] << 16) | (t[o + 2] << 8) | t[o + 3]) >>> 0)
    const ifd = u32(4)
    const n = ifd + 2 <= t.length ? u16(ifd) : 0
    for (let k = 0; k < n && ifd + 2 + k * 12 + 10 <= t.length; k++) if (u16(ifd + 2 + k * 12) === 0x0112) return u16(ifd + 2 + k * 12 + 8) || 1
  }
  return 1
}

type Seg = { marker: number; start: number; end: number; body: Uint8Array }

function jpegSegments(b: Uint8Array): Seg[] {
  const out: Seg[] = []
  if (b[0] !== 0xff || b[1] !== 0xd8) return out
  let i = 2
  while (i + 4 <= b.length && b[i] === 0xff) {
    const marker = b[i + 1]
    if (marker === 0xda || marker === 0xd9) break
    const len = (b[i + 2] << 8) | b[i + 3]
    out.push({ marker, start: i, end: i + 2 + len, body: b.subarray(i + 4, i + 2 + len) })
    i += 2 + len
  }
  return out
}

const concat = (parts: Uint8Array[]) => { const n = parts.reduce((a, p) => a + p.length, 0); const o = new Uint8Array(n); let at = 0; for (const p of parts) { o.set(p, at); at += p.length } return o }

/**
 * Remove EXIF (camera details, location), XMP, IPTC and comments from a JPEG, PNG or WebP, keeping the picture
 * byte for byte and its colour profile. Returns null for a rotated JPEG (orientation ≠ 1), which needs redrawing.
 */
export function stripImageMetadata(bytes: Uint8Array): Uint8Array | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    if (jpegOrientation(bytes) !== 1) return null
    const segs = jpegSegments(bytes)
    if (!segs.length) return bytes
    // Keep JFIF (APP0), the colour profile (APP2) and Adobe's colour flag (APP14); drop every other APPn and comments.
    const keep = segs.filter((s) => !((s.marker >= 0xe1 && s.marker <= 0xef && s.marker !== 0xe2 && s.marker !== 0xee) || s.marker === 0xfe))
    const last = segs[segs.length - 1].end
    return concat([bytes.subarray(0, 2), ...keep.map((s) => bytes.subarray(s.start, s.end)), bytes.subarray(last)])
  }
  if (bytes[0] === 0x89 && bytes[1] === 0x50) {
    const parts = [bytes.subarray(0, 8)]
    for (let i = 8; i + 12 <= bytes.length;) {
      const len = ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0
      const type = ascii(bytes, i + 4, 4)
      if (!['tEXt', 'iTXt', 'zTXt', 'eXIf', 'tIME'].includes(type)) parts.push(bytes.subarray(i, i + 12 + len))
      i += 12 + len
    }
    return concat(parts)
  }
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    const parts: Uint8Array[] = []
    for (let i = 12; i + 8 <= bytes.length;) {
      const type = ascii(bytes, i, 4)
      const size = (bytes[i + 4] | (bytes[i + 5] << 8) | (bytes[i + 6] << 16) | (bytes[i + 7] << 24)) >>> 0
      const chunk = bytes.slice(i, i + 8 + size + (size & 1))
      if (type === 'VP8X') chunk[8] &= ~(0x04 | 0x08) // clear the XMP and EXIF flags
      if (type !== 'EXIF' && type !== 'XMP ') parts.push(chunk)
      i += 8 + size + (size & 1)
    }
    const body = concat(parts)
    const head = new Uint8Array(12)
    head.set(bytes.subarray(0, 12))
    const n = body.length + 4
    head[4] = n & 255; head[5] = (n >> 8) & 255; head[6] = (n >> 16) & 255; head[7] = (n >> 24) & 255
    return concat([head, body])
  }
  return bytes
}

/* ---------- PDF: in place ---------- */

export type PdfCleanOptions = { properties: boolean; annotations: boolean; form: boolean; attachments: boolean; javascript: boolean; bookmarks: boolean }
export const PDF_CLEAN_DEFAULT: PdfCleanOptions = { properties: true, annotations: true, form: true, attachments: true, javascript: true, bookmarks: false }

/**
 * Clean a PDF without changing its pages: document properties and XMP; comments and other annotations (links kept);
 * form fields flattened into the page; attachments; JavaScript and open actions; optionally bookmarks.
 */
export async function cleanPdf(bytes: Uint8Array, o: PdfCleanOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false })
  const cat = doc.catalog
  const ctx = doc.context
  if (o.form && cat.has(PDFName.of('AcroForm'))) {
    try { doc.getForm().flatten() } catch { /* a form pdf-lib can't flatten: its fields go with the annotations */ }
    cat.delete(PDFName.of('AcroForm'))
  }
  for (const page of doc.getPages()) {
    const annots = page.node.lookup(PDFName.of('Annots'))
    if (annots instanceof PDFArray) {
      const keep = PDFArray.withContext(ctx)
      for (let i = 0; i < annots.size(); i++) {
        const d = annots.lookup(i)
        const sub = d instanceof PDFDict ? d.lookup(PDFName.of('Subtype')) : undefined
        const drop = (o.annotations && sub !== PDFName.of('Link') && sub !== PDFName.of('Widget')) || (o.form && sub === PDFName.of('Widget')) || (o.attachments && sub === PDFName.of('FileAttachment')) || (o.javascript && sub === PDFName.of('Link') && d instanceof PDFDict && isJsAction(d.lookup(PDFName.of('A'))))
        if (!drop) keep.push(annots.get(i))
      }
      if (keep.size()) page.node.set(PDFName.of('Annots'), keep)
      else page.node.delete(PDFName.of('Annots'))
    }
    if (o.javascript) page.node.delete(PDFName.of('AA'))
    if (o.properties) { page.node.delete(PDFName.of('Metadata')); page.node.delete(PDFName.of('PieceInfo')) }
  }
  const names = cat.lookup(PDFName.of('Names'))
  if (names instanceof PDFDict) {
    if (o.attachments) names.delete(PDFName.of('EmbeddedFiles'))
    if (o.javascript) names.delete(PDFName.of('JavaScript'))
  }
  if (o.javascript) { cat.delete(PDFName.of('OpenAction')); cat.delete(PDFName.of('AA')) }
  if (o.bookmarks) cat.delete(PDFName.of('Outlines'))
  if (o.properties) {
    cat.delete(PDFName.of('Metadata'))
    cat.delete(PDFName.of('PieceInfo'))
    delete (ctx.trailerInfo as { Info?: unknown }).Info
  }
  pruneUnreachable(doc)
  return doc.save({ useObjectStreams: true, updateFieldAppearances: false })
}

/**
 * pdf-lib writes every object it holds, used or not, so a removed attachment or property dictionary would still be
 * in the file. Delete every object the document no longer reaches from its catalog (and properties, if kept).
 */
export function pruneUnreachable(doc: PDFDocument) {
  const ctx = doc.context
  const seen = new Set<string>()
  const visit = (o: PDFObject | undefined) => {
    if (!o) return
    if (o instanceof PDFRef) {
      const k = o.toString()
      if (seen.has(k)) return
      seen.add(k)
      visit(ctx.lookup(o))
    } else if (o instanceof PDFDict) {
      for (const [, v] of o.entries()) visit(v)
    } else if (o instanceof PDFArray) {
      for (let i = 0; i < o.size(); i++) visit(o.get(i))
    } else if (o instanceof PDFStream) {
      visit(o.dict)
    }
  }
  visit(ctx.trailerInfo.Root as PDFObject)
  visit(ctx.trailerInfo.Info as PDFObject | undefined)
  for (const [ref] of ctx.enumerateIndirectObjects()) if (!seen.has(ref.toString())) ctx.delete(ref)
}

function isJsAction(a: unknown): boolean {
  return a instanceof PDFDict && a.lookup(PDFName.of('S')) === PDFName.of('JavaScript')
}

function ascii(b: Uint8Array, at: number, n: number): string {
  let s = ''
  for (let i = at; i < at + n && i < b.length; i++) s += String.fromCharCode(b[i])
  return s
}
