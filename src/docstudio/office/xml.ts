/**
 * Small helpers for editing Office files (zips of XML) as text, shared by Word, Excel and PowerPoint redaction and
 * cleaning. The files are edited in place, leaving everything we don't touch byte for byte as it was, so Word,
 * Excel, LibreOffice and Google Docs open the result the same way they opened the original.
 */
import JSZip from 'jszip'
import { unescapeXml } from '../preview'

export const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export { unescapeXml }

/** [start, end) ranges of every `<tag …>…</tag>` (or `<tag …/>`), nested ones included, in document order. */
export function elementRanges(xml: string, tag: string): [number, number][] {
  const esc = tag.replace(/[.:]/g, (c) => `\\${c}`)
  const re = new RegExp(`<${esc}(?=[\\s>/])[^>]*?(/?)>|</${esc}>`, 'g')
  const out: [number, number][] = []
  const stack: number[] = []
  for (const m of xml.matchAll(re)) {
    if (m[0].startsWith('</')) { const s = stack.pop(); if (s !== undefined) out.push([s, m.index! + m[0].length]) }
    else if (m[1] === '/') out.push([m.index!, m.index! + m[0].length])
    else stack.push(m.index!)
  }
  return out.sort((a, b) => a[0] - b[0])
}

/** Remove ranges from a string (outermost wins; nested ranges inside a removed one are ignored). */
export function removeRanges(xml: string, ranges: [number, number][]): string {
  const outer = ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]).filter((r, i, all) => !all.slice(0, i).some((o) => o[0] <= r[0] && r[1] <= o[1]))
  let out = xml
  for (const [s, e] of outer.reverse()) out = out.slice(0, s) + out.slice(e)
  return out
}

/** Remove every element with this tag whose text satisfies `test` (or every one, without a test). */
export function removeElements(xml: string, tag: string, test?: (el: string) => boolean): string {
  return removeRanges(xml, elementRanges(xml, tag).filter(([s, e]) => !test || test(xml.slice(s, e))))
}

/** Unwrap an element: keep its children, drop its start and end tags (and drop it entirely if self-closing). */
export function unwrap(xml: string, tag: string): string {
  const esc = tag.replace(/[.:]/g, (c) => `\\${c}`)
  return xml.replace(new RegExp(`<${esc}(?=[\\s>/])[^>]*?/>`, 'g'), '').replace(new RegExp(`<${esc}(?=[\\s>])[^>]*>|</${esc}>`, 'g'), '')
}

/* ---------- the package ---------- */

export type Pkg = { zip: JSZip; read: (p: string) => Promise<string>; write: (p: string, s: string) => void; remove: (p: string) => void; has: (p: string) => boolean; list: (re: RegExp) => string[] }

export async function openPkg(bytes: Uint8Array): Promise<Pkg> {
  const zip = await JSZip.loadAsync(bytes)
  return {
    zip,
    read: async (p) => (await zip.file(p)?.async('string')) ?? '',
    write: (p, s) => { zip.file(p, s, { createFolders: false }) },
    remove: (p) => { zip.remove(p) },
    has: (p) => !!zip.file(p),
    list: (re) => Object.keys(zip.files).filter((n) => !zip.files[n].dir && re.test(n)).sort(),
  }
}

/**
 * Save the package. Folder entries are left out: Office files don't have them, and files with them have failed to
 * open through some cloud services.
 */
export function savePkg(p: Pkg) {
  // zip.remove() on a folder removes what's in it too, so drop only the folder entries themselves.
  for (const name of Object.keys(p.zip.files)) if (p.zip.files[name].dir) delete p.zip.files[name]
  return p.zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } })
}

/** The relationships file for a part: word/document.xml → word/_rels/document.xml.rels. */
export const relsPath = (part: string) => { const i = part.lastIndexOf('/'); return `${part.slice(0, i + 1)}_rels/${part.slice(i + 1)}.rels` }

export type Rel = { id: string; type: string; target: string; external: boolean; tag: string }

export function parseRels(xml: string): Rel[] {
  return [...xml.matchAll(/<Relationship\b[^>]*\/?>/g)].map((m) => ({
    tag: m[0], id: /\bId="([^"]*)"/.exec(m[0])?.[1] ?? '', type: /\bType="([^"]*)"/.exec(m[0])?.[1] ?? '',
    target: unescapeXml(/\bTarget="([^"]*)"/.exec(m[0])?.[1] ?? ''), external: /TargetMode="External"/.test(m[0]),
  }))
}

/** Resolve a relationship target against its part: ("word/document.xml", "media/a.png") → "word/media/a.png". */
export function resolveTarget(part: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1)
  const base = part.split('/').slice(0, -1)
  for (const seg of target.split('/')) { if (seg === '..') base.pop(); else if (seg && seg !== '.') base.push(seg) }
  return base.join('/')
}

/** Remove relationships that match `test` from a part's rels file; returns the removed ones. */
export async function dropRels(pkg: Pkg, part: string, test: (r: Rel) => boolean): Promise<Rel[]> {
  const path = relsPath(part)
  if (!pkg.has(path)) return []
  let xml = await pkg.read(path)
  const gone = parseRels(xml).filter(test)
  for (const r of gone) xml = xml.replace(r.tag, '')
  if (gone.length) pkg.write(path, xml)
  return gone
}

/** Remove a part, its own rels file, and its content-type override. */
export async function dropPart(pkg: Pkg, part: string) {
  pkg.remove(part)
  pkg.remove(relsPath(part))
  const ct = await pkg.read('[Content_Types].xml')
  const next = ct.replace(new RegExp(`<Override\\b[^>]*PartName="/${part.replace(/[.[\]]/g, '\\$&')}"[^>]*/>`, 'g'), '')
  if (next !== ct) pkg.write('[Content_Types].xml', next)
}

/* ---------- document properties (shared by Word, Excel and PowerPoint) ---------- */

const CORE_EMPTY = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"></cp:coreProperties>'
const APP_EMPTY = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"></Properties>'

/** The names of the properties a file carries that say who or where it came from. */
export async function propertyNames(pkg: Pkg): Promise<string[]> {
  const core = await pkg.read('docProps/core.xml')
  const app = await pkg.read('docProps/app.xml')
  const names: string[] = []
  const has = (xml: string, tag: string) => new RegExp(`<${tag}[^>]*>[^<]+</${tag}>`).test(xml)
  for (const [tag, label] of [['dc:creator', 'author'], ['cp:lastModifiedBy', 'last modified by'], ['dc:title', 'title'], ['dc:subject', 'subject'], ['cp:keywords', 'keywords'], ['dc:description', 'comments'], ['cp:category', 'category']] as const) if (has(core, tag)) names.push(label)
  for (const [tag, label] of [['Company', 'company'], ['Manager', 'manager'], ['Template', 'template'], ['HyperlinkBase', 'hyperlink base']] as const) if (has(app, tag)) names.push(label)
  if (pkg.has('docProps/custom.xml')) names.push('custom properties')
  return names
}

/** Empty the core and extended properties and remove custom properties. */
export async function clearProperties(pkg: Pkg) {
  if (pkg.has('docProps/core.xml')) pkg.write('docProps/core.xml', CORE_EMPTY)
  if (pkg.has('docProps/app.xml')) pkg.write('docProps/app.xml', APP_EMPTY)
  if (pkg.has('docProps/custom.xml')) {
    await dropPart(pkg, 'docProps/custom.xml')
    await dropRels(pkg, '', (r) => r.target.replace(/^\//, '') === 'docProps/custom.xml')
  }
}

/**
 * The strings in a part that a reader could see or a tool could read: element text, and the attributes that hold
 * words (alternative text, titles, names, tooltips, link targets). Namespaces, types and style references are left
 * out, so a redacted word that happens to appear in a schema address isn't mistaken for a leak.
 */
export function readableStrings(xml: string, path = ''): string[] {
  if (/\[Content_Types\]\.xml$/.test(path)) return []
  if (path.endsWith('.rels')) return parseRels(xml).filter((r) => r.external).map((r) => r.target)
  const out: string[] = []
  for (const m of xml.matchAll(/>([^<]+)</g)) if (m[1].trim()) out.push(unescapeXml(m[1]))
  for (const m of xml.matchAll(/\s(?:descr|title|name|tooltip|w:tooltip|alt|w:alias)="([^"]+)"/g)) out.push(unescapeXml(m[1]))
  return out
}

/** Kept for callers that want every value; prefer readableStrings. */
export const xmlStrings = (xml: string) => readableStrings(xml)
