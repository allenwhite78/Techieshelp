/**
 * Post-processing for docx-js output: the parts of a proper Word template that docx-js can't write.
 * Theme colours and fonts, the TH Grid table style, numbered headings linked to the heading styles,
 * content controls for [prompts], template file properties and the .dotx content type.
 */
import JSZip from 'jszip'
import { HOUSE, THEME_COLOURS, patchTheme } from './house'

/** Marks a run whose text should become a plain-text content control. Never appears in output. */
export const CC = '⟦cc⟧'

const W_MAIN = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'
const W_TEMPLATE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.template.main+xml'

const xmlEscape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Hex colour → theme slot, so recolouring the theme recolours the document. */
const SLOT_FOR: Record<string, string> = {
  [THEME_COLOURS.dk1]: 'text1',
  [THEME_COLOURS.dk2]: 'text2',
  [THEME_COLOURS.accent1]: 'accent1',
  [THEME_COLOURS.accent5]: 'accent5',
}

/** Fonts → theme fonts (Body/Headings in Word's font list). */
function themeFonts(xml: string): string {
  const face = (f: string) => new RegExp(`<w:rFonts w:ascii="${f}" w:cs="${f}" w:eastAsia="${f}" w:hAnsi="${f}"/>`, 'g')
  return xml
    .replace(face(HOUSE.headFont), '<w:rFonts w:asciiTheme="majorHAnsi" w:hAnsiTheme="majorHAnsi" w:eastAsiaTheme="majorEastAsia" w:cstheme="majorBidi"/>')
    .replace(face(HOUSE.bodyFont), '<w:rFonts w:asciiTheme="minorHAnsi" w:hAnsiTheme="minorHAnsi" w:eastAsiaTheme="minorEastAsia" w:cstheme="minorBidi"/>')
    .replace(face(HOUSE.monoFont), `<w:rFonts w:ascii="${HOUSE.monoFont}" w:hAnsi="${HOUSE.monoFont}" w:cs="${HOUSE.monoFallback}" w:eastAsia="${HOUSE.monoFallback}"/>`)
}

function themeColours(xml: string): string {
  return xml.replace(/<w:color w:val="([0-9A-Fa-f]{6})"\/>/g, (m, hex: string) => {
    const slot = SLOT_FOR[hex.toUpperCase()]
    return slot ? `<w:color w:val="${hex.toUpperCase()}" w:themeColor="${slot}"/>` : m
  })
}

const HEADING_NUM_ID = 90
const HEADING_ABSTRACT_ID = 90

/** 1, 1.1, 1.1.1, 1.1.1.1 linked to Heading 1–4 (w:pStyle in the level, w:numPr in the style). */
function headingNumbering(): { abstract: string; num: string } {
  const lvl = (i: number) => {
    const text = Array.from({ length: i + 1 }, (_, k) => `%${k + 1}`).join('.')
    return `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:pStyle w:val="Heading${i + 1}"/><w:lvlText w:val="${text}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${[567, 709, 851, 992][i]}" w:hanging="${[567, 709, 851, 992][i]}"/></w:pPr></w:lvl>`
  }
  const rest = [4, 5, 6, 7, 8].map((i) => `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="none"/><w:lvlText w:val=""/><w:lvlJc w:val="left"/></w:lvl>`).join('')
  return {
    abstract: `<w:abstractNum w:abstractNumId="${HEADING_ABSTRACT_ID}"><w:multiLevelType w:val="multilevel"/><w:name w:val="TH Headings"/>${[0, 1, 2, 3].map(lvl).join('')}${rest}</w:abstractNum>`,
    num: `<w:num w:numId="${HEADING_NUM_ID}"><w:abstractNumId w:val="${HEADING_ABSTRACT_ID}"/></w:num>`,
  }
}

function patchNumbering(xml: string): string {
  const { abstract, num } = headingNumbering()
  // abstractNums must all come before nums.
  const firstNum = xml.indexOf('<w:num ')
  if (firstNum < 0) return xml.replace('</w:numbering>', `${abstract}${num}</w:numbering>`)
  return `${xml.slice(0, firstNum)}${abstract}${xml.slice(firstNum)}`.replace('</w:numbering>', `${num}</w:numbering>`)
}

const TH_GRID = `<w:style w:type="table" w:styleId="THGrid"><w:name w:val="TH Grid"/><w:basedOn w:val="TableNormal"/><w:uiPriority w:val="59"/><w:qFormat/><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr><w:rPr><w:sz w:val="20"/></w:rPr><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="${HOUSE.line}"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="${HOUSE.line}"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="${HOUSE.line}"/></w:tblBorders><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblStylePr w:type="firstRow"><w:rPr><w:b/><w:color w:val="${HOUSE.ink}" w:themeColor="text1"/></w:rPr><w:tblPr/><w:tcPr><w:tcBorders><w:bottom w:val="single" w:sz="8" w:space="0" w:color="${HOUSE.cyan}" w:themeColor="accent1"/></w:tcBorders><w:shd w:val="clear" w:color="auto" w:fill="${HOUSE.cyanTint}"/></w:tcPr></w:tblStylePr></w:style>`

const PLACEHOLDER_TEXT = `<w:style w:type="character" w:styleId="PlaceholderText"><w:name w:val="Placeholder Text"/><w:uiPriority w:val="99"/><w:semiHidden/><w:rPr><w:color w:val="${HOUSE.cyan}" w:themeColor="accent1"/></w:rPr></w:style>`

function patchStyles(xml: string): string {
  let out = themeColours(themeFonts(xml))
  // Link Heading 1–4 to the numbering.
  for (let i = 1; i <= 4; i++) {
    const re = new RegExp(`(<w:style w:type="paragraph" w:styleId="Heading${i}"[^>]*>[\\s\\S]*?<w:pPr>)([\\s\\S]*?)(</w:pPr>)`)
    if (!re.test(out)) throw new Error(`Heading${i} style missing`)
    // Schema order: keepNext, keepLines, then numPr, then the rest.
    out = out.replace(re, (_m, open: string, body: string, close: string) => `${open}<w:keepNext/><w:keepLines/><w:numPr><w:ilvl w:val="${i - 1}"/><w:numId w:val="${HEADING_NUM_ID}"/></w:numPr>${body.replace(/<w:keep(Next|Lines)\/>/g, '')}${close}`)
  }
  // Drop any table style docx-js wrote under the same id, then add ours.
  out = out.replace(/<w:style w:type="table" w:styleId="THGrid"[\s\S]*?<\/w:style>/, '')
  return out.replace('</w:styles>', `${TH_GRID}${PLACEHOLDER_TEXT}</w:styles>`)
}

/** docx-js writes field results with no run formatting: give header and footer fields the small muted look. */
function fieldRuns(xml: string): string {
  return xml.replace(/(<w:fldSimple [^>]*>)<w:r>(?:<w:rPr\/>)?<w:t/g, `$1<w:r><w:rPr><w:color w:val="${HOUSE.muted}" w:themeColor="text2"/><w:sz w:val="16"/><w:szCs w:val="16"/></w:rPr><w:t`)
}

/** Replace each marked run with a run-level plain-text content control showing its prompt. */
function contentControls(xml: string): { xml: string; count: number } {
  let id = 4100
  let count = 0
  const out = xml.replace(/<w:r>(<w:rPr>(?:(?!<\/w:rPr>)[\s\S])*<\/w:rPr>)?<w:t xml:space="preserve">⟦cc⟧([^<]*)<\/w:t><\/w:r>/g, (_m, rPr: string | undefined, text: string) => {
    count++
    const inner = (rPr ?? '<w:rPr></w:rPr>').replace('<w:rPr>', '<w:rPr><w:rStyle w:val="PlaceholderText"/>')
    const tag = text.replace(/^\[|\]$/g, '').slice(0, 60)
    return `<w:sdt><w:sdtPr><w:alias w:val="${tag}"/><w:tag w:val="th-prompt"/><w:id w:val="${id++}"/><w:showingPlcHdr/><w:text w:multiLine="1"/></w:sdtPr><w:sdtContent><w:r>${inner}<w:t xml:space="preserve">${text}</w:t></w:r></w:sdtContent></w:sdt>`
  })
  if (out.includes('⟦cc⟧')) throw new Error('Unconverted content-control marker left in document')
  return { xml: out, count }
}

export async function finishWord(buf: Buffer, opts: { kind: 'docx' | 'dotx'; templateMark: string }): Promise<Buffer> {
  const zip = await JSZip.loadAsync(buf)
  const edit = async (name: string, fn: (s: string) => string) => {
    const f = zip.file(name)
    if (!f) throw new Error(`${name} missing`)
    zip.file(name, fn(await f.async('string')))
  }
  const themeName = Object.keys(zip.files).find((n) => /^word\/theme\/theme\d*\.xml$/.test(n))
  if (themeName) await edit(themeName, patchTheme)
  else throw new Error('No theme part to patch')
  await edit('word/styles.xml', patchStyles)
  await edit('word/numbering.xml', patchNumbering)
  for (const part of Object.keys(zip.files).filter((n) => /^word\/(document|header\d*|footer\d*)\.xml$/.test(n))) {
    await edit(part, (s) => contentControls(themeColours(themeFonts(part === 'word/document.xml' ? s : fieldRuns(s)))).xml)
  }
  await edit('docProps/app.xml', (s) => {
    const props = `<Template>${xmlEscape(opts.templateMark)}</Template><Application>techieshelp.com template builder</Application>`
    return s.includes('<Properties/>') || /<Properties[^>]*\/>/.test(s) ? s.replace(/<Properties([^>]*)\/>/, `<Properties$1>${props}</Properties>`) : s.replace('</Properties>', `${props}</Properties>`)
  })
  await edit('docProps/core.xml', (s) => s.replace(/<cp:lastModifiedBy>[^<]*<\/cp:lastModifiedBy>/, '<cp:lastModifiedBy></cp:lastModifiedBy>').replace(/<dc:creator>[^<]*<\/dc:creator>/, '<dc:creator></dc:creator>'))
  if (opts.kind === 'dotx') await edit('[Content_Types].xml', (s) => s.replace(W_MAIN, W_TEMPLATE))
  // Folder entries in the ZIP have stopped files opening through cloud co-editing services.
  return repack(zip)
}

/** Copy every file (not folder entries) into a fresh archive, [Content_Types].xml first. */
export async function repack(zip: JSZip): Promise<Buffer> {
  const out = new JSZip()
  const names = Object.keys(zip.files).filter((n) => !zip.files[n]!.dir).sort((a, b) => (a === '[Content_Types].xml' ? -1 : b === '[Content_Types].xml' ? 1 : 0))
  for (const n of names) out.file(n, await zip.files[n]!.async('uint8array'), { createFolders: false })
  return out.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })
}
