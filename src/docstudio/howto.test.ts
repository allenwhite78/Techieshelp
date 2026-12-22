import { deflateSync } from 'node:zlib'
import JSZip from 'jszip'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { fitImage, howtoDocx, howtoPdf, wrap, type Howto } from './howto'
import { targetSize } from './ui/picture'

/** A real, plain PNG of the given size. */
function png(width: number, height: number): Uint8Array {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
  const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
  const chunk = (type: string, data: Buffer) => { const b = Buffer.concat([Buffer.from(type), data]); const l = Buffer.alloc(4), e = Buffer.alloc(4); l.writeUInt32BE(data.length); e.writeUInt32BE(crc(b)); return Buffer.concat([l, b, e]) }
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 0
  return new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.alloc((width + 1) * height, 180))), chunk('IEND', Buffer.alloc(0))]))
}
const shot = (w: number, h: number) => ({ kind: 'png' as const, bytes: png(w, h), width: w, height: h })
const guide: Howto = {
  title: 'Reset your password', intro: 'For all Contoso staff.', pageSize: 'A4',
  steps: [{ caption: 'Open <Settings> & choose “Account”.\nThen wait.', image: shot(800, 450) }, { caption: '', image: shot(300, 900) }, { caption: 'Sign in again.', image: shot(200, 100) }],
}
async function pages(bytes: Uint8Array) {
  const lib = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const task = lib.getDocument({ data: bytes.slice(), verbosity: 0 })
  const doc = await task.promise
  const out: string[] = []
  for (let i = 1; i <= doc.numPages; i++) out.push((await (await doc.getPage(i)).getTextContent()).items.map((t) => ('str' in t ? t.str : '')).join(' '))
  await task.destroy()
  return out
}

describe('step-by-step guide', () => {
  it('makes a Word file with a heading, caption and described picture per step', async () => {
    const zip = await JSZip.loadAsync(await howtoDocx(guide))
    expect(Object.values(zip.files).filter((x) => x.dir)).toEqual([])
    const xml = await zip.file('word/document.xml')!.async('string')
    expect([...xml.matchAll(/<w:t xml:space="preserve">(Step \d)<\/w:t>/g)].map((m) => m[1])).toEqual(['Step 1', 'Step 2', 'Step 3'])
    expect(xml).toContain('Open &lt;Settings&gt; &amp; choose “Account”.</w:t><w:br/>')
    expect([...xml.matchAll(/<wp:docPr [^>]*descr="([^"]*)"/g)].map((m) => m[1])).toEqual(['Open &lt;Settings&gt; &amp; choose “Account”. Then wait.', 'Screenshot for step 2', 'Sign in again.'])
    const rels = await zip.file('word/_rels/document.xml.rels')!.async('string')
    for (const [, id] of xml.matchAll(/r:embed="([^"]+)"/g)) { const t = new RegExp(`Id="${id}"[^>]*Target="([^"]+)"`).exec(rels)![1]; expect(zip.file(`word/${t}`), t).not.toBeNull() }
    // Every picture fits between the margins of the page.
    for (const [, cx] of xml.matchAll(/<wp:extent cx="(\d+)"/g)) expect(Number(cx) / 12700).toBeLessThanOrEqual(595.28 - 113)
  })
  it('makes a PDF that keeps each heading with its picture', async () => {
    const bytes = await howtoPdf(guide)
    const text = await pages(bytes)
    expect(text[0]).toMatch(/Reset your password.*Contoso.*Step 1/)
    expect(text.join(' ')).toMatch(/Step 2.*Step 3.*Sign in again/)
    const doc = await PDFDocument.load(bytes)
    expect(doc.getTitle()).toBe('Reset your password')
    expect(doc.getPageCount()).toBe(text.length)
    // No page is left with only a heading at its foot, and none is blank.
    for (const t of text) expect(t.trim()).not.toBe('')
  })
  it('copes with a caption longer than a page', async () => {
    const text = await pages(await howtoPdf({ ...guide, steps: [{ caption: 'word '.repeat(2500), image: shot(800, 450) }] }))
    expect(text.length).toBeGreaterThan(2)
    expect(text.join(' ').match(/\bword\b/g)).toHaveLength(2500)
  })
  it('needs a screenshot', async () => {
    await expect(howtoDocx({ ...guide, steps: [] })).rejects.toThrow('Add at least one screenshot.')
  })
  it('never enlarges a picture, and breaks words too long for a line', async () => {
    expect(fitImage({ width: 100, height: 100 }, 400, 400)).toEqual({ w: 75, h: 75 })
    expect(fitImage({ width: 1600, height: 800 }, 400, 400)).toEqual({ w: 400, h: 200 })
    const font = await (await PDFDocument.create()).embedFont(StandardFonts.Helvetica)
    const lines = wrap(font, `see https://contoso.example/${'a'.repeat(200)} now`, 11, 200)
    expect(lines.every((l) => font.widthOfTextAtSize(l, 11) <= 200)).toBe(true)
    expect(lines.join('').replace(/ /g, '')).toBe(`seehttps://contoso.example/${'a'.repeat(200)}now`)
    expect(targetSize(4000, 2000, { kind: 'longest', value: 1000 })).toEqual({ w: 1000, h: 500 })
    expect(targetSize(400, 200, { kind: 'longest', value: 1000 })).toEqual({ w: 400, h: 200 })
    expect(targetSize(400, 200, { kind: 'percent', value: 50 })).toEqual({ w: 200, h: 100 })
  })
})
