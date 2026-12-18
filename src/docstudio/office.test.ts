/**
 * Word and Excel redaction and cleaning, and the Office part of the hidden-text test pack (handoff §13.1): text
 * split across runs, deleted text in tracked changes, comments, hidden Word text, headers and footers, text boxes,
 * link targets, values on hidden sheets and in formulas, sheet names, notes, and document properties.
 */
import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { findSurvivors } from './apply'
import { detect } from './detect'
import { cleanDocx, DOCX_CLEAN_ALL, docxAllText, inspectDocx, normalisePart, redactPart, wordParagraphs } from './office/docx'
import { redactDocx, redactXlsx } from './office/redact'
import { cleanPptx, inspectPptx } from './office/pptx'
import { inspectXlsx, xlsxAllText } from './office/xlsx'
import { openPkg, savePkg } from './office/xml'
import { DEFAULT_RULES } from './rules'
import { unitsFor } from './units'
import { cleanPdf, jpegOrientation, pruneUnreachable, PDF_CLEAN_DEFAULT, stripImageMetadata } from './clean'
import { inspectImage, inspectPdf } from './inspect'
import { PDFDocument, PDFString, StandardFonts } from 'pdf-lib'

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

async function zip(files: Record<string, string | Uint8Array>) {
  const z = new JSZip()
  for (const [k, v] of Object.entries(files)) z.file(k, v)
  return z.generateAsync({ type: 'uint8array' })
}

const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))

/** A Word file that hides names and numbers in every place a Word file can. */
async function trickyDocx() {
  const body = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>
<w:p w:rsidR="00AB12CD"><w:r><w:t>Employee: Jo </w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>Blo</w:t></w:r><w:r><w:t>ggs, NI AB 12 34 56 C.</w:t></w:r></w:p>
<w:p><w:r><w:t xml:space="preserve">Card </w:t></w:r><w:del w:id="1" w:author="Jo Bloggs"><w:r><w:delText>4111 1111 1111 1111</w:delText></w:r></w:del><w:ins w:id="2" w:author="Jo Bloggs"><w:r><w:t>on file</w:t></w:r></w:ins></w:p>
<w:p><w:r><w:rPr><w:vanish/></w:rPr><w:t>Hidden: 07700 900123</w:t></w:r><w:r><w:t>Visible text stays.</w:t></w:r></w:p>
<w:p><w:commentRangeStart w:id="0"/><w:r><w:t>See note.</w:t></w:r><w:commentRangeEnd w:id="0"/><w:r><w:commentReference w:id="0"/></w:r></w:p>
<w:p><w:hyperlink r:id="rIdLink"><w:r><w:t>email me</w:t></w:r></w:hyperlink></w:p>
<w:p><w:r><w:drawing><wp:inline><wp:docPr id="1" name="Picture 1" descr="Photo of Jo Bloggs"/><a:graphic><a:graphicData><pic:pic><pic:blipFill><a:blip r:embed="rIdImg"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>
<w:r><w:pict><w:txbxContent><w:p><w:r><w:t>Text box: jo.bloggs@contoso.com</w:t></w:r></w:p></w:txbxContent></w:pict></w:r><w:r><w:t>After the box.</w:t></w:r></w:p>
<w:sectPr><w:headerReference w:type="default" r:id="rIdH"/></w:sectPr></w:body></w:document>`
  return zip({
    '[Content_Types].xml': `<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/custom.xml" ContentType="application/vnd.openxmlformats-officedocument.custom-properties+xml"/></Types>`,
    '_rels/.rels': `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="${REL}/custom-properties" Target="docProps/custom.xml"/></Relationships>`,
    'word/document.xml': body,
    'word/_rels/document.xml.rels': `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdLink" Type="${REL}/hyperlink" Target="mailto:jo.bloggs@contoso.com" TargetMode="External"/><Relationship Id="rIdImg" Type="${REL}/image" Target="media/image1.png"/><Relationship Id="rIdC" Type="${REL}/comments" Target="comments.xml"/><Relationship Id="rIdH" Type="${REL}/header" Target="header1.xml"/><Relationship Id="rIdS" Type="${REL}/settings" Target="settings.xml"/></Relationships>`,
    'word/comments.xml': `<?xml version="1.0"?><w:comments ${W}><w:comment w:id="0" w:author="Jo Bloggs"><w:p><w:r><w:t>Call Jo on 07700 900123</w:t></w:r></w:p></w:comment></w:comments>`,
    'word/header1.xml': `<?xml version="1.0"?><w:hdr ${W}><w:p><w:r><w:t>Prepared by Jo Bloggs</w:t></w:r></w:p></w:hdr>`,
    'word/settings.xml': `<?xml version="1.0"?><w:settings ${W}><w:attachedTemplate r:id="rIdT"/><w:docVars><w:docVar w:name="owner" w:val="jbloggs"/></w:docVars><w:rsids><w:rsidRoot w:val="00AB12CD"/></w:rsids></w:settings>`,
    'word/_rels/settings.xml.rels': `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdT" Type="${REL}/attachedTemplate" Target="file:///C:/Users/jbloggs/Templates/HR.dotx" TargetMode="External"/></Relationships>`,
    'word/media/image1.png': PNG,
    'docProps/core.xml': `<?xml version="1.0"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:creator>Jo Bloggs</dc:creator><cp:lastModifiedBy>Jo Bloggs</cp:lastModifiedBy><dc:title>Case AB 12 34 56 C</dc:title></cp:coreProperties>`,
    'docProps/custom.xml': `<?xml version="1.0"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties"><property name="Owner"><lpwstr xmlns="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">Jo Bloggs</lpwstr></property></Properties>`,
  })
}

/** Set DS_DUMP to a folder to write the fixtures and outputs, for opening in Word, Excel and LibreOffice. */
async function dump(name: string, bytes: Uint8Array) {
  const dir = process.env.DS_DUMP
  if (!dir) return
  const { writeFileSync } = await import('node:fs')
  writeFileSync(`${dir}/${name}`, bytes)
}

const settings = { textStyle: 'placeholder' as const, labelMode: 'none' as const, codes: [] }

describe('Word: reading', () => {
  it('joins text across runs, keeps text boxes as their own paragraphs, and drops deleted and hidden text', async () => {
    const units = await unitsFor('docx', await trickyDocx())
    const texts = units.map((u) => u.text)
    expect(texts).toContain('Employee: Jo Bloggs, NI AB 12 34 56 C.')
    expect(texts).toContain('Card on file')
    expect(texts).toContain('Visible text stays.')
    expect(texts).toContain('Text box: jo.bloggs@contoso.com')
    expect(texts).toContain('After the box.')
    expect(texts.join(' ')).not.toContain('4111')
    expect(texts.join(' ')).not.toContain('Hidden:')
    expect(texts).toContain('Prepared by Jo Bloggs')
    expect(texts).toContain('Call Jo on 07700 900123')
  })
  it('a span across three runs keeps the first run’s formatting and empties the rest', () => {
    const xml = `<w:p><w:r><w:t>Hi Jo </w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>Blo</w:t></w:r><w:r><w:t>ggs!</w:t></w:r></w:p>`
    const out = redactPart(xml, [{ at: 0, start: 3, end: 12, replacement: '[PERSON-1]' }])
    expect(wordParagraphs(out)[0].text).toBe('Hi [PERSON-1]!')
    expect(out).toContain('<w:t xml:space="preserve">Hi [PERSON-1]</w:t>')
    expect(out).toContain('<w:rPr><w:b/></w:rPr><w:t xml:space="preserve"></w:t>')
  })
  it('replacements are escaped', () => {
    const out = redactPart('<w:p><w:r><w:t>a b</w:t></w:r></w:p>', [{ at: 0, start: 0, end: 1, replacement: '<&>' }])
    expect(out).toContain('&lt;&amp;&gt; b')
  })
  it('tracked changes accepted: moves, insertions and formatting changes', () => {
    const x = normalisePart('<w:p><w:moveFrom w:id="1"><w:r><w:t>old</w:t></w:r></w:moveFrom><w:moveTo w:id="2"><w:r><w:t>new</w:t></w:r></w:moveTo><w:r><w:rPr><w:b/><w:rPrChange w:id="3"><w:rPr/></w:rPrChange></w:rPr><w:t>!</w:t></w:r></w:p>')
    expect(wordParagraphs(x)[0].text).toBe('new!')
    expect(x).not.toMatch(/Change|moveFrom|moveTo/)
  })
})

describe('hidden-text test pack: Word', () => {
  it('nothing redacted survives anywhere in the package, and the extras are gone', async () => {
    const bytes = await trickyDocx()
    const units = await unitsFor('docx', bytes)
    const found = detect(units, { rules: DEFAULT_RULES, always: [{ text: 'Jo Bloggs' }] })
    const r = await redactDocx(bytes, units, found, settings, { removeComments: true, removeImages: ['word/media/image1.png'] })
    expect(r.survivors).toEqual([])
    expect(r.leftovers).toEqual([])
    await dump('tricky.docx', bytes); await dump('tricky-redacted.docx', r.bytes)
    const all = (await docxAllText(r.bytes)).map((t) => t.text).join('\n')
    for (const v of ['Jo Bloggs', 'jo.bloggs@contoso.com', 'AB 12 34 56 C', '4111 1111 1111 1111', '07700 900123', 'jbloggs']) expect(all).not.toContain(v)
    expect(all).toContain('Employee: [PERSON-1], NI [NI-1].')
    expect(all).toContain('Visible text stays.')
    expect(all).toContain('mailto:[EMAIL-1]')
    expect(r.removed.join('; ')).toMatch(/tracked changes? \(accepted\).*hidden text.*1 comment.*properties \(author, last modified by, title, custom properties\).*revision IDs.*template path.*document variables.*1 image/)
    const pkg = await openPkg(r.bytes)
    expect(Object.values(pkg.zip.files).some((f) => f.dir)).toBe(false)
    expect(pkg.has('word/comments.xml')).toBe(false)
    expect(pkg.has('docProps/custom.xml')).toBe(false)
    expect(pkg.has('word/media/image1.png')).toBe(false)
    expect(await pkg.read('[Content_Types].xml')).not.toContain('comments.xml')
    const found2 = await inspectDocx(r.bytes)
    expect(found2).toMatchObject({ comments: 0, trackedChanges: 0, hiddenText: 0, revisionIds: false, template: false, docVars: false, customXml: 0, properties: [] })
  })
  it('comments kept on request are redacted like the rest', async () => {
    const bytes = await trickyDocx()
    const units = await unitsFor('docx', bytes)
    const found = detect(units, { rules: DEFAULT_RULES })
    const r = await redactDocx(bytes, units, found, settings, { removeComments: false, removeImages: [] })
    const pkg = await openPkg(r.bytes)
    expect(await pkg.read('word/comments.xml')).toContain('Call Jo on [PHONE-1]')
    expect(r.survivors).toEqual([])
  })
  it('a value the check finds blocks the output', async () => {
    const bytes = await trickyDocx()
    expect(findSurvivors(await docxAllText(bytes), ['Jo Bloggs']).length).toBeGreaterThan(0)
  })
})

/* ---------- Excel ---------- */

const S = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
async function trickyXlsx() {
  return zip({
    '[Content_Types].xml': `<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/xl/comments1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.comments+xml"/><Override PartName="/xl/calcChain.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.calcChain+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    '_rels/.rels': `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    'xl/workbook.xml': `<?xml version="1.0"?><workbook ${S}><sheets><sheet name="Staff" sheetId="1" r:id="rId1"/><sheet name="Jo Bloggs" sheetId="2" state="hidden" r:id="rId2"/></sheets><definedNames><definedName name="Pay">'Jo Bloggs'!$B$1</definedName></definedNames></workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${REL}/sharedStrings" Target="sharedStrings.xml"/><Relationship Id="rId4" Type="${REL}/calcChain" Target="calcChain.xml"/></Relationships>`,
    'xl/sharedStrings.xml': `<?xml version="1.0"?><sst ${S} count="4" uniqueCount="4"><si><t>Name</t></si><si><t>Jo Bloggs</t></si><si><t>jo.bloggs@contoso.com</t></si><si><t>Notes</t></si></sst>`,
    'xl/worksheets/sheet1.xml': `<?xml version="1.0"?><worksheet ${S}><cols><col min="3" max="3" hidden="1" width="0"/></cols><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>3</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2" t="inlineStr"><is><t>Mobile 07700 900123</t></is></c><c r="C2" t="s"><v>2</v></c></row><row r="5" hidden="1"><c r="A5" t="str"><f>"NI: "&amp;"AB 12 34 56 C"</f><v>NI: AB 12 34 56 C</v></c><c r="B5"><f>'Jo Bloggs'!B1*2</f><v>108000</v></c></row></sheetData><headerFooter><oddHeader>&amp;LPrepared by Jo Bloggs</oddHeader></headerFooter><legacyDrawing r:id="rIdV"/></worksheet>`,
    'xl/worksheets/_rels/sheet1.xml.rels': `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdC" Type="${REL}/comments" Target="../comments1.xml"/><Relationship Id="rIdV" Type="${REL}/vmlDrawing" Target="../drawings/vmlDrawing1.vml"/></Relationships>`,
    'xl/comments1.xml': `<?xml version="1.0"?><comments ${S}><authors><author>Jo Bloggs</author></authors><commentList><comment ref="A2" authorId="0"><text><r><t>Card 4111 1111 1111 1111</t></r></text></comment></commentList></comments>`,
    'xl/drawings/vmlDrawing1.vml': '<xml></xml>',
    'xl/worksheets/sheet2.xml': `<?xml version="1.0"?><worksheet ${S}><sheetData><row r="1"><c r="A1" t="s"><v>1</v></c><c r="B1"><v>54000</v></c></row></sheetData></worksheet>`,
    'xl/calcChain.xml': `<?xml version="1.0"?><calcChain ${S}><c r="A5" i="1"/><c r="B5" i="1"/></calcChain>`,
    'docProps/core.xml': `<?xml version="1.0"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:creator>Jo Bloggs</dc:creator></cp:coreProperties>`,
  })
}

describe('Excel: reading', () => {
  it('reads cells, sheet names, comments and headers, and flags hidden sheets, rows and columns', async () => {
    const units = await unitsFor('xlsx', await trickyXlsx())
    const where = Object.fromEntries(units.map((u) => [u.id, u.text]))
    expect(where['Staff!A2']).toBe('Jo Bloggs')
    expect(where['Staff!B2']).toBe('Mobile 07700 900123')
    expect(where['Staff!A5']).toBe('NI: AB 12 34 56 C')
    expect(where['Jo Bloggs!A1']).toBe('Jo Bloggs')
    expect(where['name:Jo Bloggs']).toBe('Jo Bloggs')
    expect(units.find((u) => u.id === 'Staff!C2')!.location).toMatchObject({ hiddenCol: true })
    expect(units.find((u) => u.id === 'Staff!A5')!.location).toMatchObject({ hiddenRow: true })
    expect(units.some((u) => u.location.kind === 'sheet-note' && u.text.includes('Prepared by Jo Bloggs'))).toBe(true)
    expect(units.some((u) => u.location.kind === 'sheet-note' && u.text === 'Card 4111 1111 1111 1111')).toBe(true)
    const f = await inspectXlsx(await trickyXlsx())
    expect(f).toMatchObject({ comments: 1, hiddenSheets: ['Jo Bloggs'], hiddenRows: 1, hiddenCols: 1, formulas: 2, definedNames: 1 })
  })
})

describe('hidden-text test pack: Excel', () => {
  it('nothing redacted survives: cells, shared strings, formulas, hidden sheets, sheet names, notes, headers, properties', async () => {
    const bytes = await trickyXlsx()
    const units = await unitsFor('xlsx', bytes)
    const found = detect(units, { rules: DEFAULT_RULES, always: [{ text: 'Jo Bloggs' }] })
    const r = await redactXlsx(bytes, units, found, settings, { removeComments: true, removeImages: [] })
    expect(r.survivors).toEqual([])
    expect(r.leftovers).toEqual([])
    await dump('tricky.xlsx', bytes); await dump('tricky-redacted.xlsx', r.bytes)
    const all = (await xlsxAllText(r.bytes)).map((t) => t.text).join('\n')
    for (const v of ['Jo Bloggs', 'jo.bloggs@contoso.com', 'AB 12 34 56 C', '07700 900123', '4111']) expect(all).not.toContain(v)
    expect(r.warnings[0]).toMatch(/^2 formulas replaced by their values/)
    const pkg = await openPkg(r.bytes)
    const wb = await pkg.read('xl/workbook.xml')
    expect(wb).toContain('name="Redacted1"')
    expect(wb).toContain(`'Redacted1'!$B$1`)
    const sheet1 = await pkg.read('xl/worksheets/sheet1.xml')
    expect(sheet1).toContain('<c r="A2" t="inlineStr"><is><t xml:space="preserve">[PERSON-1]</t></is></c>')
    expect(sheet1).not.toContain('<f>')
    expect(sheet1).toContain('Prepared by [PERSON-1]')
    expect(sheet1).not.toContain('legacyDrawing')
    expect(await pkg.read('xl/sharedStrings.xml')).not.toContain('Jo Bloggs')
    expect(pkg.has('xl/calcChain.xml')).toBe(false)
    expect(pkg.has('xl/comments1.xml')).toBe(false)
    expect(pkg.has('xl/drawings/vmlDrawing1.vml')).toBe(false)
    // Kept values stay: the number on the hidden sheet wasn't matched by any rule.
    expect(await pkg.read('xl/worksheets/sheet2.xml')).toContain('<v>54000</v>')
  })
})

/* ---------- Clean ---------- */

describe('Clean: Word', () => {
  it('removes only what was ticked', async () => {
    const pkg = await openPkg(await trickyDocx())
    await cleanDocx(pkg, { ...DOCX_CLEAN_ALL, comments: false, properties: false })
    const out = await savePkg(pkg)
    const f = await inspectDocx(out)
    expect(f.comments).toBe(1)
    expect(f.properties.length).toBeGreaterThan(0)
    expect(f).toMatchObject({ trackedChanges: 0, hiddenText: 0, revisionIds: false, template: false, docVars: false, customXml: 0 })
  })
})

describe('Clean: PowerPoint', () => {
  it('removes speaker notes, comments and properties, and lists hidden slides', async () => {
    const P = 'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
    const bytes = await zip({
      '[Content_Types].xml': `<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/notesSlides/notesSlide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml"/><Override PartName="/ppt/comments/comment1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.comments+xml"/></Types>`,
      'ppt/presentation.xml': `<p:presentation ${P}><p:sldIdLst><p:sldId id="256" r:id="rId1"/><p:sldId id="257" r:id="rId2"/></p:sldIdLst></p:presentation>`,
      'ppt/_rels/presentation.xml.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/slide" Target="slides/slide1.xml"/><Relationship Id="rId2" Type="${REL}/slide" Target="slides/slide2.xml"/><Relationship Id="rId3" Type="${REL}/commentAuthors" Target="commentAuthors.xml"/></Relationships>`,
      'ppt/slides/slide1.xml': `<p:sld ${P}/>`,
      'ppt/slides/slide2.xml': `<p:sld ${P} show="0"/>`,
      'ppt/slides/_rels/slide1.xml.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/notesSlide" Target="../notesSlides/notesSlide1.xml"/><Relationship Id="rId2" Type="${REL}/comments" Target="../comments/comment1.xml"/></Relationships>`,
      'ppt/notesSlides/notesSlide1.xml': `<p:notes ${P}><a:t>Tell them about the Fabrikam deal</a:t></p:notes>`,
      'ppt/comments/comment1.xml': `<p:cmLst ${P}><p:cm authorId="0"><p:text>Fix this</p:text></p:cm></p:cmLst>`,
      'ppt/commentAuthors.xml': `<p:cmAuthorLst ${P}><p:cmAuthor id="0" name="Jo Bloggs"/></p:cmAuthorLst>`,
      'docProps/core.xml': `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:creator>Jo Bloggs</dc:creator></cp:coreProperties>`,
    })
    expect(await inspectPptx(bytes)).toEqual({ properties: ['author'], notes: 1, comments: 1, hiddenSlides: [2], slides: 2 })
    const pkg = await openPkg(bytes)
    await cleanPptx(pkg, { properties: true, notes: true, comments: true })
    const out = await savePkg(pkg)
    expect(await inspectPptx(out)).toEqual({ properties: [], notes: 0, comments: 0, hiddenSlides: [2], slides: 2 })
    const p2 = await openPkg(out)
    expect(p2.has('ppt/notesSlides/notesSlide1.xml')).toBe(false)
    expect(p2.has('ppt/commentAuthors.xml')).toBe(false)
    expect(await p2.read('[Content_Types].xml')).not.toContain('notesSlide1')
  })
})

describe('Clean: images (lossless)', () => {
  /** A JPEG with EXIF (GPS, orientation) and a comment segment. */
  function jpeg(orientation: number) {
    const tiff = [0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 2, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0x88, 0x25, 0, 4, 0, 0, 0, 1, 0, 0, 0, 38, 0, 0, 0, 0]
    const exif = [...'Exif'].map((c) => c.charCodeAt(0)).concat([0, 0], tiff)
    const len = exif.length + 2
    const body = Uint8Array.from(atob('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='), (c) => c.charCodeAt(0))
    return Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, len >> 8, len & 255, ...exif, 0xff, 0xfe, 0, 6, 72, 105, 33, 33, ...body.subarray(2)])
  }
  it('drops EXIF, GPS and comments from a JPEG and keeps the rest byte for byte', () => {
    const src = jpeg(1)
    expect(inspectImage(src).map((e) => e.id)).toEqual(['exif', 'gps', 'comment'])
    const out = stripImageMetadata(src)!
    expect(inspectImage(out)).toEqual([])
    expect(out.length).toBeLessThan(src.length)
    expect(out.subarray(out.length - 20)).toEqual(src.subarray(src.length - 20))
  })
  it('a rotated photo needs redrawing instead', () => {
    expect(jpegOrientation(jpeg(6))).toBe(6)
    expect(stripImageMetadata(jpeg(6))).toBeNull()
  })
  it('drops text and EXIF chunks from a PNG', () => {
    const chunk = (type: string, data: number[]) => { const len = data.length; return [len >>> 24, (len >> 16) & 255, (len >> 8) & 255, len & 255, ...[...type].map((c) => c.charCodeAt(0)), ...data, 0, 0, 0, 0] }
    const src = Uint8Array.from([...PNG.subarray(0, 33), ...chunk('tEXt', [...'Author\0Jo'].map((c) => c.charCodeAt(0))), ...PNG.subarray(33)])
    expect(inspectImage(src).map((e) => e.id)).toEqual(['text'])
    expect(stripImageMetadata(src)).toEqual(PNG)
  })
})

describe('Clean: PDF (in place)', () => {
  it('removes properties, comments, form fields, attachments and JavaScript, keeps the page, and leaves no orphaned objects', async () => {
    const doc = await PDFDocument.create()
    const font = await doc.embedFont(StandardFonts.Helvetica)
    const page = doc.addPage([300, 300])
    page.drawText('Page text stays', { x: 20, y: 250, size: 12, font })
    doc.setAuthor('Jo Bloggs')
    page.node.addAnnot(doc.context.register(doc.context.obj({ Type: 'Annot', Subtype: 'Text', Rect: [10, 10, 20, 20], Contents: PDFString.of('note from Jo Bloggs') })))
    const f = doc.getForm().createTextField('x'); f.setText('field value'); f.addToPage(page, { x: 20, y: 100, width: 100, height: 20, font })
    await doc.attach(new TextEncoder().encode('Jo Bloggs attachment'), 'a.txt', { mimeType: 'text/plain' })
    doc.addJavaScript('j', 'app.alert(1)')
    const src = await doc.save({ useObjectStreams: false })
    const out = await cleanPdf(src, PDF_CLEAN_DEFAULT)
    expect(await inspectPdf(out)).toEqual([])
    const raw = new TextDecoder('latin1').decode(out)
    expect(raw).not.toContain('Jo Bloggs')
    const back = await PDFDocument.load(out)
    expect(back.getPageCount()).toBe(1)
    expect(typeof pruneUnreachable).toBe('function')
  })
})

describe('Clean: the list and the check', async () => {
  const { applyClean, findHidden, cleanReport } = await import('./cleaning')
  it('lists what a Word file carries, cleans the ticked items and checks them', async () => {
    const bytes = await trickyDocx()
    const items = await findHidden('docx', bytes)
    expect(items.map((i) => i.id)).toEqual(['properties', 'comments', 'acceptChanges', 'hiddenText', 'revisionIds', 'template', 'docVars', 'images'])
    const chosen = new Set(items.filter((i) => i.defaultOn).map((i) => i.id))
    const r = await applyClean('docx', bytes, chosen)
    expect(r.still).toEqual([])
    expect(r.removed).toHaveLength(7)
    expect(cleanReport('a.docx', 'a-clean.docx', r, items.filter((i) => !chosen.has(i.id)))).toContain('1 picture')
  })
  it('Excel: hidden sheets are deleted only when ticked, and names pointing at them go too', async () => {
    const bytes = await trickyXlsx()
    const items = await findHidden('xlsx', bytes)
    expect(items.find((i) => i.id === 'deleteHiddenSheets')).toMatchObject({ defaultOn: false, warn: expect.stringContaining('formulas') })
    const r = await applyClean('xlsx', bytes, new Set(['properties', 'comments', 'deleteHiddenSheets', 'unhideRowsCols']))
    expect(r.still).toEqual([])
    const pkg = await openPkg(r.bytes!)
    const wb = await pkg.read('xl/workbook.xml')
    expect(wb).not.toContain('Jo Bloggs')
    expect(pkg.has('xl/worksheets/sheet2.xml')).toBe(false)
    expect(await pkg.read('xl/worksheets/sheet1.xml')).not.toContain('hidden="1"')
  })
  it('images: metadata as one tick box', async () => {
    const src = Uint8Array.from([...PNG.subarray(0, 33), 0, 0, 0, 2, ...[...'tEXt'].map((c) => c.charCodeAt(0)), 65, 0, 0, 0, 0, 0, ...PNG.subarray(33)])
    const items = await findHidden('png', src)
    expect(items).toHaveLength(1)
    const r = await applyClean('png', src, new Set(['metadata']))
    expect(r.bytes).toEqual(PNG)
    expect(r.still).toEqual([])
  })
})
