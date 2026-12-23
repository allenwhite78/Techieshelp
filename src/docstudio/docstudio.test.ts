import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { decodeText, imageSize, intake, LIMITS, VIEW_KIND } from './intake'
import { colIndex, csvRows, docxParagraphs, emlPreview, guessDelimiter, paragraphText, unescapeXml, xlsxSheets } from './preview'
import { describeFile, libraryDetail, modulesFor, newProject, outputName, toRef } from './project'
import * as F from './fixtures'

describe('intake: what a file really is', () => {
  it('reads a PDF: pages and form fields', async () => {
    const r = await intake('report.pdf', await F.pdfFixture({ pages: 3, form: true }))
    expect(r).toMatchObject({ ok: true, type: 'pdf', info: { pages: 3 } })
    if (r.ok) expect(r.info.notes.join(' ')).toMatch(/form fields/)
  })
  it('refuses an encrypted PDF', async () => {
    const r = await intake('locked.pdf', await F.pdfFixture({ encrypted: true }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason).toMatch(/password-protected/)
  })
  it(`refuses a PDF over ${LIMITS.maxPages} pages`, async () => {
    const r = await intake('big.pdf', await F.pdfFixture({ pages: LIMITS.maxPages + 1 }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason).toMatch(/split it/)
  })
  it('reads Word, with tracked changes and comments noted', async () => {
    const r = await intake('letter.docx', await F.docxFixture())
    expect(r).toMatchObject({ ok: true, type: 'docx', info: { paragraphs: 3 } })
    if (r.ok) expect(r.info.notes.join(' ')).toMatch(/tracked changes.*comments/s)
  })
  it('reads Excel and flags hidden sheets', async () => {
    const r = await intake('staff.xlsx', await F.xlsxFixture())
    expect(r).toMatchObject({ ok: true, type: 'xlsx', info: { sheets: 2 } })
    if (r.ok) expect(r.info.notes[0]).toMatch(/1 hidden sheet\./)
  })
  it('reads PowerPoint and notes speaker notes', async () => {
    const r = await intake('deck.pptx', await F.pptxFixture())
    expect(r).toMatchObject({ ok: true, type: 'pptx', info: { slides: 2, notes: ['Has speaker notes.'] } })
  })
  it('reads image sizes from their headers, and flags EXIF', async () => {
    expect(await intake('a.png', F.pngFixture())).toMatchObject({ ok: true, type: 'png', info: { width: 640, height: 480 } })
    const j = await intake('photo.jpg', F.jpegFixture())
    expect(j).toMatchObject({ ok: true, type: 'jpeg', info: { width: 1024, height: 768 } })
    if (j.ok) expect(j.info.notes[0]).toMatch(/location/)
    expect(await intake('w.webp', F.webpFixture())).toMatchObject({ ok: true, type: 'webp', info: { width: 800, height: 600 } })
  })
  it('trusts the bytes, not the name', async () => {
    expect(await intake('renamed.txt', await F.pdfFixture())).toMatchObject({ ok: true, type: 'pdf' })
    expect(await intake('not-really.pdf', F.pngFixture())).toMatchObject({ ok: true, type: 'png' })
  })
  it('reads text types by extension', async () => {
    expect(await intake('people.csv', F.csvFixture())).toMatchObject({ ok: true, type: 'csv', info: { rows: 3 } })
    expect(await intake('mail.eml', F.emlFixture())).toMatchObject({ ok: true, type: 'eml' })
    expect(await intake('app.log', F.textFixture())).toMatchObject({ ok: true, type: 'text', info: { lines: 3 } })
    expect(await intake('data.json', new TextEncoder().encode('{"a":1}'))).toMatchObject({ ok: true, type: 'json' })
    expect(await intake('README.md', new TextEncoder().encode('# Hi'))).toMatchObject({ ok: true, type: 'markdown' })
  })
  it('explains old Office formats and other unsupported files', async () => {
    for (const [name, re] of [['old.doc', /\.docx/], ['old.xls', /\.xlsx/], ['old.ppt', /\.pptx/]] as const) {
      const r = await intake(name, F.oleFixture())
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.reason).toMatch(re)
    }
    const msg = await intake('mail.msg', F.oleFixture())
    if (!msg.ok) expect(msg.reason).toMatch(/\.eml/)
    const bin = await intake('blob.bin', new Uint8Array([1, 0, 2, 0, 3]))
    expect(bin.ok).toBe(false)
    expect((await intake('empty.txt', new Uint8Array())).ok).toBe(false)
  })
  it('refuses files over the size limit without reading them', async () => {
    const r = await intake('huge.txt', new Uint8Array(LIMITS.maxBytes + 1))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason).toMatch(/50 MB/)
  })
  it('refuses a zip that isn’t an Office file', async () => {
    const JSZip = (await import('jszip')).default
    const z = new JSZip(); z.file('a.txt', 'x')
    const r = await intake('stuff.zip', new Uint8Array(await z.generateAsync({ type: 'uint8array' })))
    expect(r.ok).toBe(false)
  })
  it('handles truncated image headers', () => {
    expect(imageSize('jpeg', new Uint8Array([0xff, 0xd8, 0xff]))).toBeUndefined()
  })
  it('maps every type to a viewer', () => {
    expect(VIEW_KIND.pdf).toBe('pdf')
    expect(VIEW_KIND.xlsx).toBe('table')
    expect(VIEW_KIND.eml).toBe('text')
  })
})

describe('previews', () => {
  it('joins Word runs, keeps tabs, skips deleted text', async () => {
    const ps = await docxParagraphs(await F.docxFixture())
    const body = ps.filter((p) => p.part === 'body')
    expect(body[0]).toEqual({ text: 'Incident report', style: 'Heading1', part: 'body' })
    expect(body[1].text).toBe('Raised by Jo Bloggs & team')
    expect(body[2].text).toBe('Server\tapp01')
    expect(ps.find((p) => p.part === 'header')?.text).toBe('Contoso internal')
    expect(ps.find((p) => p.part === 'comment')?.text).toBe('Check with Sam')
    expect(ps.map((p) => p.text).join(' ')).not.toMatch(/192\.0\.2\.99/)
  })
  it('reads Excel cells: shared, rich, inline, numbers, booleans; hidden sheets flagged', async () => {
    const [staff, pay] = await xlsxSheets(await F.xlsxFixture())
    expect(staff).toMatchObject({ name: 'Staff', hidden: false, totalRows: 2 })
    expect(staff.rows[1]).toEqual(['Jo Bloggs', '', 'jo.bloggs@contoso.com', '2', 'TRUE'])
    expect(pay).toMatchObject({ name: 'Pay & grades', hidden: true, rows: [['Salary band']] })
  })
  it('parses CSV with quotes, doubled quotes and line breaks inside fields', () => {
    const { rows } = csvRows(new TextDecoder().decode(F.csvFixture()))
    expect(rows).toHaveLength(3)
    expect(rows[1][2]).toBe('Asked about "VPN", then\nleft')
    expect(rows[2]).toEqual(['Sam Lee', 'sam@contoso.com', ''])
    expect(csvRows('a;b\n1;2').rows).toEqual([['a', 'b'], ['1', '2']])
    expect(guessDelimiter('a\tb\tc')).toBe('\t')
    expect(csvRows('a\nb\nc\nd', 2)).toEqual({ rows: [['a'], ['b']], truncated: true })
  })
  it('unfolds email headers and puts the useful ones first', () => {
    const e = emlPreview(F.emlFixture())
    expect(e.headers.slice(0, 3).map((h) => h[0])).toEqual(['From', 'To', 'Subject'])
    expect(e.headers.find((h) => h[0] === 'Received')?.[1]).toBe('from mail.contoso.com (192.0.2.25) by mx.fabrikam.com')
    expect(e.body).toMatch(/^Hi,/)
  })
  it('decodes text with BOMs', () => {
    expect(decodeText(F.textFixture())).toMatch(/^2026/)
    expect(decodeText(new Uint8Array([0xff, 0xfe, 0x41, 0x00]))).toBe('A')
  })
  it('unescapes XML entities and works out column letters', () => {
    expect(unescapeXml('a &amp; b &lt;c&gt; &#233; &#x41;')).toBe('a & b <c> é A')
    expect([colIndex('A1'), colIndex('Z9'), colIndex('AA2'), colIndex('AB3')]).toEqual([0, 25, 26, 27])
    expect(paragraphText('<w:p><w:r><w:t>a</w:t><w:br/><w:t>b</w:t></w:r></w:p>')).toBe('a\nb')
  })
})

describe('projects', () => {
  it('describes files and projects', async () => {
    const p = newProject('p1', '2026-12-18T10:00:00Z')
    expect(libraryDetail(p)).toBe('No files yet')
    const r = await intake('report.pdf', await F.pdfFixture({ pages: 2 }))
    if (!r.ok) throw new Error('fixture')
    const f = { id: 'f1', name: 'report.pdf', type: r.type, size: 2048, bytes: new Uint8Array(), info: r.info, steps: [], addedAt: '' }
    expect(describeFile(f)).toBe('PDF · 2 KB · 2 pages')
    expect(toRef(f)).not.toHaveProperty('bytes')
    p.files.push(toRef(f), { ...toRef(f), id: 'f2', type: 'docx' }, { ...toRef(f), id: 'f3' })
    expect(libraryDetail(p)).toBe('3 files: 2 PDF, 1 Word')
  })
  it('suggests modules by type', () => {
    expect(modulesFor('pdf').map((m) => m.id)).toEqual(['redact', 'clean', 'pdf', 'bundle', 'compare', 'sign'])
    expect(modulesFor('pptx').map((m) => m.id)).toEqual(['clean'])
    expect(modulesFor('eml').map((m) => m.id)).toEqual(['redact'])
    expect(modulesFor('docx').map((m) => m.id)).toEqual(['redact', 'clean', 'bundle', 'compare', 'merge'])
    expect(modulesFor('markdown').map((m) => m.id)).toEqual(['redact', 'compare'])
    expect(modulesFor('webp').map((m) => m.id)).toEqual(['redact', 'clean', 'pdf', 'bundle', 'images'])
  })
  it('names outputs after the original', () => {
    expect(outputName('report.pdf', 'redacted')).toBe('report-redacted.pdf')
    expect(outputName('notes', 'clean')).toBe('notes-clean')
    expect(outputName('scan.jpeg', 'redacted', '.png')).toBe('scan-redacted.png')
  })
})

describe('no network (handoff §0.2, §13.4)', () => {
  const calls: string[] = []
  beforeEach(() => {
    calls.length = 0
    vi.stubGlobal('fetch', vi.fn((u: unknown) => { calls.push(String(u)); return Promise.reject(new Error('network')) }))
    vi.stubGlobal('XMLHttpRequest', class { open(_m: string, u: string) { calls.push(u) } send() {} })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('reading every fixture makes no request', async () => {
    const files: [string, Uint8Array][] = [
      ['a.pdf', await F.pdfFixture({ form: true })], ['b.docx', await F.docxFixture()], ['c.xlsx', await F.xlsxFixture()], ['d.pptx', await F.pptxFixture()],
      ['e.png', F.pngFixture()], ['f.jpg', F.jpegFixture()], ['g.webp', F.webpFixture()], ['h.csv', F.csvFixture()], ['i.eml', F.emlFixture()], ['j.log', F.textFixture()],
    ]
    for (const [n, b] of files) expect((await intake(n, b)).ok).toBe(true)
    await docxParagraphs(files[1][1]); await xlsxSheets(files[2][1]); emlPreview(files[8][1])
    expect(calls).toEqual([])
  })
})
