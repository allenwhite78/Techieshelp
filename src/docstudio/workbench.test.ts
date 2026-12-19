import { describe, expect, it } from 'vitest'
import { degrees, PDFDocument, StandardFonts } from 'pdf-lib'
import {
  choosePages, compressLossless, fillStamp, imagesToPdf, merge, organise, pageSizes, parseRanges, readOutline,
  readProperties, setOutline, setProperties, split, stamp, watermark,
} from './workbench'

/** A PDF whose pages say "Page 1", "Page 2"… so the order can be read back. */
async function numbered(n: number, o: { rotate?: number; title?: string; size?: [number, number] } = {}): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 1; i <= n; i++) {
    const p = doc.addPage(o.size ?? [595, 842])
    p.drawText(`Page ${i}`, { x: 60, y: 700, size: 24, font })
    if (o.rotate) p.setRotation(degrees(o.rotate))
  }
  if (o.title) doc.setTitle(o.title)
  return doc.save()
}

async function texts(bytes: Uint8Array): Promise<string[]> {
  const lib = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const task = lib.getDocument({ data: bytes.slice(), verbosity: 0 })
  const doc = await task.promise
  const out: string[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const tc = await (await doc.getPage(i)).getTextContent()
    out.push(tc.items.map((t) => ('str' in t ? t.str : '')).join(' ').replace(/\s+/g, ' ').trim())
  }
  await task.destroy()
  return out
}

/** A 2 × 1 red PNG. */
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAEElEQVR4nGP4z8DAwMDAAAAN/wH/5kYTqAAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))

describe('page ranges', () => {
  it('reads groups, open ends and reversed ranges', () => {
    expect(parseRanges('1-3, 5, 8-', 10)).toEqual([[0, 1, 2], [4], [7, 8, 9]])
    expect(parseRanges('-2;4–3', 5)).toEqual([[0, 1], [3, 2]])
  })
  it('says what is wrong', () => {
    expect(() => parseRanges('2-12', 10)).toThrow(/10 pages/)
    expect(() => parseRanges('two', 10)).toThrow(/isn’t a page/)
    expect(() => parseRanges(' , ', 10)).toThrow(/Type the pages/)
    expect(() => parseRanges('0', 10)).toThrow(/start at 1/)
  })
  it('chooses pages', () => {
    expect(choosePages({ kind: 'odd' }, 5)).toEqual([0, 2, 4])
    expect(choosePages({ kind: 'even' }, 5)).toEqual([1, 3])
    expect(choosePages({ kind: 'ranges', spec: '3, 1-2, 2' }, 5)).toEqual([0, 1, 2])
  })
})

describe('organise', () => {
  it('reorders, rotates, duplicates, inserts blanks and takes pages from two files', async () => {
    const a = await numbered(3, { title: 'Board pack' }), b = await numbered(2)
    const out = await organise([a, b], [
      { src: 0, page: 2, rotate: 0 }, { src: 0, page: 0, rotate: 90 }, { blank: true, width: 595, height: 842 },
      { src: 1, page: 1, rotate: 0 }, { src: 0, page: 2, rotate: 0 },
    ])
    expect(await texts(out)).toEqual(['Page 3', 'Page 1', '', 'Page 2', 'Page 3'])
    const sizes = await pageSizes(out)
    expect(sizes[1]).toEqual({ width: 842, height: 595, rotate: 90 })
    expect((await readProperties(out)).title).toBe('Board pack')
  })
  it('adds a rotation to the page’s own', async () => {
    const out = await organise([await numbered(1, { rotate: 270 })], [{ src: 0, page: 0, rotate: 180 }])
    expect((await pageSizes(out))[0].rotate).toBe(90)
  })
  it('refuses to make an empty PDF', async () => {
    await expect(organise([await numbered(1)], [])).rejects.toThrow(/at least one/)
  })
})

describe('bookmarks, merge and split', () => {
  it('merges PDFs and pictures with a bookmark per file', async () => {
    const out = await merge([
      { name: 'Contract.pdf', kind: 'pdf', bytes: await numbered(2) },
      { name: 'Signed page.png', kind: 'png', bytes: PNG },
      { name: 'Annex A.pdf', kind: 'pdf', bytes: await numbered(1) },
    ], { bookmarks: true, images: { pageSize: 'A4', marginMm: 10, autoOrient: true } })
    expect(await texts(out)).toEqual(['Page 1', 'Page 2', '', 'Page 1'])
    expect(await readOutline(out)).toEqual([{ title: 'Contract', page: 0 }, { title: 'Signed page', page: 2 }, { title: 'Annex A', page: 3 }])
    // The picture is wider than tall, so its page turned to landscape.
    expect((await pageSizes(out))[2].width).toBeGreaterThan((await pageSizes(out))[2].height)
  })
  it('needs two files to merge', async () => {
    await expect(merge([{ name: 'a.pdf', kind: 'pdf', bytes: await numbered(1) }], { bookmarks: false, images: { pageSize: 'A4', marginMm: 0, autoOrient: false } })).rejects.toThrow(/two files/)
  })
  it('splits by ranges, every N pages and at bookmarks', async () => {
    const src = await numbered(7)
    const byRange = await split(src, { kind: 'ranges', spec: '1-2, 6-' })
    expect(byRange.map((p) => p.label)).toEqual(['pages 1-2', 'pages 6-7'])
    expect(await texts(byRange[1].bytes)).toEqual(['Page 6', 'Page 7'])
    const every = await split(src, { kind: 'every', n: 3 })
    expect(every.map((p) => p.pages.length)).toEqual([3, 3, 1])

    const doc = await PDFDocument.load(src)
    setOutline(doc, [{ title: 'Intro', page: 1 }, { title: 'Findings', page: 4, children: [{ title: 'Detail', page: 5 }] }])
    const marked = await doc.save()
    expect(await readOutline(marked)).toEqual([{ title: 'Intro', page: 1 }, { title: 'Findings', page: 4 }])
    const atMarks = await split(marked, { kind: 'bookmarks' })
    expect(atMarks.map((p) => [p.label, p.pages])).toEqual([['before the first bookmark', [0]], ['Intro', [1, 2, 3]], ['Findings', [4, 5, 6]]])
    await expect(split(src, { kind: 'bookmarks' })).rejects.toThrow(/no bookmarks/)
  })
  it('splits by size, every page in exactly one part', async () => {
    const src = await numbered(20)
    const one = (await split(src, { kind: 'every', n: 1 }))[0].bytes.length
    const parts = await split(src, { kind: 'size', mb: (one * 4.5) / 1048576 })
    expect(parts.length).toBeGreaterThan(1)
    expect(parts.flatMap((p) => p.pages)).toEqual(Array.from({ length: 20 }, (_, i) => i))
    for (const p of parts) expect(p.bytes.length).toBeLessThanOrEqual(one * 4.5)
  })
})

describe('stamps and watermarks', () => {
  it('fills the placeholders', () => {
    expect(fillStamp('Page {page} of {PAGES} · {file} · {date}', { page: 2, pages: 9, file: 'pack.pdf', date: '19 Dec 2026' })).toBe('Page 2 of 9 · pack.pdf · 19 Dec 2026')
  })
  it('numbers pages, skipping a cover, on rotated pages too', async () => {
    const doc = await PDFDocument.load(await numbered(4))
    doc.getPage(2).setRotation(degrees(90))
    const out = await stamp(await doc.save(), { lines: [{ spot: 'bottom-right', text: 'Page {page} of {pages}' }, { spot: 'top-left', text: 'Contoso – {file}' }], size: 9, start: 1, skipFirst: true, marginMm: 10, file: 'pack.pdf', date: '' })
    const t = await texts(out)
    expect(t[0]).toBe('Page 1')
    expect(t[1]).toContain('Page 1 of 3')
    expect(t[3]).toContain('Page 3 of 3')
    expect(t[2]).toContain('Page 2 of 3')
    expect(t[1]).toContain('Contoso – pack.pdf')
  })
  it('draws characters the font lacks as ?', async () => {
    const out = await stamp(await numbered(1), { lines: [{ spot: 'bottom-center', text: 'Réf ✓ {page}' }], size: 10, start: 5, skipFirst: false, marginMm: 10, file: '', date: '' })
    expect((await texts(out))[0]).toContain('Réf ? 5')
  })
  it('watermarks chosen pages with text or a picture', async () => {
    const out = await watermark(await numbered(3), { text: 'DRAFT', opacity: 0.2, angle: 45, size: 0, pages: { kind: 'ranges', spec: '2' }, color: 'red' })
    const t = await texts(out)
    expect(t[0]).toBe('Page 1')
    expect(t[1]).toContain('DRAFT')
    const pic = await watermark(await numbered(1), { image: { name: 'logo.png', kind: 'png', bytes: PNG }, opacity: 0.3, angle: 0, size: 0, pages: { kind: 'all' }, color: 'grey' })
    expect(pic.length).toBeGreaterThan((await numbered(1)).length)
    await expect(watermark(await numbered(1), { text: ' ', opacity: 0.2, angle: 0, size: 0, pages: { kind: 'all' }, color: 'grey' })).rejects.toThrow(/Type the watermark/)
  })
})

describe('compress, properties and pictures', () => {
  it('drops unused objects losslessly, or keeps the original', async () => {
    const doc = await PDFDocument.load(await numbered(3))
    for (let i = 0; i < 200; i++) doc.context.register(doc.context.obj({ Junk: 'x'.repeat(200) }))
    const bloated = await doc.save({ useObjectStreams: false })
    const r = await compressLossless(bloated)
    expect(r.smaller).toBe(true)
    expect(r.bytes.length).toBeLessThan(bloated.length / 2)
    expect(await texts(r.bytes)).toEqual(['Page 1', 'Page 2', 'Page 3'])
    const again = await compressLossless(r.bytes)
    expect(again.bytes.length).toBeLessThanOrEqual(r.bytes.length)
  })
  it('sets and clears properties', async () => {
    const set = await setProperties(await numbered(1, { title: 'Old' }), { title: 'Q3 board pack', author: 'Fabrikam Finance', subject: '', keywords: 'board, Q3' })
    expect(await readProperties(set)).toEqual({ title: 'Q3 board pack', author: 'Fabrikam Finance', subject: '', keywords: 'board, Q3' })
    const cleared = await setProperties(set, { title: '', author: '', subject: '', keywords: '' })
    expect(await readProperties(cleared)).toEqual({ title: '', author: '', subject: '', keywords: '' })
  })
  it('makes one page per picture, sized to the picture or the page', async () => {
    const own = await imagesToPdf([{ name: 'a.png', kind: 'png', bytes: PNG }], { pageSize: 'image', marginMm: 0, autoOrient: false })
    expect(await pageSizes(own)).toEqual([{ width: 1.5, height: 0.75, rotate: 0 }])
    const letter = await imagesToPdf([{ name: 'a.png', kind: 'png', bytes: PNG }, { name: 'b.png', kind: 'png', bytes: PNG }], { pageSize: 'Letter', marginMm: 10, autoOrient: false })
    expect((await pageSizes(letter)).map((p) => p.width)).toEqual([612, 612])
    await expect(imagesToPdf([])).rejects.toThrow(/at least one/)
  })
})
