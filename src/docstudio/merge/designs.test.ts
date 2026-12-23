import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import { PDFDocument } from 'pdf-lib'
import { wordParagraphs } from '../office/docx'
import { toTable } from '../sheet/table'
import { addressBlock, addresses, cannotDraw, certificateDocx, certificatePdf, eml, fillText, labelLines, labelsDocx, labelSize, labelsPdf, LAYOUTS, layoutProblem, letterDocx, letterPdf, measurer, pdfCharacters, sheetsFor, startCertificate, startEmail, startLetter, type LabelOptions } from './designs'
import { matchFields, placeholders, rowReader } from './fields'
import { combined, readTemplate } from './word'

const t = toTable([['First name', 'Surname', 'Email address', 'Address 1', 'Address 2', 'Town', 'Postcode'], ['Priya', 'Shah', 'priya@contoso.com', '1 Mill Lane', '', 'Leeds', 'LS1 4AP'], ['Zoë', 'Łukasz', 'zoe@', '3 The Row', 'Flat 2', 'Hull', 'HU1 1AA']])
const read = rowReader(t, matchFields(t.columns, t.columns))
const opts = (n: string, o: Partial<LabelOptions> = {}): LabelOptions => ({ layout: LAYOUTS[n], size: 11, centre: false, start: 1, dx: 0, dy: 0, outlines: false, ...o })
const doc = async (b: Uint8Array) => (await JSZip.loadAsync(b)).file('word/document.xml')!.async('string')

describe('mail merge: ready-made layouts', () => {
  it('starts from the columns there are', () => {
    expect(addressBlock(t.columns)).toBe('{{First name}} {{Surname}}\n{{Address 1}}\n{{Address 2}}\n{{Town}}\n{{Postcode}}')
    expect(addressBlock(['Company', 'City'])).toBe('{{Company}}\n{{City}}')
    expect(startEmail(t.columns).to).toBe('{{Email address}}')
    expect(startLetter(t.columns, new Date(2026, 11, 23)).date).toBe('23 December 2026')
  })
  it('fills text and closes up empty lines', () => {
    expect(fillText(addressBlock(t.columns), read(0), true)).toBe('Priya Shah\n1 Mill Lane\nLeeds\nLS1 4AP')
    expect(fillText('a {{Nope}}\n{{Address 2}}', read(0), false)).toBe('a {{Nope}}\n')
  })
  it('makes a Word template the merge engine can use, and a PDF with a page per person', async () => {
    const letter = startLetter(t.columns)
    const tpl = await readTemplate(await letterDocx(letter))
    expect(tpl.fields).toEqual(placeholders(Object.values(letter).join('\n')))
    const words = wordParagraphs(await doc(await combined(tpl, [read(0), read(1)], true))).map((p) => p.text)
    expect(words).toContain('Zoë Łukasz'); expect(words).toContain('Dear Priya,')
    expect((await PDFDocument.load(await letterPdf(letter, [read(0), read(1)], true))).getPageCount()).toBe(2)
    expect((await PDFDocument.load(await letterPdf({ ...letter, body: 'line\n'.repeat(120) }, [read(0)], true))).getPageCount()).toBe(3)
    const cert = startCertificate(t.columns)
    expect((await readTemplate(await certificateDocx(cert))).fields).toEqual(['First name', 'Surname'])
    const page = (await PDFDocument.load(await certificatePdf({ ...cert, name: 'A very long name '.repeat(20) }, [read(0)], true))).getPage(0)
    expect(page.getWidth()).toBeGreaterThan(page.getHeight())
  })
  it('knows which letters the PDF can’t draw', async () => {
    const chars = await pdfCharacters()
    expect(cannotDraw('Zoë O’Neil £5 – Łódź\n', chars)).toEqual(['Ł', 'ź'])
  })
})

describe('mail merge: labels', () => {
  it.each(Object.entries(LAYOUTS))('%s to a sheet: the measurements fill an A4 page evenly', (n, l) => {
    expect(l.across * l.down).toBe(Number(n))
    expect(2 * l.left + (l.across - 1) * l.px + l.w).toBeCloseTo(210, 0)
    expect(2 * l.top + (l.down - 1) * l.py + l.h).toBeCloseTo(297, 0)
    expect(layoutProblem(l)).toBeNull()
  })
  it('refuses measurements that can’t work', () => {
    const l = LAYOUTS[21]
    expect(layoutProblem({ ...l, px: 60 })).toMatch(/overlap/)
    expect(layoutProblem({ ...l, down: 8 })).toMatch(/don’t fit/)
    expect(layoutProblem({ ...l, w: NaN })).toMatch(/Fill in/)
  })
  it('makes text smaller to fit, and says when it can’t', async () => {
    const w = await measurer()
    expect(labelSize(['Priya Shah'], LAYOUTS[21], 11, w)).toBe(11)
    expect(labelSize(['1', '2', '3', '4', '5', '6'], LAYOUTS[65], 11, w)).toBe(7)
    expect(labelSize(['x'.repeat(200)], LAYOUTS[65], 11, w)).toBeNull()
  })
  it('fills sheets from the first unused label, in PDF and Word', async () => {
    const rows = Array.from({ length: 25 }, (_, i) => read(i % 2))
    const text = addressBlock(t.columns)
    expect(labelLines(text, read(0))).toHaveLength(4)
    expect(sheetsFor(25, opts('21'))).toBe(2); expect(sheetsFor(25, opts('21', { start: 19 }))).toBe(3)
    expect((await PDFDocument.load(await labelsPdf(text, rows, opts('21', { start: 19, outlines: true })))).getPageCount()).toBe(3)
    const xml = await doc(await labelsDocx(text, rows, opts('21', { start: 2 })))
    expect(xml.match(/<w:tr>/g)).toHaveLength(14)
    const first = xml.slice(0, xml.indexOf('</w:tr>'))
    expect(wordParagraphs(first).map((p) => p.text).slice(0, 4)).toEqual(['', '', 'Priya Shah', '1 Mill Lane'])
    expect(xml.match(/Priya Shah/g)).toHaveLength(13)
  })
})

describe('mail merge: email drafts', () => {
  const text = (b: Uint8Array) => new TextDecoder().decode(b)
  const decode = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)))
  it('checks addresses', () => {
    expect(addresses('a@contoso.com; Jo <b@fabrikam.co.uk>')).toEqual({ list: ['a@contoso.com', 'b@fabrikam.co.uk'], ok: true })
    for (const bad of ['', 'zoe@', 'a b@contoso.com', 'a@contoso', 'zoë@contoso.com', 'a@contoso.com x']) expect(addresses(bad).ok, bad).toBe(false)
  })
  it('writes an unsent message with the words in both forms', () => {
    const m = text(eml({ to: '{{Email address}}', subject: 'Welcome {{First name}} – café', body: 'Hello {{First name}},\n\n<b> & £5' }, read(0), true))
    expect(m.startsWith('X-Unsent: 1\r\nTo: priya@contoso.com\r\nSubject: =?UTF-8?B?')).toBe(true)
    expect(m).not.toMatch(/^(From|Date|Bcc):/m)
    expect(decode(/Subject: =\?UTF-8\?B\?([^?]+)/.exec(m)![1])).toBe('Welcome Priya – café')
    const parts = [...m.matchAll(/base64\r\n\r\n([\s\S]*?)\r\n--/g)].map((x) => decode(x[1]))
    expect(parts[0]).toBe('Hello Priya,\r\n\r\n<b> & £5')
    expect(parts[1]).toContain('<div>&lt;b&gt; &amp; £5</div>')
    expect(m.split('\r\n').every((l) => l.length <= 78)).toBe(true)
  })
  it('can’t be made to add headers from the data, and leaves out a bad address', () => {
    const evil = (f: string) => (f === 'to' ? 'a@contoso.com\r\nBcc: x@evil.example' : 'Hi\r\nBcc: y@evil.example')
    const m = text(eml({ to: '{{to}}', subject: '{{s}}', body: '' }, evil, true))
    expect(m).not.toMatch(/^Bcc:/m)
    expect(m).toContain('Subject: Hi Bcc: y@evil.example')
    expect(text(eml(startEmail(t.columns), read(1), true))).not.toMatch(/^To:/m)
  })
  it('splits a long subject between characters', () => {
    const m = text(eml({ to: '', subject: 'é😀'.repeat(40), body: 'x' }, read(0), true))
    const words = [...m.matchAll(/=\?UTF-8\?B\?([^?]+)\?=/g)]
    expect(words.length).toBeGreaterThan(3)
    expect(words.map((w) => decode(w[1])).join('')).toBe('é😀'.repeat(40))
    expect(words.every((w) => w[0].length <= 75)).toBe(true)
  })
})
