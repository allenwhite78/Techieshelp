import { degrees, PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFString } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { answerSet, fillAndMark, formId, missingRequired, readAnswerSet, readForm, tidyName } from './forms'
import { arrowHead, cropStrokes, stampSizes, loadMetrics, thin, unsupportedChars, type Mark } from './marks'

const N = PDFName.of

/** A form with every field type, a tick box with no "off" picture, and a turned second page. */
async function form() {
  const doc = await PDFDocument.create()
  const p1 = doc.addPage([595, 842]), p2 = doc.addPage([595, 842])
  p2.setRotation(degrees(90))
  const f = doc.getForm()
  const name = f.createTextField('applicant.Full_Name[0]'); name.addToPage(p1, { x: 50, y: 700, width: 200, height: 20 }); name.enableRequired()
  name.acroField.dict.set(N('TU'), PDFString.of('Your full name'))
  const notes = f.createTextField('notes'); notes.enableMultiline(); notes.addToPage(p1, { x: 50, y: 560, width: 300, height: 80 })
  const code = f.createTextField('code'); code.setMaxLength(4); code.addToPage(p1, { x: 50, y: 520, width: 60, height: 20 })
  const agree = f.createCheckBox('agree'); agree.addToPage(p1, { x: 50, y: 480, width: 14, height: 14 })
  const look = agree.acroField.getWidgets()[0].dict.lookup(N('AP'), PDFDict).lookup(N('N'), PDFDict)
  look.delete(N('Off'))
  const contact = f.createRadioGroup('contact'); contact.addOptionToPage('Email', p1, { x: 50, y: 440, width: 14, height: 14 }); contact.addOptionToPage('Phone', p1, { x: 90, y: 440, width: 14, height: 14 })
  const site = f.createDropdown('site'); site.addOptions(['Leeds', 'York']); site.addToPage(p1, { x: 50, y: 400, width: 120, height: 20 })
  const ref = f.createTextField('ref'); ref.setText('REF-1'); ref.enableReadOnly(); ref.addToPage(p1, { x: 300, y: 700, width: 80, height: 20 })
  f.createTextField('late').addToPage(p2, { x: 100, y: 100, width: 100, height: 20 })
  return doc.save()
}

async function textOf(bytes: Uint8Array) {
  const lib = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const task = lib.getDocument({ data: bytes.slice(), verbosity: 0 })
  const doc = await task.promise
  const out: string[] = []
  for (let i = 1; i <= doc.numPages; i++) out.push((await (await doc.getPage(i)).getTextContent()).items.map((t) => ('str' in t ? t.str : '')).join(' '))
  await task.destroy()
  return out
}

const ANSWERS = { 'applicant.Full_Name[0]': 'Jo Bloggs', notes: 'Line one\nLine two', agree: true, contact: 'Phone', site: 'York', late: 'Second page' }

describe('PDF forms', () => {
  it('reads every kind of field in the order people fill it in', async () => {
    const { fields, notes } = await readForm(await form())
    expect(fields.map((f) => [f.label, f.kind])).toEqual([
      ['Your full name', 'text'], ['ref', 'text'], ['notes', 'text'], ['code', 'text'], ['agree', 'check'], ['contact', 'radio'], ['site', 'choice'], ['late', 'text'],
    ])
    expect(fields.find((f) => f.name === 'contact')!.spots.map((s) => s.option)).toEqual(['Email', 'Phone'])
    expect(fields.find((f) => f.name === 'code')!.maxLength).toBe(4)
    expect(notes).toEqual([])
    expect(missingRequired(fields, {}).map((f) => f.label)).toEqual(['Your full name'])
    expect(missingRequired(fields, ANSWERS)).toEqual([])
  })

  it('places fields on a turned page where the reader sees them', async () => {
    const late = (await readForm(await form())).fields.find((f) => f.name === 'late')!
    // (100, 100) on a page turned 90° clockwise is seen 100 from the left and 100 from the top, 20 wide and 100 tall.
    const s = late.spots[0]
    expect(s.page).toBe(2)
    expect(s.x * 842).toBeCloseTo(100, -1)
    expect(s.y * 595).toBeCloseTo(100, -1)
    expect([s.w * 842, s.h * 595].map(Math.round).map((v) => Math.abs(v - 20) <= 1 || Math.abs(v - 100) <= 1)).toEqual([true, true])
  })

  it('fills the form and keeps it editable', async () => {
    const r = await fillAndMark(await form(), { answers: ANSWERS, marks: [], flatten: false })
    const back = await readForm(r.bytes)
    for (const [k, v] of Object.entries(ANSWERS)) expect(back.fields.find((f) => f.name === k)!.value, k).toEqual(v)
    expect(r.filled).toBe(6)
  })

  it('flattens: the answers are part of the page and no field is left', async () => {
    const r = await fillAndMark(await form(), { answers: ANSWERS, marks: [], flatten: true })
    const doc = await PDFDocument.load(r.bytes)
    expect(doc.catalog.has(N('AcroForm'))).toBe(false)
    for (const p of doc.getPages()) expect(p.node.Annots()?.size() ?? 0).toBe(0)
    const [one, two] = await textOf(r.bytes)
    for (const t of ['Jo Bloggs', 'Line one', 'Line two', 'York', 'REF-1']) expect(one).toContain(t)
    expect(two).toContain('Second page')
    // The fields' own names and structure are gone from the file, not just unlinked.
    expect(doc.context.enumerateIndirectObjects().some(([, o]) => o instanceof PDFDict && o.has(N('FT')))).toBe(false)
  })

  it('draws a value nobody has opened yet before flattening', async () => {
    const doc = await PDFDocument.load(await form())
    const f = doc.getForm().getTextField('applicant.Full_Name[0]')
    f.acroField.dict.set(N('V'), PDFString.of('Sam Patel'))
    f.acroField.getWidgets()[0].dict.delete(N('AP'))
    const [one] = await textOf((await fillAndMark(await doc.save({ updateFieldAppearances: false }), { answers: {}, marks: [], flatten: true })).bytes)
    expect(one).toContain('Sam Patel')
  })

  it('writes auto-sized answers at a normal size, smaller only when they need it', async () => {
    const lib = await import('pdfjs-dist/legacy/build/pdf.mjs')
    const heights = async (notes: string, da?: string) => {
      const doc = await PDFDocument.load(await form())
      if (da) doc.getForm().getTextField('notes').acroField.setDefaultAppearance(da)
      const r = await fillAndMark(await doc.save({ updateFieldAppearances: false }), { answers: { notes }, marks: [], flatten: true })
      const task = lib.getDocument({ data: r.bytes.slice(), verbosity: 0 })
      const items = (await (await (await task.promise).getPage(1)).getTextContent()).items as { str: string; height: number; transform: number[] }[]
      await task.destroy()
      return items.filter((i) => i.str.trim() && i.str !== 'REF-1' && i.transform[5] > 555 && i.transform[5] < 645)
    }
    expect((await heights('Two short\nlines')).map((i) => i.height)).toEqual([12, 12])
    expect((await heights('Two short\nlines', '0 g /Helv 0 Tf')).map((i) => i.height)).toEqual([12, 12])
    expect((await heights('Two short\nlines', '0 g /Helv 9 Tf')).map((i) => i.height)).toEqual([9, 9])
    const long = await heights('A long answer that has to wrap onto several lines. '.repeat(9).trim())
    expect(long.length).toBeGreaterThan(4)
    expect(long[0].height).toBeLessThan(12)
    expect(long.map((i) => i.str).join(' ')).toContain('several lines.')
  })

  it('names the field when an answer can’t be written', async () => {
    await expect(fillAndMark(await form(), { answers: { notes: 'Привет' }, marks: [], flatten: true })).rejects.toThrow(/“notes” has characters/)
    await expect(fillAndMark(await form(), { answers: { code: '12345' }, marks: [], flatten: true })).rejects.toThrow(/“code” couldn’t be filled in/)
  })

  it('warns about signed, XFA and calculated forms', async () => {
    const doc = await PDFDocument.load(await form())
    const acro = doc.catalog.lookup(N('AcroForm'), PDFDict)
    acro.set(N('XFA'), PDFString.of('x')); acro.set(N('CO'), doc.context.obj([]) as PDFArray)
    const sig = doc.context.obj({ FT: 'Sig', T: PDFString.of('sig'), V: doc.context.obj({ Type: 'Sig' }), Type: 'Annot', Subtype: 'Widget', Rect: [0, 0, 10, 10], F: PDFNumber.of(4) })
    acro.lookup(N('Fields'), PDFArray).push(doc.context.register(sig))
    const info = await readForm(await doc.save({ updateFieldAppearances: false }))
    expect(info.signed).toBe(true)
    expect(info.notes.join(' ')).toMatch(/invalid.*XFA.*script/)
  })

  it('has nothing to fill in a PDF without a form', async () => {
    const doc = await PDFDocument.create(); doc.addPage()
    expect(await readForm(await doc.save())).toEqual({ fields: [], signed: false, notes: [] })
  })

  it('tidies machine names', () => {
    expect(tidyName('form1[0].Page1[0].First_Name[0]')).toBe('First Name')
    expect(tidyName('dateOfBirth')).toBe('date Of Birth')
  })
})

describe('saved answers', () => {
  it('refills the same form, and says what didn’t fit another', async () => {
    const { fields } = await readForm(await form())
    const set = JSON.parse(JSON.stringify(answerSet('Jo', fields, ANSWERS)))
    expect(set.answers.ref).toBeUndefined() // read-only fields aren't answers
    const r = readAnswerSet(set, fields)!
    expect(r).toMatchObject({ sameForm: true, left: 0 })
    expect(r.answers).toMatchObject(ANSWERS)
    const other = readAnswerSet(set, fields.filter((f) => f.name !== 'site'))!
    expect(other).toMatchObject({ sameForm: false, left: 1 })
    expect(formId(fields)).toBe(formId([...fields].reverse()))
  })
  it('refuses other files and answers of the wrong kind', async () => {
    const { fields } = await readForm(await form())
    expect(readAnswerSet({ hello: 1 }, fields)).toBeNull()
    const r = readAnswerSet({ kind: 'techieshelp-form-answers', answers: { agree: 'yes', site: 'Paris', code: '123456' } }, fields)!
    expect(r).toMatchObject({ used: 1, left: 2, answers: { code: '1234' } })
  })
})

describe('marks', () => {
  const at = { page: 1, x: 0.1, y: 0.2, w: 0.3, h: 0.05, color: 'red' as const }
  const all: Mark[] = [
    { ...at, id: '1', kind: 'text', text: 'Reviewed by Jo\nSecond line', size: 12 }, { ...at, id: '2', kind: 'highlight', color: 'yellow' }, { ...at, id: '3', kind: 'underline' },
    { ...at, id: '4', kind: 'strike' }, { ...at, id: '5', kind: 'box' }, { ...at, id: '6', kind: 'arrow', h: -0.1 }, { ...at, id: '7', kind: 'stamp', text: 'APPROVED', sub: '22 December 2026' },
    { ...at, id: '8', kind: 'ink', strokes: [[[0, 0], [0.5, 1], [1, 0]], [[0.5, 0.5]]], pen: 0.05 },
  ]
  it('writes every kind into the page, on straight and turned pages', async () => {
    for (const turn of [0, 90, 180, 270]) {
      const doc = await PDFDocument.create()
      doc.addPage([595, 842]).setRotation(degrees(turn))
      const r = await fillAndMark(await doc.save(), { answers: {}, marks: all, flatten: true })
      const [t] = await textOf(r.bytes)
      expect(t).toContain('Reviewed by Jo'); expect(t).toContain('APPROVED'); expect(t).toContain('22 December 2026')
    }
  })
  it('puts text where it was placed, whatever the page’s rotation', async () => {
    const lib = await import('pdfjs-dist/legacy/build/pdf.mjs')
    for (const turn of [0, 90, 180, 270]) {
      const doc = await PDFDocument.create()
      doc.addPage([600, 800]).setRotation(degrees(turn))
      const r = await fillAndMark(await doc.save(), { answers: {}, marks: [{ ...all[0], text: 'Here' } as Mark], flatten: true })
      const task = lib.getDocument({ data: r.bytes.slice(), verbosity: 0 })
      const page = await (await task.promise).getPage(1)
      const vp = page.getViewport({ scale: 1 })
      const item = (await page.getTextContent()).items[0] as { transform: number[] }
      const [x, y] = vp.convertToViewportPoint(item.transform[4], item.transform[5])
      expect(x / vp.width, `${turn}`).toBeCloseTo(0.1, 2)
      expect(y, `${turn}`).toBeCloseTo(0.2 * vp.height + 12 * 0.95, 0)
      await task.destroy()
    }
  })
  it('says which characters the PDF font can’t draw', async () => {
    expect(await unsupportedChars('Café £5 – “ok”')).toEqual([])
    expect(await unsupportedChars('日 ok')).toEqual(['日'])
  })
  it('fits a stamp inside its box', async () => {
    const { bold } = await loadMetrics()
    const { size, subSize } = stampSizes(bold, 'APPROVED', '22 December 2026', 150, 50)
    expect(bold.widthOfTextAtSize('APPROVED', size)).toBeLessThanOrEqual(150 * 0.87)
    expect(bold.widthOfTextAtSize('22 December 2026', subSize)).toBeLessThanOrEqual(150 * 0.87)
    expect(size * 1.65).toBeLessThanOrEqual(50 * 0.75)
  })
  it('crops pen strokes to their own box', () => {
    const c = cropStrokes([[[10, 20], [30, 40]], [[20, 20]]])!
    expect(c.strokes).toEqual([[[0, 0], [1, 1]], [[0.5, 0]]])
    expect(c.ratio).toBe(1)
    expect(cropStrokes([])).toBeNull()
    expect(cropStrokes([[[0, 5], [100, 5]]])!.ratio).toBeCloseTo(0.1)
    expect(thin([[0, 0], [0.1, 0], [0.2, 0], [5, 0]], 1)).toEqual([[0, 0], [5, 0]])
    expect(arrowHead(0, 0, 100, 0, 1)).toHaveLength(2)
  })
})
