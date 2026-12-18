/**
 * Readable previews for the document viewer (handoff §2.3: "Word, Excel and text in a readable preview"). These
 * read the file's XML directly with small, tolerant parsers, so they work the same in the browser and in tests.
 * They're for showing the reader what's in a file; DS2's rules run on the same extracted text.
 */
import JSZip from 'jszip'
import { decodeText } from './intake'

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'' }
export const unescapeXml = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) =>
  e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENTITIES[e.toLowerCase()])

/* ---------- Word ---------- */

export type DocxParagraph = { text: string; style?: string; part: 'body' | 'header' | 'footer' | 'footnote' | 'endnote' | 'comment' }

/**
 * The text of one paragraph as Word shows it: runs joined (Word splits words across runs), tabs and breaks kept.
 * Deleted text (`w:delText`) isn't shown, matching what Word displays with changes visible.
 */
export function paragraphText(p: string): string {
  let out = ''
  for (const m of p.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:t\s*\/>|<w:tab\s*\/>|<w:(?:br|cr)\s*\/>/g)) {
    if (m[1] !== undefined) out += unescapeXml(m[1])
    else if (m[0].startsWith('<w:tab')) out += '\t'
    else if (m[0].startsWith('<w:br') || m[0].startsWith('<w:cr')) out += '\n'
  }
  return out
}

const paragraphsIn = (xml: string, part: DocxParagraph['part']): DocxParagraph[] =>
  (xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) ?? []).map((p) => ({ text: paragraphText(p), style: /<w:pStyle w:val="([^"]+)"/.exec(p)?.[1], part }))

/** Every paragraph a Word file holds, body first, then headers, footers, footnotes, endnotes and comments. */
export async function docxParagraphs(bytes: Uint8Array): Promise<DocxParagraph[]> {
  const zip = await JSZip.loadAsync(bytes)
  const read = async (p: string) => (await zip.file(p)?.async('string')) ?? ''
  const parts: [RegExp, DocxParagraph['part']][] = [[/^word\/header\d*\.xml$/, 'header'], [/^word\/footer\d*\.xml$/, 'footer'], [/^word\/footnotes\.xml$/, 'footnote'], [/^word\/endnotes\.xml$/, 'endnote'], [/^word\/comments\.xml$/, 'comment']]
  const out = paragraphsIn(await read('word/document.xml'), 'body')
  for (const [re, part] of parts) for (const f of Object.keys(zip.files).filter((n) => re.test(n)).sort()) out.push(...paragraphsIn(await read(f), part))
  return out
}

/* ---------- Excel ---------- */

export type SheetPreview = { name: string; hidden: boolean; rows: string[][]; truncated: boolean; totalRows: number }

/** "A" → 0, "AB" → 27. */
export const colIndex = (ref: string) => [...(/^[A-Z]+/.exec(ref)?.[0] ?? 'A')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1

const sharedStrings = (xml: string): string[] =>
  (xml.match(/<si>[\s\S]*?<\/si>/g) ?? []).map((si) => [...si.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join(''))

/** Each sheet's cell text (values as Excel last saved them), the first `maxRows` rows, hidden sheets included and flagged. */
export async function xlsxSheets(bytes: Uint8Array, maxRows = 200): Promise<SheetPreview[]> {
  const zip = await JSZip.loadAsync(bytes)
  const read = async (p: string) => (await zip.file(p)?.async('string')) ?? ''
  const strings = sharedStrings(await read('xl/sharedStrings.xml'))
  const rels = new Map([...(await read('xl/_rels/workbook.xml.rels')).matchAll(/<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map((m) => [m[1], m[2]]))
  const out: SheetPreview[] = []
  for (const s of (await read('xl/workbook.xml')).matchAll(/<sheet\b[^>]*\/?>/g)) {
    const tag = s[0]
    const name = unescapeXml(/name="([^"]*)"/.exec(tag)?.[1] ?? 'Sheet')
    const hidden = /state="(hidden|veryHidden)"/.test(tag)
    const target = rels.get(/r:id="([^"]+)"/.exec(tag)?.[1] ?? '') ?? ''
    const path = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`
    const xml = await read(path)
    const rowTags = xml.match(/<row\b[\s\S]*?<\/row>|<row\b[^>]*\/>/g) ?? []
    const rows: string[][] = []
    for (const r of rowTags.slice(0, maxRows)) {
      const row: string[] = []
      for (const c of r.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attrs = c[1]
        const body = c[2] ?? ''
        const ref = /r="([A-Z]+)\d+"/.exec(attrs)?.[1]
        const t = /t="([^"]+)"/.exec(attrs)?.[1]
        const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1]
        let text = ''
        if (t === 's' && v !== undefined) text = strings[Number(v)] ?? ''
        else if (t === 'inlineStr') text = [...body.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join('')
        else if (t === 'b' && v !== undefined) text = v === '1' ? 'TRUE' : 'FALSE'
        else if (v !== undefined) text = unescapeXml(v)
        const i = ref ? colIndex(ref) : row.length
        while (row.length < i) row.push('')
        row[i] = text
      }
      rows.push(row)
    }
    out.push({ name, hidden, rows, truncated: rowTags.length > maxRows, totalRows: rowTags.length })
  }
  return out
}

/* ---------- CSV ---------- */

/** The delimiter that splits the first line most evenly: comma, semicolon or tab. */
export function guessDelimiter(text: string): ',' | ';' | '\t' {
  const first = text.split(/\r?\n/, 1)[0] ?? ''
  const counts = ([',', ';', '\t'] as const).map((d) => [d, first.split(d).length] as const)
  return counts.reduce((a, b) => (b[1] > a[1] ? b : a))[0]
}

/** RFC 4180 rows: quoted fields, doubled quotes, and line breaks inside quotes. Stops after `maxRows`. */
export function csvRows(text: string, maxRows = Infinity, delimiter = guessDelimiter(text)): { rows: string[][]; truncated: boolean } {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (ch === '"') quoted = false
      else field += ch
    } else if (ch === '"' && field === '') quoted = true
    else if (ch === delimiter) { row.push(field); field = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(field); rows.push(row); row = []; field = ''
      if (rows.length >= maxRows) return { rows, truncated: i < text.length - 1 }
    } else field += ch
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return { rows, truncated: false }
}

/* ---------- Email ---------- */

export type EmlPreview = { headers: [string, string][]; body: string }

/** Headers (unfolded) and the raw body of an .eml file. The headers the reader usually checks come first. */
export function emlPreview(bytes: Uint8Array): EmlPreview {
  const text = decodeText(bytes)
  const split = text.search(/\r?\n\r?\n/)
  const head = split < 0 ? text : text.slice(0, split)
  const body = split < 0 ? '' : text.slice(split).replace(/^\r?\n\r?\n/, '')
  const headers: [string, string][] = []
  for (const line of head.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/)) {
    const i = line.indexOf(':')
    if (i > 0) headers.push([line.slice(0, i), line.slice(i + 1).trim()])
  }
  const order = ['from', 'to', 'cc', 'bcc', 'subject', 'date', 'reply-to']
  const rank = (n: string) => { const i = order.indexOf(n.toLowerCase()); return i < 0 ? order.length : i }
  headers.sort((a, b) => rank(a[0]) - rank(b[0]))
  return { headers, body }
}
