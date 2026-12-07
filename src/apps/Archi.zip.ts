/**
 * Just enough ZIP and SpreadsheetML to read and write the Chalkimate Excel template in the
 * browser, with no library: DecompressionStream('deflate-raw') to read, stored entries to write.
 */
import { INSTRUCTIONS, SHEETS } from './Archi.model'

// ---------- ZIP ----------

export type ZipEntry = { name: string; data: Uint8Array }

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('deflate-raw')
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(ds)
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** Read every entry of a ZIP file from its central directory. */
export async function unzip(buf: ArrayBuffer | Uint8Array): Promise<ZipEntry[]> {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  let eocd = -1
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break }
  if (eocd < 0) throw new Error('Not a ZIP or Excel file')
  const count = v.getUint16(eocd + 10, true)
  let p = v.getUint32(eocd + 16, true)
  const out: ZipEntry[] = []
  const dec = new TextDecoder()
  for (let n = 0; n < count; n++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('Damaged ZIP directory')
    const method = v.getUint16(p + 10, true)
    const csize = v.getUint32(p + 20, true)
    const nlen = v.getUint16(p + 28, true), xlen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true)
    const local = v.getUint32(p + 42, true)
    const name = dec.decode(b.subarray(p + 46, p + 46 + nlen))
    p += 46 + nlen + xlen + clen
    const lnlen = v.getUint16(local + 26, true), lxlen = v.getUint16(local + 28, true)
    const start = local + 30 + lnlen + lxlen
    const raw = b.subarray(start, start + csize)
    if (name.endsWith('/')) continue
    if (method === 0) out.push({ name, data: raw.slice() })
    else if (method === 8) out.push({ name, data: await inflateRaw(raw) })
    else throw new Error(`Unsupported compression in ${name}`)
  }
  return out
}

const CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 }
  return t
})()
export function crc32(d: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** Write a ZIP with stored (uncompressed) entries: valid for Excel, and small for a workbook this size. */
export function zip(entries: { name: string; data: Uint8Array | string }[]): Uint8Array {
  const enc = new TextEncoder()
  const files = entries.map((e) => ({ name: enc.encode(e.name), data: typeof e.data === 'string' ? enc.encode(e.data) : e.data }))
  const parts: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0
  const DOS_DATE = ((2026 - 1980) << 9) | (12 << 5) | 1
  for (const f of files) {
    const crc = crc32(f.data)
    const h = new DataView(new ArrayBuffer(30))
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true)
    h.setUint16(10, 0, true); h.setUint16(12, DOS_DATE, true); h.setUint32(14, crc, true)
    h.setUint32(18, f.data.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, f.name.length, true); h.setUint16(28, 0, true)
    parts.push(new Uint8Array(h.buffer), f.name, f.data)
    const c = new DataView(new ArrayBuffer(46))
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true)
    c.setUint16(12, 0, true); c.setUint16(14, DOS_DATE, true); c.setUint32(16, crc, true); c.setUint32(20, f.data.length, true); c.setUint32(24, f.data.length, true)
    c.setUint16(28, f.name.length, true); c.setUint32(42, offset, true)
    central.push(new Uint8Array(c.buffer), f.name)
    offset += 30 + f.name.length + f.data.length
  }
  const csize = central.reduce((s, x) => s + x.length, 0)
  const e = new DataView(new ArrayBuffer(22))
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, offset, true)
  const all = [...parts, ...central, new Uint8Array(e.buffer)]
  const out = new Uint8Array(all.reduce((s, x) => s + x.length, 0))
  let p = 0
  for (const x of all) { out.set(x, p); p += x.length }
  return out
}

// ---------- Reading .xlsx ----------

const unesc = (s: string) => s.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[0-9a-f]+);/gi, (_, e: string) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' } as Record<string, string>)[e.toLowerCase()] ?? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)))
const textOf = (xml: string) => [...xml.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map((m) => unesc(m[1])).join('')
const colIndex = (ref: string) => { let n = 0; for (const ch of ref.replace(/\d+$/, '')) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1 }

/** Sheets of an .xlsx file as rows of strings, keyed by sheet name. */
export async function readXlsx(buf: ArrayBuffer | Uint8Array): Promise<Record<string, string[][]>> {
  const entries = await unzip(buf)
  const dec = new TextDecoder()
  const file = (n: string) => { const e = entries.find((x) => x.name.replace(/^\//, '').toLowerCase() === n.toLowerCase()); return e ? dec.decode(e.data) : '' }
  const wb = file('xl/workbook.xml')
  if (!wb) throw new Error('This isn’t an Excel workbook (.xlsx)')
  const rels = file('xl/_rels/workbook.xml.rels')
  const target = new Map([...rels.matchAll(/<Relationship\b[^>]*>/g)].map((m) => [m[0].match(/Id="([^"]+)"/)?.[1] ?? '', m[0].match(/Target="([^"]+)"/)?.[1] ?? '']))
  const shared = [...file('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]))
  const out: Record<string, string[][]> = {}
  for (const s of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const name = unesc(s[0].match(/name="([^"]*)"/)?.[1] ?? '')
    const rid = s[0].match(/r:id="([^"]+)"/)?.[1] ?? ''
    let path = target.get(rid) ?? ''
    path = path.startsWith('/') ? path.slice(1) : `xl/${path.replace(/^\.\//, '')}`
    const xml = file(path)
    const rows: string[][] = []
    for (const r of xml.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const rn = Number(r[0].match(/\br="(\d+)"/)?.[1] ?? rows.length + 1) - 1
      const row: string[] = []
      for (const c of (r[1] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = c[1].match(/\br="([A-Z]+\d+)"/)?.[1]
        const t = c[1].match(/\bt="(\w+)"/)?.[1]
        const body = c[2] ?? ''
        const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1]
        const val = t === 's' ? shared[Number(v)] ?? '' : t === 'inlineStr' ? textOf(body) : t === 'b' ? (v === '1' ? 'TRUE' : 'FALSE') : unesc(v ?? '')
        row[ref ? colIndex(ref) : row.length] = val
      }
      rows[rn] = Array.from(row, (x) => x ?? '')
    }
    out[name] = Array.from(rows, (x) => x ?? [])
  }
  return out
}

// ---------- Writing .xlsx ----------

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const colName = (i: number) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26) } return s }

function sheetXml(rows: string[][], widths: number[]): string {
  const cols = widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')
  const body = rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => {
    const ref = `${colName(ci)}${ri + 1}`
    const style = ri === 0 ? ' s="1"' : ''
    if (ri > 0 && v !== '' && /^-?\d+(\.\d+)?$/.test(v)) return `<c r="${ref}"${style}><v>${v}</v></c>`
    return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${esc(v)}</t></is></c>`
  }).join('')}</row>`).join('')
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${body}</sheetData></worksheet>`
}

/** The Chalkimate workbook: Instructions plus one sheet per table. */
export function writeXlsx(sheets: Record<string, string[][]>): Uint8Array {
  const names = ['Instructions', ...SHEETS.map((s) => s.name)]
  const data: Record<string, string[][]> = {
    Instructions: [['Chalkimate landscape workbook', ''], ['', ''], ['Sheet', 'What goes in it'], ...INSTRUCTIONS.map(([a, b]) => [a, b]), ['', ''], ['IDs must be unique across all sheets. Blank rows are ignored. Lines are routed automatically around boxes.', ''], ['Made with the C4 & ArchiMate Diagram Generator at techieshelp.com. ArchiMate® is a registered trademark of The Open Group.', '']],
    ...sheets,
  }
  const width = (rows: string[][], i: number) => Math.min(60, Math.max(12, ...rows.map((r) => (r[i] ?? '').length * 1.1 + 2)))
  const files: { name: string; data: string }[] = [
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${names.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2D7C88"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>` },
    ...names.map((n, i) => {
      const rows = data[n] ?? [[]]
      const ncols = Math.max(...rows.map((r) => r.length), 1)
      return { name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(rows, Array.from({ length: ncols }, (_, c) => (n === 'Instructions' && c === 1 ? 110 : Math.round(width(rows, c) * 10) / 10))) }
    }),
  ]
  return zip(files)
}
