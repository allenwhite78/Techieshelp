/**
 * What a file carries besides what's on its pages (handoff §2.4–2.5, §3): PDF metadata, annotations, form fields,
 * attachments, JavaScript, bookmarks and layers; image EXIF, GPS and XMP; PNG text chunks. Used to say what was
 * removed, and to check that an output carries none of it. Pure functions; no network.
 */
import { PDFArray, PDFDict, PDFDocument, PDFName } from 'pdf-lib'

export type Extra = { id: string; label: string; count: number }

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** The extras in a PDF. An empty list means nothing beyond the page content. */
export async function inspectPdf(bytes: Uint8Array): Promise<Extra[]> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true, throwOnInvalidObject: false })
  const ctx = doc.context
  const out: Extra[] = []
  const add = (id: string, count: number, label: string) => { if (count > 0) out.push({ id, count, label }) }

  const info = ctx.lookup(ctx.trailerInfo.Info)
  const infoKeys = info instanceof PDFDict ? info.keys().length : 0
  add('info', infoKeys, `document properties (${plural(infoKeys, 'field')})`)

  const cat = doc.catalog
  add('xmp', cat.has(PDFName.of('Metadata')) ? 1 : 0, 'XMP metadata')

  let annots = 0
  let links = 0
  for (const page of doc.getPages()) {
    const a = page.node.lookup(PDFName.of('Annots'))
    if (a instanceof PDFArray) {
      for (let i = 0; i < a.size(); i++) {
        const d = a.lookup(i)
        const sub = d instanceof PDFDict ? d.lookup(PDFName.of('Subtype')) : undefined
        if (sub === PDFName.of('Link')) links++
        // Form fields' boxes are annotations too; they're counted as form fields.
        else if (sub !== PDFName.of('Widget')) annots++
      }
    }
  }
  add('annotations', annots, plural(annots, 'annotation or comment', 'annotations and comments'))
  add('links', links, plural(links, 'link'))

  // getForm() would add an empty form to a file without one, so look first.
  let fields = 0
  if (cat.has(PDFName.of('AcroForm'))) {
    try { fields = doc.getForm().getFields().length } catch { fields = 0 }
    fields = Math.max(1, fields)
  }
  add('form', fields, plural(fields, 'form field'))

  const names = cat.lookup(PDFName.of('Names'))
  const files = names instanceof PDFDict ? countNameTree(names.lookup(PDFName.of('EmbeddedFiles'))) : 0
  add('attachments', files, plural(files, 'attachment'))

  const js = (names instanceof PDFDict && names.has(PDFName.of('JavaScript')) ? 1 : 0) + (cat.has(PDFName.of('OpenAction')) || cat.has(PDFName.of('AA')) ? 1 : 0)
  add('javascript', js, 'JavaScript or open actions')

  add('outlines', cat.has(PDFName.of('Outlines')) ? 1 : 0, 'bookmarks')
  add('layers', cat.has(PDFName.of('OCProperties')) ? 1 : 0, 'hidden layers (optional content)')
  return out
}

function countNameTree(node: unknown, depth = 0): number {
  if (!(node instanceof PDFDict) || depth > 20) return 0
  let n = 0
  const names = node.lookup(PDFName.of('Names'))
  if (names instanceof PDFArray) n += Math.floor(names.size() / 2)
  const kids = node.lookup(PDFName.of('Kids'))
  if (kids instanceof PDFArray) for (let i = 0; i < kids.size(); i++) n += countNameTree(kids.lookup(i), depth + 1)
  return n
}

/* ---------- images ---------- */

/** Metadata in a PNG, JPEG or WebP: EXIF (and whether it has a GPS block), XMP, IPTC, comments, PNG text chunks. */
export function inspectImage(bytes: Uint8Array): Extra[] {
  const out: Extra[] = []
  const add = (id: string, label: string) => { if (!out.some((o) => o.id === id)) out.push({ id, label, count: 1 }) }
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50
  const isWebp = ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP'
  if (isJpeg) {
    let i = 2
    while (i + 4 <= bytes.length && bytes[i] === 0xff) {
      const marker = bytes[i + 1]
      if (marker === 0xda || marker === 0xd9) break
      const len = (bytes[i + 2] << 8) | bytes[i + 3]
      const body = bytes.subarray(i + 4, i + 2 + len)
      if (marker === 0xe1 && ascii(body, 0, 4) === 'Exif') { add('exif', 'camera details (EXIF)'); if (exifHasGps(body.subarray(6))) add('gps', 'photo location (GPS)') }
      if (marker === 0xe1 && ascii(body, 0, 28).startsWith('http://ns.adobe.com/xap/1.0/')) add('xmp', 'XMP metadata')
      if (marker === 0xed) add('iptc', 'IPTC metadata')
      if (marker === 0xfe) add('comment', 'a comment')
      i += 2 + len
    }
  } else if (isPng) {
    for (const c of pngChunks(bytes)) {
      if (c.type === 'eXIf') { add('exif', 'camera details (EXIF)'); if (exifHasGps(c.data)) add('gps', 'photo location (GPS)') }
      if (c.type === 'tEXt' || c.type === 'iTXt' || c.type === 'zTXt') add(ascii(c.data, 0, 17) === 'XML:com.adobe.xmp' ? 'xmp' : 'text', ascii(c.data, 0, 17) === 'XML:com.adobe.xmp' ? 'XMP metadata' : 'text notes')
    }
  } else if (isWebp) {
    for (let i = 12; i + 8 <= bytes.length;) {
      const type = ascii(bytes, i, 4)
      const size = bytes[i + 4] | (bytes[i + 5] << 8) | (bytes[i + 6] << 16) | (bytes[i + 7] << 24)
      const data = bytes.subarray(i + 8, i + 8 + size)
      if (type === 'EXIF') { add('exif', 'camera details (EXIF)'); if (exifHasGps(ascii(data, 0, 4) === 'Exif' ? data.subarray(6) : data)) add('gps', 'photo location (GPS)') }
      if (type === 'XMP ') add('xmp', 'XMP metadata')
      i += 8 + size + (size & 1)
    }
  }
  return out
}

export function pngChunks(bytes: Uint8Array): { type: string; data: Uint8Array }[] {
  const out: { type: string; data: Uint8Array }[] = []
  for (let i = 8; i + 12 <= bytes.length;) {
    const len = ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0
    out.push({ type: ascii(bytes, i + 4, 4), data: bytes.subarray(i + 8, i + 8 + len) })
    i += 12 + len
  }
  return out
}

/** Whether a TIFF-format EXIF block's first directory points to a GPS directory (tag 0x8825). */
export function exifHasGps(tiff: Uint8Array): boolean {
  if (tiff.length < 8) return false
  const le = tiff[0] === 0x49
  const u16 = (o: number) => (le ? tiff[o] | (tiff[o + 1] << 8) : (tiff[o] << 8) | tiff[o + 1])
  const u32 = (o: number) => (le ? (tiff[o] | (tiff[o + 1] << 8) | (tiff[o + 2] << 16) | (tiff[o + 3] << 24)) >>> 0 : ((tiff[o] << 24) | (tiff[o + 1] << 16) | (tiff[o + 2] << 8) | tiff[o + 3]) >>> 0)
  const ifd = u32(4)
  if (ifd + 2 > tiff.length) return false
  const n = u16(ifd)
  for (let k = 0; k < n && ifd + 2 + k * 12 + 12 <= tiff.length; k++) if (u16(ifd + 2 + k * 12) === 0x8825) return true
  return false
}

function ascii(b: Uint8Array, at: number, n: number): string {
  let s = ''
  for (let i = at; i < at + n && i < b.length; i++) s += String.fromCharCode(b[i])
  return s
}
