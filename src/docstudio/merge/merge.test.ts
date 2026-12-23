import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import { wordParagraphs } from '../office/docx'
import { toTable, type Table } from '../sheet/table'
import { brokenPlaceholders, check, fieldKey, fileNames, formatValue, matchFields, placeholders, rowReader, rowsToMake, type Rules } from './fields'
import { cannotCombine, combined, convertMergeFields, previewRow, readTemplate, rowFiles } from './word'

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
const r = (t: string, props = '') => `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}<w:t xml:space="preserve">${t}</w:t></w:r>`
const p = (...inner: string[]) => `<w:p>${inner.join('')}</w:p>`
const SECT = '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:cols w:space="708"/></w:sectPr>'

async function word(body: string, extra: Record<string, string> = {}, rels = ''): Promise<Uint8Array> {
  const zip = new JSZip()
  const types = Object.keys(extra).filter((f) => /^word\/\w+\.xml$/.test(f)).map((f) => `<Override PartName="/${f}" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${f.replace(/^word\/([a-z]+)\d*\.xml$/, '$1')}+xml"/>`).join('')
  zip.file('[Content_Types].xml', `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>${types}</Types>`)
  zip.file('_rels/.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
  zip.file('word/_rels/document.xml.rels', `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}</Relationships>`)
  zip.file('word/document.xml', `<w:document ${NS}><w:body>${body}</w:body></w:document>`)
  for (const [f, x] of Object.entries(extra)) zip.file(f, x)
  return zip.generateAsync({ type: 'uint8array' })
}
const part = async (b: Uint8Array, f: string) => (await (await JSZip.loadAsync(b)).file(f)?.async('string')) ?? ''
const texts = (xml: string) => wordParagraphs(xml).map((x) => x.text)

const people: Table = toTable([
  ['First name', 'Surname', 'Address 2', 'Town', 'Start date', 'Salary'],
  ['Priya', 'Shah', 'Flat 2', 'Leeds', '2027-01-04', '31250.5'],
  ['Tom', "O'Neil & Sons", '', 'York', 'soon', '28000'],
])
const reader = (t: Table, fields: string[], change: Partial<Record<string, Partial<Rules[string]>>> = {}) => {
  const rules = matchFields(fields, t.columns)
  for (const [k, v] of Object.entries(change)) rules[k] = { ...rules[k], ...v }
  return rowReader(t, rules)
}

describe('mail merge: placeholders and values', () => {
  it('finds placeholders once each, and the ones typed wrongly', () => {
    expect(placeholders('Dear {{First name}} {{ Surname }}, {{first_name}}')).toEqual(['First name', 'Surname'])
    expect(brokenPlaceholders('Dear {{First name}, from {Surname}} and {{Town}}')).toEqual(['{{First name}', '{Surname}}'])
    expect(brokenPlaceholders('Dear {{First name}}')).toEqual([])
  })
  it('matches columns whatever their capitals, spaces and underscores', () => {
    expect(fieldKey('First_Name')).toBe('first name')
    expect(matchFields(['first_name', 'Nope'], people.columns)).toEqual({ 'first name': { column: 'First name', format: 'asis', empty: '' } })
  })
  it.each([
    ['2026-12-23', 'dateLong', '23 December 2026'], ['2026-12-23 09:30', 'dateShort', '23/12/2026'], ['2026-02-30', 'dateLong', null], ['23/12/2026', 'dateLong', null],
    ['1234.5', 'pounds', '£1,234.50'], ['-5', 'pounds', '-£5.00'], ['£1,234', 'number', '1,234'], ['12345678901234567.89', 'number', '12,345,678,901,234,567.89'], ['1.005', 'pounds', '£1.01'], ['n/a', 'pounds', null], ['ab', 'upper', 'AB'],
  ] as const)('writes %s as %s: %s', (v, f, want) => expect(formatValue(v, f)).toBe(want))
  it('leaves out empty rows and rows with nothing in the chosen column', () => {
    const t = toTable([['A', 'B'], ['1', ''], ['', ''], ['2', 'x']])
    expect(rowsToMake(t, null)).toEqual({ rows: [0, 2], blank: 1, left: 0 })
    expect(rowsToMake(t, 'B')).toEqual({ rows: [2], blank: 1, left: 1 })
  })
  it('names files from a column, with a number for repeats and the row for blanks', () => {
    const t = toTable([['Name'], ['Smith'], ['SMITH'], ['a/b'], [' '], ['x']])
    expect(fileNames(t, [0, 1, 2, 3], 'Letter', 'Name')).toEqual({ names: ['Letter-Smith', 'Letter-SMITH-2', 'Letter-a-b', 'Letter-row-4'], repeats: 1, blanks: 1 })
    expect(fileNames(t, [0, 4], 'Letter', null).names).toEqual(['Letter-row-1', 'Letter-row-5'])
  })
  it('stops for a placeholder with no column, and warns about empty and odd values', () => {
    const rules = matchFields(['First name', 'Address 2', 'Start date', 'Manager'], people.columns)
    rules['start date'].format = 'dateLong'
    const c = check(['First name', 'Address 2', 'Start date', 'Manager'], people, rules, [0, 1])
    expect(c[0]).toEqual({ level: 'stop', text: 'Choose a column for {{Manager}}, or leave it blank on purpose.' })
    expect(c.map((x) => x.text).join('\n')).toMatch(/\{\{Address 2\}\} is empty in row 2\.[\s\S]*can’t be written as a date in row 2, such as “soon”[\s\S]*Not used in the template: Surname, Town, Salary\./)
    expect(check([], people, {}, [0])[0].level).toBe('stop')
  })
})

describe('mail merge: Word', () => {
  it('fills a placeholder split across runs, in the first run’s look, and escapes the value', async () => {
    const t = await readTemplate(await word(p(r('Dear {{Sur', '<w:b/>'), r('name'), r('}}, hello')) + SECT))
    expect(t.fields).toEqual(['Surname'])
    const xml = await part(await (await rowFiles(t, true))(reader(people, t.fields)(1)), 'word/document.xml')
    expect(texts(xml)).toEqual(["Dear O'Neil & Sons, hello"])
    expect(xml).toContain("<w:rPr><w:b/></w:rPr><w:t xml:space=\"preserve\">Dear O'Neil &amp; Sons</w:t>")
  })
  it('turns line breaks and tabs in a value into Word’s own, and drops characters XML can’t hold', async () => {
    const t = await readTemplate(await word(p(r('{{A}}')) + SECT))
    const xml = await part(await (await rowFiles(t, true))(() => 'one\r\ntwo\tthree\u0001'), 'word/document.xml')
    expect(texts(xml)).toEqual(['one\ntwo\tthree'])
    expect(xml).toContain('<w:br/>')
  })
  it('takes out an address line that would be blank, as a paragraph or after a line break', async () => {
    const t = await readTemplate(await word(p(r('{{First name}}')) + p(r('{{Address 2}}')) + p(r('{{Town}}')) + p(r('{{First name}}'), '<w:r><w:br/></w:r>', r('{{Address 2}}'), '<w:r><w:br/></w:r>', r('{{Town}}')) + SECT))
    const make = await rowFiles(t, true)
    expect(texts(await part(await make(reader(people, t.fields)(0)), 'word/document.xml'))).toEqual(['Priya', 'Flat 2', 'Leeds', 'Priya\nFlat 2\nLeeds'])
    expect(texts(await part(await make(reader(people, t.fields)(1)), 'word/document.xml'))).toEqual(['Tom', 'York', 'Tom\nYork'])
    expect(texts(await part(await (await rowFiles(t, false))(reader(people, t.fields)(1)), 'word/document.xml'))).toEqual(['Tom', '', 'York', 'Tom\n\nYork'])
  })
  it('never leaves a table cell without a paragraph', async () => {
    const t = await readTemplate(await word(`<w:tbl><w:tr><w:tc>${p(r('{{Address 2}}, {{Address 2}}'))}</w:tc></w:tr></w:tbl>${p(r('end'))}${SECT}`))
    const xml = await part(await (await rowFiles(t, true))(reader(people, t.fields)(1)), 'word/document.xml')
    expect(texts(xml)).toEqual(['', 'end'])
  })
  it('reads Word’s own merge fields, and removes the data source they came from', async () => {
    const simple = `<w:fldSimple w:instr=" MERGEFIELD First_name \\* MERGEFORMAT ">${r('«First_name»', '<w:i/>')}</w:fldSimple>`
    const complex = '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> MERGEFIELD "Start date" \\@ "d MMM" </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>«Start date»</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>'
    const page = '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>'
    const b = await word(p(simple, r(' starts '), complex, page) + SECT, { 'word/settings.xml': `<w:settings ${NS}><w:mailMerge><w:query w:val="SELECT * FROM C:\\Users\\a"/></w:mailMerge><w:zoom w:percent="100"/></w:settings>` })
    const t = await readTemplate(b)
    expect(t.fields).toEqual(['First_name', 'Start date'])
    expect(t.notes.join(' ')).toMatch(/2 Word merge fields were read as placeholders.*“Write as”/)
    const out = await (await rowFiles(t, true))(reader(people, t.fields, { 'start date': { format: 'dateLong' } })(0))
    const xml = await part(out, 'word/document.xml')
    expect(texts(xml)).toEqual(['Priya starts 4 January 2027'])
    expect(xml).toContain('<w:rPr><w:b/></w:rPr><w:t xml:space="preserve">4 January 2027')
    expect(xml).toContain(' PAGE ')
    expect(await part(out, 'word/settings.xml')).not.toContain('mailMerge')
  })
  it('says which of Word’s fields it can’t use, and leaves them alone', () => {
    const notes = { converted: 0, switches: 0, other: new Set<string>(), unread: 0 }
    const xml = p('<w:fldSimple w:instr="NEXT"/>', '<w:r><w:fldChar w:fldCharType="begin"/><w:instrText> IF </w:instrText></w:r><w:r><w:fldChar w:fldCharType="begin"/><w:instrText> MERGEFIELD A </w:instrText><w:fldChar w:fldCharType="end"/></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>')
    expect(convertMergeFields(xml, notes)).toBe(xml)
    expect([...notes.other].sort()).toEqual(['IF', 'NEXT'])
    expect(notes.unread).toBe(1)
  })
  it('fills headers and footnotes, accepts tracked changes and leaves comments out', async () => {
    const b = await word(p(r('Hi'), '<w:ins w:id="1">', r(' {{Town}}'), '</w:ins>', '<w:r><w:commentReference w:id="0"/></w:r>') + SECT, { 'word/header1.xml': `<w:hdr ${NS}>${p(r('For {{Surname}}'))}</w:hdr>`, 'word/comments.xml': `<w:comments ${NS}><w:comment w:id="0">${p(r('check {{Secret}}'))}</w:comment></w:comments>` }, '<Relationship Id="h" Type="x/header" Target="header1.xml"/><Relationship Id="c" Type="x/comments" Target="comments.xml"/>')
    const t = await readTemplate(b)
    expect(t.fields).toEqual(['Town', 'Surname'])
    const out = await (await rowFiles(t, true))(reader(people, t.fields)(0))
    expect(texts(await part(out, 'word/header1.xml'))).toEqual(['For Shah'])
    expect(Object.keys((await JSZip.loadAsync(out)).files)).not.toContain('word/comments.xml')
    expect(await part(out, 'word/document.xml')).not.toMatch(/w:ins|comment/)
  })
  it('marks what came from the data in the preview, and leaves unsettled placeholders as written', async () => {
    const t = await readTemplate(await word(p(r('Dear {{First name}}, {{Manager}}')) + SECT))
    expect(previewRow(t, reader(people, t.fields)(0), true)).toEqual([{ part: 'body', runs: [{ text: 'Dear ', value: false }, { text: 'Priya', value: true }, { text: ', {{Manager}}', value: false }] }])
  })
})

describe('mail merge: one document for every row', () => {
  const HDR = '<w:headerReference w:type="default" r:id="h"/>'
  const numbering = `<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/></w:lvl></w:abstractNum><w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>`
  const item = (id: number, t: string) => `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="${id}"/></w:numPr></w:pPr>${r(t)}</w:p>`
  const make = async () => {
    const body = `<w:p><w:bookmarkStart w:id="7" w:name="top"/>${r('{{First name}}')}<w:bookmarkEnd w:id="7"/><w:r><w:footnoteReference w:id="2"/></w:r></w:p>${item(1, 'one')}${item(2, 'dot')}<w:p><w:hyperlink w:anchor="top">${r('up')}</w:hyperlink></w:p>${SECT.replace('<w:pgSz', `${HDR}<w:type w:val="continuous"/><w:pgSz`)}`
    const notes = `<w:footnotes ${NS}><w:footnote w:type="separator" w:id="-1">${p()}</w:footnote><w:footnote w:id="2">${p(r('Note for {{Surname}}'))}</w:footnote></w:footnotes>`
    const b = await word(body, { 'word/header1.xml': `<w:hdr ${NS}><w:p>${r('{{Surname}} page ')}<w:fldSimple w:instr=" NUMPAGES "/></w:p></w:hdr>`, 'word/footnotes.xml': notes, 'word/numbering.xml': numbering }, '<Relationship Id="h" Type="x/header" Target="header1.xml"/>')
    const t = await readTemplate(b)
    return { t, out: await combined(t, [0, 1, 0].map(reader(people, t.fields)), true) }
  }
  it('gives each row its own section, header, notes, list numbers and bookmarks', async () => {
    const { t, out } = await make()
    const xml = await part(out, 'word/document.xml')
    expect(texts(xml).filter((x) => /Priya|Tom/.test(x))).toEqual(['Priya', 'Tom', 'Priya'])
    expect(xml.match(/<w:sectPr/g)).toHaveLength(3)
    expect(xml.match(/<w:pgNumType w:start="1"\/><w:cols/g)).toHaveLength(3)
    expect(xml.match(/<w:type w:val="nextPage"\/>/g)).toHaveLength(3)
    // Section settings sit in the last paragraph, so no blank line is added.
    expect(texts(xml)).toHaveLength(12)
    expect([...xml.matchAll(/headerReference[^>]*r:id="([^"]+)"/g)].map((m) => m[1])).toEqual(['hrow1', 'hrow2', 'hrow3'])
    expect(texts(await part(out, 'word/header1-row2.xml'))).toEqual(["O'Neil & Sons page "])
    expect(await part(out, 'word/header1-row2.xml')).toContain('SECTIONPAGES')
    expect([...xml.matchAll(/footnoteReference w:id="(\d+)"/g)].map((m) => m[1])).toEqual(['2', '5', '8'])
    expect(texts(await part(out, 'word/footnotes.xml'))).toEqual(['', 'Note for Shah', "Note for O'Neil & Sons", 'Note for Shah'])
    expect([...xml.matchAll(/numId w:val="(\d+)"/g)].map((m) => m[1])).toEqual(['1', '2', '3', '2', '4', '2'])
    expect((await part(out, 'word/numbering.xml')).match(/<w:num /g)).toHaveLength(4)
    expect([...xml.matchAll(/w:name="([^"]+)"/g)].map((m) => m[1])).toEqual(['top', 'top_2', 'top_3'])
    expect([...xml.matchAll(/w:anchor="([^"]+)"/g)].map((m) => m[1])).toEqual(['top', 'top_2', 'top_3'])
    expect(new Set([...xml.matchAll(/bookmarkStart w:id="(\d+)"/g)].map((m) => m[1])).size).toBe(3)
    // The template can be used again: making a document doesn't change it.
    expect(texts(t.parts.find((x) => /header/.test(x.file))!.xml)).toEqual(['{{Surname}} page '])
    expect(await t.pkg.read('word/header1.xml')).toContain('NUMPAGES')
    expect(await part(await (await rowFiles(t, true))(reader(people, t.fields)(0)), 'word/header1.xml')).toContain(' NUMPAGES ')
  })
  it('won’t combine a template whose later sections add a header', async () => {
    const t = await readTemplate(await word(`<w:p><w:pPr><w:sectPr/></w:pPr>${r('{{Town}}')}</w:p>${p(r('b'))}<w:sectPr>${HDR}</w:sectPr>`))
    expect(cannotCombine(t)).toMatch(/one file per row/)
    await expect(combined(t, [() => 'x'], true)).rejects.toThrow()
  })
  it('makes 1,000 letters in one document quickly', async () => {
    const { t } = await make()
    const start = performance.now()
    const out = await combined(t, Array.from({ length: 1000 }, () => reader(people, t.fields)(1)), true)
    expect(texts(await part(out, 'word/document.xml')).filter((x) => x === 'Tom')).toHaveLength(1000)
    expect(performance.now() - start).toBeLessThan(15000)
  })
})
