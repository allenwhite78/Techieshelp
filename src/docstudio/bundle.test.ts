import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { degrees, PDFDocument, StandardFonts } from 'pdf-lib'
import { BUNDLE_DEFAULT, buildBundle, manifestCsv, pageLabel, redactedCount, redactedStep, sha256, type BundleSection } from './bundle'
import { readOutline } from './workbench'

async function pdf(label: string, n: number, rotate = 0): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 1; i <= n; i++) {
    const p = doc.addPage([595, 842])
    p.drawText(`${label} p${i}`, { x: 60, y: 700, size: 20, font })
    if (rotate) p.setRotation(degrees(rotate))
  }
  return doc.save()
}

async function texts(bytes: Uint8Array): Promise<string[]> {
  const lib = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const task = lib.getDocument({ data: bytes.slice(), verbosity: 0 })
  const doc = await task.promise
  const out: string[] = []
  for (let i = 1; i <= doc.numPages; i++) out.push((await (await doc.getPage(i)).getTextContent()).items.map((t) => ('str' in t ? t.str : '')).join(' ').replace(/\s+/g, ' ').trim())
  await task.destroy()
  return out
}

const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAEElEQVR4nGP4z8DAwMDAAAAN/wH/5kYTqAAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))

async function sample(): Promise<BundleSection[]> {
  return [
    { title: 'Correspondence', docs: [
      { name: 'Request letter.pdf', kind: 'pdf', bytes: await pdf('Letter', 2), steps: [redactedStep(3)] },
      { name: 'Photo of form.png', kind: 'png', bytes: PNG, title: 'Signed form' },
    ] },
    { title: 'Records', docs: [
      { name: 'HR notes.docx', kind: 'docx', bytes: new Uint8Array([1, 2, 3]), paragraphs: ['Meeting with Jo Bloggs at Contoso on 3 March.', '', 'Agreed actions: review the rota.'] },
      { name: 'Rota.pdf', kind: 'pdf', bytes: await pdf('Rota', 3, 90), steps: [redactedStep(1), 'Cleaned'] },
    ] },
    { title: 'Empty section', docs: [] },
  ]
}

describe('labels and helpers', () => {
  it('numbers pages and Bates labels', () => {
    expect(pageLabel({ kind: 'pages', start: 1 }, 0)).toBe('1')
    expect(pageLabel({ kind: 'bates', prefix: 'DSAR-', start: 1, digits: 4 }, 11)).toBe('DSAR-0012')
    expect(pageLabel({ kind: 'bates', prefix: 'FAB', start: 120, digits: 2 }, 0)).toBe('FAB120')
  })
  it('reads redaction counts from steps, never anything else', () => {
    expect(redactedStep(1)).toBe('Redacted (1 item)')
    expect(redactedCount(['Cleaned', redactedStep(4), redactedStep(1)])).toBe(5)
    expect(redactedCount(['Cleaned', 'Redacted'])).toBeNull()
  })
  it('hashes like sha256sum', async () => {
    const b = new TextEncoder().encode('Contoso')
    expect(await sha256(b)).toBe(createHash('sha256').update(b).digest('hex'))
  })
  it('quotes CSV cells that need it', () => {
    expect(manifestCsv([{ section: 'A, B', title: 'Say "hi"', file: 'f.pdf', bytes: 1, sha256: 'ab', pages: 1, from: '1', to: '1', steps: '' }])).toBe(
      'Section,Document,File name,Size (bytes),SHA-256,Pages,First page,Last page,Steps in Document Studio\r\n"A, B","Say ""hi""",f.pdf,1,ab,1,1,1,\r\n')
  })
})

describe('buildBundle', () => {
  it('puts cover, index, documents, appendix and manifest in order, with Bates numbers and bookmarks', async () => {
    const sections = await sample()
    const r = await buildBundle(sections, { ...BUNDLE_DEFAULT, cover: { title: 'DSAR response: Jo Bloggs', reference: 'DSAR-2026-014', date: '19 December 2026', preparedBy: 'Fabrikam HR' }, numbering: { kind: 'bates', prefix: 'DSAR-', start: 1, digits: 4 } })
    const t = await texts(r.bytes)
    // cover + index + 7 document pages (2 + 1 + 1 + 3) + appendix + manifest
    expect(r.pages).toBe(11)
    expect(t[0]).toContain('DSAR response: Jo Bloggs')
    expect(t[0]).toContain('DSAR-2026-014')
    expect(t[0]).toContain('4 documents, 7 pages')
    expect(t[1]).toMatch(/Index Document Pages 1\. Correspondence.*1\. Request letter.*DSAR-0001 – DSAR-0002.*2\. Signed form.*DSAR-0003.*2\. Records.*3\. HR notes.*DSAR-0004.*4\. Rota.*DSAR-0005 – DSAR-0007/)
    expect(t[1]).not.toContain('Empty section')
    expect(t[2]).toContain('Letter p1'); expect(t[2]).toContain('DSAR-0001')
    expect(t[5]).toContain('Meeting with Jo Bloggs'); expect(t[5]).toContain('Plain text copy')
    expect(t[8]).toContain('DSAR-0007')
    expect(t[9]).toMatch(/Appendix: redactions.*Request letter 3 items.*Rota 1 item/)
    expect(t[10]).toContain('Evidence manifest')
    expect(t[10]).toContain(r.manifest[0].sha256)
    expect(await readOutline(r.bytes)).toEqual([
      { title: 'Cover', page: 0 }, { title: 'Index', page: 1 }, { title: 'Correspondence', page: 2 }, { title: 'Records', page: 5 },
      { title: 'Appendix: redactions', page: 9 }, { title: 'Evidence manifest', page: 10 },
    ])
    expect(r.manifest.map((m) => [m.title, m.from, m.to, m.pages])).toEqual([
      ['Request letter', 'DSAR-0001', 'DSAR-0002', 2], ['Signed form', 'DSAR-0003', 'DSAR-0003', 1], ['HR notes', 'DSAR-0004', 'DSAR-0004', 1], ['Rota', 'DSAR-0005', 'DSAR-0007', 3],
    ])
    expect(r.manifest[3].sha256).toBe(createHash('sha256').update(sections[1].docs[1].bytes).digest('hex'))
    expect(r.csv.split('\r\n')[4]).toContain('Redacted (1 item); Cleaned')
  })
  it('works with no cover, no index, plain numbers from 5 and a watermark', async () => {
    const r = await buildBundle(await sample(), { ...BUNDLE_DEFAULT, cover: null, index: false, numbering: { kind: 'pages', start: 5 }, manifestPage: false, watermark: 'CONFIDENTIAL' })
    const t = await texts(r.bytes)
    expect(r.pages).toBe(8)
    expect(t[0]).toContain('Letter p1'); expect(t[0]).toContain('5'); expect(t[0]).toContain('CONFIDENTIAL')
    expect(t[6]).toContain('11')
  })
  it('refuses an empty bundle', async () => {
    await expect(buildBundle([{ title: 'A', docs: [] }], BUNDLE_DEFAULT)).rejects.toThrow(/at least one document/)
  })
  it('long indexes run onto more pages', async () => {
    const one = await pdf('X', 1)
    const docs = Array.from({ length: 70 }, (_, i) => ({ name: `Email ${i + 1} from Northwind about the stock count.pdf`, kind: 'pdf' as const, bytes: one }))
    const r = await buildBundle([{ title: 'Emails', docs }], { ...BUNDLE_DEFAULT, cover: null, manifestPage: false })
    const t = await texts(r.bytes)
    expect(t[0]).toContain('Index')
    expect(t[1]).toContain('Email 70')
    expect(r.pages).toBe(72)
  })
})
