/**
 * File intake for Document Studio (handoff §1 file tray, §2.1 what goes in). Works out what a dropped file really
 * is from its bytes (not just its name), checks the release-1 limits, and gathers what the tray shows: pages,
 * sheets, image size. Runs in the browser and in tests; it never fetches anything.
 */
import JSZip from 'jszip'
import { PDFDocument, PDFName } from 'pdf-lib'
import { csvRows } from './preview'
import type { DocType, FileInfo, ViewKind } from './types'

/** Release 1 limits (handoff §2.1: start at 50 MB and 300 pages; shown on the page). */
export const LIMITS = { maxBytes: 50 * 1024 * 1024, maxPages: 300 } as const

export const TYPE_LABEL: Record<DocType, string> = {
  pdf: 'PDF', docx: 'Word', xlsx: 'Excel', pptx: 'PowerPoint', csv: 'CSV', png: 'PNG image', jpeg: 'JPEG image', webp: 'WebP image',
  text: 'Text', eml: 'Email (.eml)', json: 'JSON', markdown: 'Markdown',
}

export const VIEW_KIND: Record<DocType, ViewKind> = {
  pdf: 'pdf', png: 'image', jpeg: 'image', webp: 'image', docx: 'document', pptx: 'document', xlsx: 'table', csv: 'table',
  text: 'text', eml: 'text', json: 'text', markdown: 'text',
}

/** What the file picker accepts (the bytes are still checked). */
export const ACCEPT = '.pdf,.docx,.xlsx,.pptx,.csv,.png,.jpg,.jpeg,.webp,.txt,.log,.eml,.json,.md,.markdown'

/** Old and unsupported formats, with what to do instead (handoff §2.1). */
const UNSUPPORTED: Record<string, string> = {
  doc: 'Old Word files (.doc) aren’t supported. Open it in Word and save it as .docx or PDF first.',
  xls: 'Old Excel files (.xls) aren’t supported. Open it in Excel and save it as .xlsx or CSV first.',
  ppt: 'Old PowerPoint files (.ppt) aren’t supported. Open it in PowerPoint and save it as .pptx or PDF first.',
  msg: 'Outlook .msg files aren’t supported. In Outlook, use File › Save As and choose .eml, or save the email as a PDF.',
  heic: 'HEIC photos aren’t supported. Export the photo as JPEG or PNG first.',
}

export type IntakeResult =
  | { ok: true; type: DocType; info: FileInfo }
  | { ok: false; reason: string }

const ext = (name: string) => (/\.([a-z0-9]+)$/i.exec(name)?.[1] ?? '').toLowerCase()
const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v)
const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.subarray(from, Math.min(to, b.length)))

const TEXT_EXT: Record<string, DocType> = { txt: 'text', log: 'text', csv: 'csv', eml: 'eml', json: 'json', md: 'markdown', markdown: 'markdown' }

/** Plain UTF-8 or UTF-16 text with no NUL bytes in the first 64 KB (UTF-16 has NULs, so it's checked by BOM first). */
export function looksLikeText(b: Uint8Array): boolean {
  if (startsWith(b, [0xff, 0xfe]) || startsWith(b, [0xfe, 0xff])) return true
  const n = Math.min(b.length, 65536)
  for (let i = 0; i < n; i++) if (b[i] === 0) return false
  return true
}

/** Image size from the file header (PNG IHDR, JPEG SOFn, WebP VP8/VP8L/VP8X), without decoding the image. */
export function imageSize(type: 'png' | 'jpeg' | 'webp', b: Uint8Array): { width: number; height: number } | undefined {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength)
  try {
    if (type === 'png') return { width: dv.getUint32(16), height: dv.getUint32(20) }
    if (type === 'webp') {
      const chunk = ascii(b, 12, 16)
      if (chunk === 'VP8X') return { width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) }
      if (chunk === 'VP8L') { const v = dv.getUint32(21, true); return { width: (v & 0x3fff) + 1, height: ((v >> 14) & 0x3fff) + 1 } }
      if (chunk === 'VP8 ') return { width: dv.getUint16(26, true) & 0x3fff, height: dv.getUint16(28, true) & 0x3fff }
      return undefined
    }
    let i = 2
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue }
      const marker = b[i + 1]
      const len = dv.getUint16(i + 2)
      // SOF0–SOF15, except DHT (C4), JPG (C8) and DAC (CC), carry the frame size.
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: dv.getUint16(i + 5), width: dv.getUint16(i + 7) }
      i += 2 + len
    }
  } catch { /* a truncated header: size unknown */ }
  return undefined
}

/** Count the elements matching a tag in an XML string (enough for counts; no DOM needed). */
const countTag = (xml: string, re: RegExp) => (xml.match(re) ?? []).length

async function officeInfo(b: Uint8Array): Promise<IntakeResult> {
  let zip: JSZip
  try { zip = await JSZip.loadAsync(b) } catch { return { ok: false, reason: 'This file looks like a zip but couldn’t be opened. It may be damaged.' } }
  const has = (p: string) => zip.file(p) !== null
  if (has('word/document.xml')) {
    const xml = await zip.file('word/document.xml')!.async('string')
    const paragraphs = (xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) ?? []).filter((p) => /<w:t[ >]/.test(p)).length
    const notes: string[] = []
    if (/<w:del[ >]/.test(xml)) notes.push('Has tracked changes. Deleted text is still in the file until changes are accepted.')
    if (has('word/comments.xml')) notes.push('Has comments.')
    return { ok: true, type: 'docx', info: { paragraphs, notes } }
  }
  if (has('xl/workbook.xml')) {
    const wb = await zip.file('xl/workbook.xml')!.async('string')
    const sheets = countTag(wb, /<sheet[ >]/g)
    const hidden = countTag(wb, /<sheet[^>]*state="(hidden|veryHidden)"/g)
    const notes = hidden ? [`${hidden} hidden sheet${hidden === 1 ? '' : 's'}. Hidden sheets are still in the file.`] : []
    return { ok: true, type: 'xlsx', info: { sheets, notes } }
  }
  if (has('ppt/presentation.xml')) {
    const slides = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).length
    const notes = Object.keys(zip.files).some((f) => /^ppt\/notesSlides\//.test(f)) ? ['Has speaker notes.'] : []
    return { ok: true, type: 'pptx', info: { slides, notes } }
  }
  return { ok: false, reason: 'This zip isn’t a Word, Excel or PowerPoint file. Unzip it and add the files inside.' }
}

async function pdfInfo(b: Uint8Array): Promise<IntakeResult> {
  try {
    const doc = await PDFDocument.load(b, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: false })
    if (doc.isEncrypted) return { ok: false, reason: 'This PDF is password-protected or encrypted. Open it, save an unprotected copy, and add that instead.' }
    const pages = doc.getPageCount()
    if (pages > LIMITS.maxPages) return { ok: false, reason: `This PDF has ${pages} pages. Document Studio handles up to ${LIMITS.maxPages} pages per file for now; split it first.` }
    const notes: string[] = []
    if (doc.catalog.has(PDFName.of('AcroForm'))) notes.push('Has form fields.')
    const names = doc.catalog.lookup(PDFName.of('Names'))
    if (names && 'has' in names && (names as { has: (n: PDFName) => boolean }).has(PDFName.of('EmbeddedFiles'))) notes.push('Has attached files.')
    return { ok: true, type: 'pdf', info: { pages, notes } }
  } catch {
    return { ok: false, reason: 'This PDF couldn’t be read. It may be damaged; try printing it to a new PDF first.' }
  }
}

/**
 * Identify a dropped file and check it against release 1's limits. `name` is only a hint: the bytes decide, so a
 * renamed file is still read correctly and a disguised one is refused.
 */
export async function intake(name: string, bytes: Uint8Array): Promise<IntakeResult> {
  const e = ext(name)
  if (bytes.length === 0) return { ok: false, reason: 'This file is empty.' }
  if (bytes.length > LIMITS.maxBytes) return { ok: false, reason: `This file is ${(bytes.length / 1048576).toFixed(0)} MB. Document Studio handles files up to ${LIMITS.maxBytes / 1048576} MB for now.` }

  // Old Office files (OLE compound documents) share one signature; the extension says which.
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) return { ok: false, reason: UNSUPPORTED[e] ?? UNSUPPORTED.doc }
  if (UNSUPPORTED[e] && e !== 'doc' && e !== 'xls' && e !== 'ppt') return { ok: false, reason: UNSUPPORTED[e] }

  if (ascii(bytes, 0, 1024).includes('%PDF-')) return pdfInfo(bytes)
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) return officeInfo(bytes)

  const image: DocType | undefined = startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) ? 'png'
    : startsWith(bytes, [0xff, 0xd8, 0xff]) ? 'jpeg'
    : ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP' ? 'webp' : undefined
  if (image) {
    const size = imageSize(image as 'png' | 'jpeg' | 'webp', bytes)
    const notes = image === 'jpeg' && ascii(bytes, 0, 65536).includes('Exif') ? ['Has EXIF data, which may include the camera and location.'] : []
    return { ok: true, type: image, info: { ...size, notes } }
  }

  if (looksLikeText(bytes)) {
    const type = TEXT_EXT[e] ?? 'text'
    const text = decodeText(bytes)
    if (type === 'csv') return { ok: true, type, info: { rows: csvRows(text).rows.length, notes: [] } }
    return { ok: true, type, info: { lines: text.split(/\r\n|\r|\n/).length, notes: [] } }
  }
  return { ok: false, reason: 'Document Studio can’t read this kind of file. It reads PDF, Word, Excel, CSV, images (PNG, JPEG, WebP), text, logs, .eml emails, JSON and Markdown.' }
}

/** Text from bytes: UTF-8 (BOM removed) or UTF-16 with a BOM. Invalid bytes become U+FFFD, never an error. */
export function decodeText(b: Uint8Array): string {
  if (startsWith(b, [0xff, 0xfe])) return new TextDecoder('utf-16le').decode(b.subarray(2))
  if (startsWith(b, [0xfe, 0xff])) return new TextDecoder('utf-16be').decode(b.subarray(2))
  if (startsWith(b, [0xef, 0xbb, 0xbf])) return new TextDecoder('utf-8').decode(b.subarray(3))
  return new TextDecoder('utf-8').decode(b)
}
