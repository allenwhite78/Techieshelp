/**
 * A small .xlsx writer (SpreadsheetML in a zip, built with jszip, which the site already uses for PowerPoint).
 * Just what the IT Calendar's workbook needs: several sheets, a bold frozen header, autofilter, column widths,
 * real Excel dates, links and drop-down lists. Inline strings throughout, so there is no shared-string table.
 * Opens in Excel, LibreOffice and Google Sheets.
 */
export type CellValue = string | number | { date: string; month?: boolean } | { link: string; text?: string } | null | undefined
export type Column = { header: string; width?: number }
export type Sheet = {
  name: string
  columns: Column[]
  rows: CellValue[][]
  /** Freeze the header row and add an autofilter. Default true. */
  table?: boolean
  /** Drop-down lists: zero-based column index and its choices. */
  lists?: { col: number; values: string[] }[]
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
const colName = (i: number) => { let n = i + 1, s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26) } return s }
/** Excel's serial day number for a YYYY-MM-DD date (1900 date system). */
export const excelDate = (iso: string) => (Date.parse(`${iso}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86_400_000
/** Sheet names: at most 31 characters, none of []:*?/\ */
export const sheetName = (s: string) => s.replace(/[[\]:*?/\\]/g, ' ').slice(0, 31).trim() || 'Sheet'

// Style ids (cellXfs order below): 0 normal, 1 header, 2 date, 3 link, 4 wrapped text, 5 month-only date.
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="d mmm yyyy"/><numFmt numFmtId="165" formatCode="mmm yyyy"/></numFmts>
<fonts count="3"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FF1F3A5F"/><name val="Calibri"/><family val="2"/></font><font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF5"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`

function sheetXml(s: Sheet): { xml: string; links: string[] } {
  const table = s.table ?? true
  const last = colName(Math.max(0, s.columns.length - 1))
  const lastRow = s.rows.length + 1
  const links: string[] = []
  const linkRefs: string[] = []
  const cell = (v: CellValue, ref: string): string => {
    if (v === null || v === undefined || v === '') return ''
    if (typeof v === 'number') return `<c r="${ref}"><v>${v}</v></c>`
    if (typeof v === 'string') return `<c r="${ref}" t="inlineStr"${v.length > 60 ? ' s="4"' : ''}><is><t xml:space="preserve">${esc(v)}</t></is></c>`
    if ('date' in v) return `<c r="${ref}" s="${v.month ? 5 : 2}"><v>${excelDate(v.date)}</v></c>`
    links.push(v.link)
    linkRefs.push(ref)
    return `<c r="${ref}" s="3" t="inlineStr"><is><t xml:space="preserve">${esc(v.text ?? v.link)}</t></is></c>`
  }
  const head = `<row r="1">${s.columns.map((c, i) => `<c r="${colName(i)}1" s="1" t="inlineStr"><is><t>${esc(c.header)}</t></is></c>`).join('')}</row>`
  const body = s.rows.map((r, j) => `<row r="${j + 2}">${r.map((v, i) => cell(v, `${colName(i)}${j + 2}`)).join('')}</row>`).join('')
  const cols = `<cols>${s.columns.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width ?? Math.min(60, Math.max(10, c.header.length + 4))}" customWidth="1"/>`).join('')}</cols>`
  const views = table ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>' : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>'
  const filter = table && s.rows.length ? `<autoFilter ref="A1:${last}${lastRow}"/>` : ''
  const lists = s.lists?.length
    ? `<dataValidations count="${s.lists.length}">${s.lists.map((l) => `<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="${colName(l.col)}2:${colName(l.col)}${Math.max(lastRow, 2) + 200}"><formula1>"${esc(l.values.join(','))}"</formula1></dataValidation>`).join('')}</dataValidations>`
    : ''
  const hl = linkRefs.length ? `<hyperlinks>${linkRefs.map((ref, i) => `<hyperlink ref="${ref}" r:id="rId${i + 1}"/>`).join('')}</hyperlinks>` : ''
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><dimension ref="A1:${last}${lastRow}"/>${views}<sheetFormatPr defaultRowHeight="15"/>${cols}<sheetData>${head}${body}</sheetData>${filter}${lists}${hl}<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>`
  return { xml, links }
}

/** Builds the workbook. `JSZip` is passed in so tests can run in Node and the browser can load it lazily. */
export async function buildXlsx(sheets: Sheet[], JSZip: typeof import('jszip'), opts: { title?: string; creator?: string } = {}): Promise<Blob | Uint8Array> {
  const zip = new JSZip()
  // Files only: Word and Excel have refused packages with folder entries when opened through cloud co-editing.
  const put = (name: string, data: string) => zip.file(name, data, { createFolders: false })
  const names = sheets.map((s) => sheetName(s.name))
  put('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`)
  put('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`)
  put('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(opts.title ?? 'IT Calendar')}</dc:title><dc:creator>${esc(opts.creator ?? 'Techies Help IT Calendar')}</dc:creator></cp:coreProperties>`)
  const defined = sheets.map((s, i) => ((s.table ?? true) && s.rows.length ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${names[i]!.replace(/'/g, "''")}'!$A$1:$${colName(s.columns.length - 1)}$${s.rows.length + 1}</definedName>` : '')).join('')
  put('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${defined ? `<definedNames>${defined}</definedNames>` : ''}</workbook>`)
  put('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${names.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`)
  put('xl/styles.xml', STYLES)
  sheets.forEach((s, i) => {
    const { xml, links } = sheetXml(s)
    put(`xl/worksheets/sheet${i + 1}.xml`, xml)
    if (links.length) put(`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${links.map((l, k) => `<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${esc(l)}" TargetMode="External"/>`).join('')}</Relationships>`)
  })
  const isBrowser = typeof window !== 'undefined'
  return zip.generateAsync({ type: isBrowser ? 'blob' : 'uint8array', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' }) as Promise<Blob | Uint8Array>
}
