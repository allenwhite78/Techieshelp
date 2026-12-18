/**
 * The hidden-text test pack (handoff §13.1), for PDFs, images and text: each fixture hides a value the way real
 * documents do, and after redaction the value must not be anywhere in the output. Runs the same pure pipeline the
 * studio uses (PDF.js reads, rules find, `pageRuns` and `buildPdf` rebuild, PDF.js reads back), with a blank page
 * image standing in for the browser's drawing step, which the browser check covers.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { PDFDocument, PDFName, PDFString, StandardFonts, rgb } from 'pdf-lib'
import { buildPdf, findSurvivors, logCsv, normalise, pad, pageRuns, valuesToVerify, verifiedSummary } from './apply'
import { detect } from './detect'
import { exifHasGps, inspectImage, inspectPdf, pngChunks } from './inspect'
import { DEFAULT_RULES } from './rules'
import { pdfPageData, pdfRects, unitsFor, type PageGeometry, type PdfAnnotation, type PdfTextItem, type TextUnit } from './units'
import { pngFixture } from './fixtures'

// No network while redacting (handoff §0.2): any request fails the pack.
beforeAll(() => {
  vi.stubGlobal('fetch', () => { throw new Error('network request during redaction') })
  vi.stubGlobal('XMLHttpRequest', function () { throw new Error('network request during redaction') })
})
afterAll(() => { vi.unstubAllGlobals() })

/** A 1×1 JPEG: the page image's stand-in (the browser draws the real one). */
const JPEG = Uint8Array.from(atob('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='), (c) => c.charCodeAt(0))

async function pdfjs() {
  return import('pdfjs-dist/legacy/build/pdf.mjs')
}

async function read(bytes: Uint8Array): Promise<{ units: TextUnit[]; pages: PageGeometry[]; text: string[] }> {
  const lib = await pdfjs()
  const task = lib.getDocument({ data: bytes.slice(), verbosity: 0 })
  const doc = await task.promise
  const units: TextUnit[] = []
  const annots: TextUnit[] = []
  const pages: PageGeometry[] = []
  const text: string[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const tc = await page.getTextContent()
    const items = tc.items.filter((it) => 'str' in it) as PdfTextItem[]
    const d = pdfPageData(i, page.getViewport({ scale: 1 }) as never, items, {}, (await page.getAnnotations()) as PdfAnnotation[])
    units.push(d.unit); annots.push(...d.annots); pages.push(d.geometry)
    text.push(d.unit.text, ...d.annots.map((a) => a.text))
  }
  await task.destroy()
  return { units: [...units, ...annots], pages, text }
}

/** Find with the default rules plus a name list, redact everything found, rebuild, and read the output back. */
async function redactPdf(bytes: Uint8Array, always: string[] = ['Jo Bloggs']) {
  const { units, pages } = await read(bytes)
  const found = detect(units, { rules: DEFAULT_RULES, always: always.map((text) => ({ text })) })
  const out = await buildPdf(pages.map((g, i) => {
    const n = i + 1
    const unit = units.find((u) => u.id === `p${n}`)!
    const onPage = found.filter((m) => m.unitId === unit.id)
    const boxes = [
      ...onPage.flatMap((m) => pdfRects(unit, m.start, m.end).map((r) => pad(g.toView(r), 1 / g.width))),
      ...units.filter((u) => u.location.kind === 'annotation' && u.location.page === n && found.some((m) => m.unitId === u.id)).map((u) => (u.location as { rect: { x: number; y: number; w: number; h: number } }).rect),
    ]
    return { jpeg: JPEG, width: g.width, height: g.height, runs: pageRuns(unit, g.toView, g.width, g.height, onPage.map((m) => [m.start, m.end]), boxes) }
  }))
  const back = await read(out)
  const { check } = valuesToVerify(found.map((m) => ({ value: m.value, accepted: true })))
  return { found, out, back, check, survivors: findSurvivors(back.text.map((t, i) => ({ where: `part ${i + 1}`, text: t })), check) }
}

async function base() {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const page = doc.addPage([595, 842])
  page.drawText('Contoso Ltd case notes', { x: 50, y: 780, size: 16, font })
  return { doc, font, page }
}

describe('hidden-text test pack: PDF', () => {
  it('white text and tiny text', async () => {
    const { doc, font, page } = await base()
    page.drawText('NI number AB 12 34 56 C', { x: 50, y: 700, size: 11, font, color: rgb(1, 1, 1) })
    page.drawText('jo.bloggs@contoso.com', { x: 50, y: 680, size: 1, font })
    const r = await redactPdf(await doc.save())
    expect(r.check.map(normalise)).toEqual(expect.arrayContaining([normalise('AB 12 34 56 C'), 'jo.bloggs@contoso.com']))
    expect(r.survivors).toEqual([])
    // What wasn't redacted stays searchable.
    expect(r.back.text.join(' ')).toContain('Contoso Ltd case notes')
  })

  it('text behind a black box drawn in the original (the classic failed redaction)', async () => {
    const { doc, font, page } = await base()
    page.drawText('Card 4111 1111 1111 1111', { x: 50, y: 700, size: 11, font })
    page.drawRectangle({ x: 45, y: 695, width: 200, height: 20, color: rgb(0, 0, 0) })
    const r = await redactPdf(await doc.save())
    expect(r.check).toContain('4111 1111 1111 1111')
    expect(r.survivors).toEqual([])
  })

  it('text under an image', async () => {
    const { doc, font, page } = await base()
    page.drawText('Mobile 07700 900123', { x: 50, y: 700, size: 11, font })
    page.drawImage(await doc.embedJpg(JPEG), { x: 40, y: 690, width: 200, height: 30 })
    const r = await redactPdf(await doc.save())
    expect(r.survivors).toEqual([])
    expect(r.found.map((m) => m.value)).toContain('07700 900123')
  })

  it('a name from the reader’s list, split across text items', async () => {
    const { doc, font, page } = await base()
    page.drawText('Employee: Jo Blo', { x: 50, y: 700, size: 11, font })
    page.drawText('ggs', { x: 50 + font.widthOfTextAtSize('Employee: Jo Blo', 11), y: 700, size: 11, font })
    const r = await redactPdf(await doc.save())
    expect(r.check).toContain('Jo Bloggs')
    expect(r.survivors).toEqual([])
    expect(r.back.text.join(' ')).toContain('Employee:')
  })

  it('values in metadata, XMP, comments, form fields, attachments and JavaScript are not carried over', async () => {
    const { doc, font, page } = await base()
    page.drawText('Nothing sensitive on the page', { x: 50, y: 700, size: 11, font })
    doc.setAuthor('Jo Bloggs'); doc.setSubject('NHS 943 476 5919'); doc.setTitle('Case for jo.bloggs@contoso.com')
    const xmp = doc.context.flateStream('<x:xmpmeta><dc:creator>Jo Bloggs</dc:creator></x:xmpmeta>', { Type: 'Metadata', Subtype: 'XML' })
    doc.catalog.set(PDFName.of('Metadata'), doc.context.register(xmp))
    const note = doc.context.obj({ Type: 'Annot', Subtype: 'Text', Rect: [400, 700, 420, 720], Contents: PDFString.of('Call Jo on 07700 900123') })
    page.node.addAnnot(doc.context.register(note))
    const field = doc.getForm().createTextField('ni')
    field.setText('AB 12 34 56 C')
    field.addToPage(page, { x: 50, y: 600, width: 200, height: 20, font })
    await doc.attach(new TextEncoder().encode('Jo Bloggs, 4111 1111 1111 1111'), 'notes.txt', { mimeType: 'text/plain' })
    doc.addJavaScript('hello', 'app.alert("Jo Bloggs")')
    const original = await doc.save()

    const before = (await inspectPdf(original)).map((e) => e.id)
    expect(before).toEqual(expect.arrayContaining(['info', 'xmp', 'annotations', 'form', 'attachments', 'javascript']))

    const r = await redactPdf(original)
    // The comment and the form field were read and found by the rules, so review lists them.
    expect(r.found.map((m) => m.value)).toEqual(expect.arrayContaining(['07700 900123', 'AB 12 34 56 C']))
    expect(r.survivors).toEqual([])
    expect(await inspectPdf(r.out)).toEqual([])
    // Not in the file at all, compressed or not.
    const raw = new TextDecoder('latin1').decode(r.out)
    for (const v of ['Jo Bloggs', 'jo.bloggs', '943 476 5919', 'app.alert', 'notes.txt']) expect(raw).not.toContain(v)
    expect(raw).not.toContain('pdf-lib')
  })

  it('a match covers only its own characters: the rest of the line stays searchable', async () => {
    const { doc, font, page } = await base()
    page.drawText('Email jo.bloggs@contoso.com about Project Falcon', { x: 50, y: 700, size: 11, font })
    const r = await redactPdf(await doc.save(), [])
    const after = r.back.text.join(' ')
    expect(after).not.toContain('jo.bloggs@contoso.com')
    expect(after).toContain('Email')
    expect(after).toContain('about Project Falcon')
  })

  it('a box drawn by hand removes the text under it', async () => {
    const { doc, font, page } = await base()
    page.drawText('Salary 54,000', { x: 50, y: 700, size: 11, font })
    const bytes = await doc.save()
    const { units, pages } = await read(bytes)
    const g = pages[0]
    const unit = units[0]
    const box = { x: 40 / 595, y: (842 - 716) / 842, w: 120 / 595, h: 22 / 842 }
    const out = await buildPdf([{ jpeg: JPEG, width: g.width, height: g.height, runs: pageRuns(unit, g.toView, g.width, g.height, [], [box]) }])
    const back = (await read(out)).text.join(' ')
    expect(back).not.toContain('54,000')
    expect(back).toContain('Contoso Ltd')
  })

  it('verification catches a value that survives', () => {
    expect(findSurvivors([{ where: 'Page 2', text: 'card 4111111111111111 ok' }], ['4111 1111 1111 1111'])).toEqual([{ value: '4111 1111 1111 1111', where: 'Page 2' }])
  })

  it('values kept elsewhere by the reader are not searched for, and are listed', () => {
    const v = valuesToVerify([{ value: 'Jo', accepted: true }, { value: 'jo@contoso.com', accepted: true }, { value: 'JO@contoso.com', accepted: false }, { value: 'x', accepted: true, kind: 'box' }])
    expect(v.check).toEqual(['Jo'])
    expect(v.keptElsewhere).toEqual(['jo@contoso.com'])
  })
})

describe('hidden-text test pack: images', () => {
  /** A JPEG with an EXIF block whose first directory points to a GPS directory. */
  function jpegWithGps(): Uint8Array {
    const tiff = [0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x88, 0x25, 0, 4, 0, 0, 0, 1, 0, 0, 0, 26, 0, 0, 0, 0]
    const exif = [...'Exif'].map((c) => c.charCodeAt(0)).concat([0, 0], tiff)
    const len = exif.length + 2
    return Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, len >> 8, len & 255, ...exif, ...JPEG.subarray(2)])
  }
  it('finds camera details and photo location in a JPEG', () => {
    const ids = inspectImage(jpegWithGps()).map((e) => e.id)
    expect(ids).toEqual(['exif', 'gps'])
  })
  it('a PNG straight from the canvas carries no text or EXIF chunks', async () => {
    const png = await pngFixture()
    expect(inspectImage(png)).toEqual([])
    expect(pngChunks(png).map((c) => c.type)).toContain('IHDR')
  })
  it('EXIF without a GPS directory is not reported as a location', () => {
    expect(exifHasGps(Uint8Array.from([0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0, 0x0f, 0x01, 2, 0, 1, 0, 0, 0, 0, 0, 0, 0]))).toBe(false)
  })
})

describe('hidden-text test pack: text, logs and email', () => {
  it('email headers are searched and redacted', async () => {
    const eml = 'From: Jo Bloggs <jo.bloggs@contoso.com>\r\nTo: hr@fabrikam.com\r\nReceived: from mail.contoso.com ([192.0.2.10])\r\nSubject: Card\r\n\r\nMy card is 4111 1111 1111 1111.\r\n'
    const units = await unitsFor('eml', new TextEncoder().encode(eml))
    const found = detect(units, { rules: DEFAULT_RULES, always: [{ text: 'Jo Bloggs' }] })
    const { redactUnitText } = await import('./apply')
    const out = redactUnitText(units[0], found, { textStyle: 'placeholder', labelMode: 'none', codes: [] })
    expect(out).toContain('From: [PERSON-1] <[EMAIL-1]>')
    const { check } = valuesToVerify(found)
    expect(findSurvivors([{ where: 'email', text: out }], check)).toEqual([])
  })
})

describe('the log', () => {
  it('has no values unless asked, and is safe to open in a spreadsheet', () => {
    const rows = [{ type: 'Email addresses', rule: 'email', location: 'Page 1', source: 'rule', value: 'jo@contoso.com' }, { type: 'Your searches', rule: 'find', location: 'Line 3', source: 'find', label: 's.40', value: '=cmd()' }]
    const log = logCsv('case.pdf', rows)
    expect(log).not.toContain('jo@contoso.com')
    expect(log.split('\r\n')[0]).toBe('File,Item,Type,Rule,Location,Label,Found by')
    const key = logCsv('case.pdf', rows, true)
    expect(key).toContain('jo@contoso.com')
    expect(key).toContain(`"'=cmd()"`)
  })
  it('summary wording', () => {
    expect(verifiedSummary(37, 12, ['document properties', '4 comments'], 0)).toBe('37 items removed across 12 pages; none found in the output; removed: document properties, 4 comments.')
    expect(verifiedSummary(1, undefined, [], 2)).toBe('1 item removed; none found in the output; 2 values you kept elsewhere in the file weren’t searched for.')
  })
})

describe('survivor search', async () => {
  const { survivorPattern } = await import('./apply')
  it('ignores spacing and case, respects word edges', () => {
    expect(survivorPattern('4111 1111 1111 1111')!.test('x 4111111111111111 y')).toBe(true)
    expect(survivorPattern('Jo')!.test('Jones and Bjorn')).toBe(false)
    expect(survivorPattern('Jo')!.test('ask jo.')).toBe(true)
    expect(survivorPattern('jo@contoso.com')!.test('JO@CONTOSO.COM')).toBe(true)
    expect(survivorPattern('a.b(c)')!.test('a.b(c)')).toBe(true)
    expect(survivorPattern('x')).toBeNull()
  })
})
