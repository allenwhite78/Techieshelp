/**
 * Excel (.xlsx) for Redact and Clean (handoff §2.4, §3): every cell (shared and inline strings, numbers, formula
 * results), sheet names, comments and notes, headers and footers; hidden sheets, rows and columns flagged. Redacted
 * cells are rewritten as plain text; a formula whose cell is redacted is replaced by its value, with a warning.
 */
import { colIndex } from '../preview'
import { clearProperties, dropPart, dropRels, escapeXml, openPkg, parseRels, propertyNames, relsPath, removeElements, resolveTarget, savePkg, unescapeXml, readableStrings, type Pkg } from './xml'

export type XlsxSheet = { name: string; path: string; hidden: boolean; tag: string }

export async function xlsxSheetList(pkg: Pkg): Promise<XlsxSheet[]> {
  const rels = parseRels(await pkg.read('xl/_rels/workbook.xml.rels'))
  return [...(await pkg.read('xl/workbook.xml')).matchAll(/<sheet\b[^>]*\/?>/g)].map((m) => {
    const tag = m[0]
    const target = rels.find((r) => r.id === /r:id="([^"]+)"/.exec(tag)?.[1])?.target ?? ''
    return { tag, name: unescapeXml(/name="([^"]*)"/.exec(tag)?.[1] ?? 'Sheet'), hidden: /state="(?:hidden|veryHidden)"/.test(tag), path: resolveTarget('xl/workbook.xml', target) }
  })
}

const sharedStrings = (xml: string): string[] =>
  (xml.match(/<si>[\s\S]*?<\/si>|<si\/>/g) ?? []).map((si) => [...si.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join(''))

export type XlsxCell = { ref: string; text: string; formula: boolean; start: number; end: number; hiddenRow: boolean; hiddenCol: boolean }
export type XlsxNote = { what: 'comment' | 'header' | 'footer'; ref: string; text: string }

/** Rows and columns hidden in a sheet. */
function hiddenRowsCols(xml: string) {
  const rows = new Set<number>()
  for (const m of xml.matchAll(/<row\b[^>]*\br="(\d+)"[^>]*\bhidden="(?:1|true)"/g)) rows.add(Number(m[1]))
  const cols: [number, number][] = []
  for (const m of xml.matchAll(/<col\b[^>]*\/?>/g)) if (/hidden="(?:1|true)"/.test(m[0])) cols.push([Number(/min="(\d+)"/.exec(m[0])?.[1] ?? 0) - 1, Number(/max="(\d+)"/.exec(m[0])?.[1] ?? 0) - 1])
  return { rows, cols }
}

/** Every cell with a value in a sheet, with its displayed text (as Excel last saved it). */
export function sheetCells(xml: string, strings: string[]): XlsxCell[] {
  const { rows, cols } = hiddenRowsCols(xml)
  const out: XlsxCell[] = []
  for (const c of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const attrs = c[1]
    const body = c[2] ?? ''
    const ref = /\br="([A-Z]+\d+)"/.exec(attrs)?.[1]
    if (!ref) continue
    const t = /\bt="([^"]+)"/.exec(attrs)?.[1]
    const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1]
    let text = ''
    if (t === 's' && v !== undefined) text = strings[Number(v)] ?? ''
    else if (t === 'inlineStr') text = [...body.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join('')
    else if (t === 'b' && v !== undefined) text = v === '1' ? 'TRUE' : 'FALSE'
    else if (v !== undefined) text = unescapeXml(v)
    if (!text) continue
    const row = Number(/\d+$/.exec(ref)![0])
    const col = colIndex(ref)
    out.push({ ref, text, formula: /<f\b/.test(body), start: c.index!, end: c.index! + c[0].length, hiddenRow: rows.has(row), hiddenCol: cols.some(([a, b]) => col >= a && col <= b) })
  }
  return out
}

async function sheetNotes(pkg: Pkg, sheet: XlsxSheet): Promise<XlsxNote[]> {
  const out: XlsxNote[] = []
  const xml = await pkg.read(sheet.path)
  for (const tag of ['oddHeader', 'evenHeader', 'firstHeader', 'oddFooter', 'evenFooter', 'firstFooter']) {
    const m = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(xml)
    if (m?.[1]) out.push({ what: tag.endsWith('Header') ? 'header' : 'footer', ref: tag, text: unescapeXml(m[1]) })
  }
  for (const r of parseRels(await pkg.read(relsPath(sheet.path)))) {
    if (!/\/(?:comments|threadedComment)$/.test(r.type)) continue
    const cx = await pkg.read(resolveTarget(sheet.path, r.target))
    for (const m of cx.matchAll(/<(?:comment|threadedComment)\b[^>]*\bref="([A-Z]+\d+)"[^>]*>([\s\S]*?)<\/(?:comment|threadedComment)>/g)) {
      // Notes keep text in <text><r><t>…</t></r></text>; threaded comments in <text>…</text>. Drop the tags either way.
      const inner = /<text>([\s\S]*?)<\/text>/.exec(m[2])?.[1] ?? ''
      const text = unescapeXml(inner.replace(/<rPr>[\s\S]*?<\/rPr>/g, '').replace(/<[^>]+>/g, ''))
      if (text.trim()) out.push({ what: 'comment', ref: m[1], text })
    }
  }
  return out
}

export type XlsxReadable = { sheet: string; hidden: boolean; cells: XlsxCell[]; notes: XlsxNote[] }

/** Every sheet's cells, comments, headers and footers, hidden sheets included and flagged. */
export async function xlsxReadable(bytes: Uint8Array): Promise<XlsxReadable[]> {
  const pkg = await openPkg(bytes)
  const strings = sharedStrings(await pkg.read('xl/sharedStrings.xml'))
  const out: XlsxReadable[] = []
  for (const s of await xlsxSheetList(pkg)) out.push({ sheet: s.name, hidden: s.hidden, cells: sheetCells(await pkg.read(s.path), strings), notes: await sheetNotes(pkg, s) })
  return out
}

/* ---------- what else a workbook carries ---------- */

export type XlsxFindings = { properties: string[]; comments: number; hiddenSheets: string[]; hiddenRows: number; hiddenCols: number; externalLinks: number; formulas: number; definedNames: number; pivotCaches: number }

export async function inspectXlsx(bytes: Uint8Array): Promise<XlsxFindings> {
  const pkg = await openPkg(bytes)
  const sheets = await xlsxSheetList(pkg)
  let comments = 0, hr = 0, hc = 0, formulas = 0
  for (const s of sheets) {
    const xml = await pkg.read(s.path)
    const h = hiddenRowsCols(xml)
    hr += h.rows.size; hc += h.cols.reduce((n, [a, b]) => n + b - a + 1, 0)
    formulas += (xml.match(/<f\b/g) ?? []).length
    comments += (await sheetNotes(pkg, s)).filter((n) => n.what === 'comment').length
  }
  return {
    properties: await propertyNames(pkg), comments, hiddenSheets: sheets.filter((s) => s.hidden).map((s) => s.name), hiddenRows: hr, hiddenCols: hc,
    externalLinks: pkg.list(/^xl\/externalLinks\/externalLink\d+\.xml$/).length, formulas,
    definedNames: ((await pkg.read('xl/workbook.xml')).match(/<definedName\b/g) ?? []).length, pivotCaches: pkg.list(/^xl\/pivotCache\/pivotCacheRecords\d+\.xml$/).length,
  }
}

/* ---------- redaction and cleaning ---------- */

export type XlsxEdit = { sheet: string; ref: string; text: string }

/** Rewrite cells as plain text. Returns how many formulas were replaced by their (redacted) values. */
export async function redactCells(pkg: Pkg, edits: XlsxEdit[]): Promise<number> {
  let formulas = 0
  for (const s of await xlsxSheetList(pkg)) {
    const mine = edits.filter((e) => e.sheet === s.name)
    if (!mine.length) continue
    let xml = await pkg.read(s.path)
    const byRef = new Map(mine.map((e) => [e.ref, e.text]))
    const sharedGone = new Set<string>()
    xml = xml.replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, (all, attrs: string, body = '') => {
      const ref = /\br="([A-Z]+\d+)"/.exec(attrs)?.[1]
      if (!ref || !byRef.has(ref)) return all
      const f = /<f\b[^>]*>/.exec(body)?.[0] ?? /<f\b[^>]*\/>/.exec(body)?.[0]
      if (f) { formulas++; const si = /\bsi="(\d+)"/.exec(f)?.[1]; if (si && /\bref="/.test(f)) sharedGone.add(si) }
      const keep = attrs.replace(/\s+t="[^"]*"/, '').replace(/\s+cm="[^"]*"|\s+vm="[^"]*"/g, '')
      return `<c${keep} t="inlineStr"><is><t xml:space="preserve">${escapeXml(byRef.get(ref)!)}</t></is></c>`
    })
    // A shared formula whose first cell was replaced can't be used by the cells that share it: those keep their values.
    for (const si of sharedGone) {
      xml = xml.replace(new RegExp(`<f\\b[^>]*\\bsi="${si}"[^>]*/>|<f\\b[^>]*\\bsi="${si}"[^>]*>[\\s\\S]*?</f>`, 'g'), () => { formulas++; return '' })
    }
    pkg.write(s.path, xml)
  }
  return formulas
}

/** Rename sheets (redacted sheet names). Sheet names can't hold brackets, so placeholders become e.g. "Redacted1". */
export async function renameSheets(pkg: Pkg, names: Map<string, string>) {
  if (!names.size) return
  let wb = await pkg.read('xl/workbook.xml')
  wb = wb.replace(/<sheet\b[^>]*\/?>/g, (tag) => {
    const name = unescapeXml(/name="([^"]*)"/.exec(tag)?.[1] ?? '')
    return names.has(name) ? tag.replace(/name="[^"]*"/, `name="${escapeXml(names.get(name)!)}"`) : tag
  })
  pkg.write('xl/workbook.xml', wb)
}

/** Blank shared strings no cell uses any more (indexes stay, so nothing else changes). */
export async function pruneSharedStrings(pkg: Pkg) {
  const path = 'xl/sharedStrings.xml'
  if (!pkg.has(path)) return
  const used = new Set<number>()
  for (const s of await xlsxSheetList(pkg)) for (const m of (await pkg.read(s.path)).matchAll(/<c\b[^>]*\bt="s"[^>]*>[\s\S]*?<v>(\d+)<\/v>/g)) used.add(Number(m[1]))
  let i = -1
  const xml = (await pkg.read(path)).replace(/<si>[\s\S]*?<\/si>|<si\/>/g, (si) => (used.has(++i) ? si : '<si><t></t></si>'))
  pkg.write(path, xml)
}

export type XlsxCleanOptions = { properties: boolean; comments: boolean; deleteHiddenSheets: boolean; unhideRowsCols: boolean; calcChain: boolean }
export const XLSX_REDACT_CLEAN: XlsxCleanOptions = { properties: true, comments: true, deleteHiddenSheets: false, unhideRowsCols: false, calcChain: true }

export async function cleanXlsx(pkg: Pkg, o: XlsxCleanOptions) {
  const sheets = await xlsxSheetList(pkg)
  if (o.comments) {
    for (const s of sheets) {
      const gone = await dropRels(pkg, s.path, (r) => /\/(?:comments|threadedComment|vmlDrawing)$/.test(r.type))
      for (const r of gone) await dropPart(pkg, resolveTarget(s.path, r.target))
      let xml = await pkg.read(s.path)
      const ids = new Set(gone.map((r) => r.id))
      xml = xml.replace(/<legacyDrawing\b[^>]*r:id="([^"]+)"[^>]*\/>/g, (all, id: string) => (ids.has(id) ? '' : all))
      pkg.write(s.path, xml)
    }
    for (const f of pkg.list(/^xl\/persons\/person\.xml$/)) await dropPart(pkg, f)
    await dropRels(pkg, 'xl/workbook.xml', (r) => /\/person$/.test(r.type))
  }
  if (o.unhideRowsCols) {
    for (const s of sheets) {
      const xml = await pkg.read(s.path)
      pkg.write(s.path, xml.replace(/(<row\b[^>]*?)\s+hidden="(?:1|true)"/g, '$1').replace(/(<col\b[^>]*?)\s+hidden="(?:1|true)"/g, '$1'))
    }
  }
  if (o.deleteHiddenSheets) {
    const hidden = sheets.filter((s) => s.hidden)
    if (hidden.length && hidden.length < sheets.length) {
      let wb = await pkg.read('xl/workbook.xml')
      for (const s of hidden) {
        wb = wb.replace(s.tag, '')
        const id = /r:id="([^"]+)"/.exec(s.tag)?.[1]
        await dropRels(pkg, 'xl/workbook.xml', (r) => r.id === id)
        await dropPart(pkg, s.path)
      }
      // Names that point at a deleted sheet would break: remove them.
      wb = removeElements(wb, 'definedName', (el) => hidden.some((s) => el.includes(`${s.name}!`) || el.includes(`'${s.name.replace(/'/g, "''")}'!`)))
      pkg.write('xl/workbook.xml', wb)
    }
  }
  if (o.calcChain && pkg.has('xl/calcChain.xml')) {
    await dropPart(pkg, 'xl/calcChain.xml')
    await dropRels(pkg, 'xl/workbook.xml', (r) => /\/calcChain$/.test(r.type))
  }
  if (o.properties) await clearProperties(pkg)
}

/** Every text and attribute value in a workbook's XML, for the check, with where it is. */
export async function xlsxAllText(bytes: Uint8Array): Promise<{ where: string; text: string }[]> {
  const pkg = await openPkg(bytes)
  const out: { where: string; text: string }[] = []
  const names = new Map((await xlsxSheetList(pkg)).map((s) => [s.path, s.name]))
  for (const path of Object.keys(pkg.zip.files).filter((p) => /\.(?:xml|rels)$/.test(p))) {
    const strings = readableStrings(await pkg.read(path), path)
    if (strings.length) out.push({ where: names.has(path) ? `sheet “${names.get(path)}”` : path, text: strings.join('\n') })
  }
  return out
}

export { openPkg, savePkg }
