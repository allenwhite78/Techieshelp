/**
 * Word (.docx) for Redact and Clean (handoff §2.4, §3): read every part, accept tracked changes, drop hidden text,
 * redact text across runs keeping formatting, and remove comments, properties, revision IDs, the template path,
 * document variables, custom XML, embedded objects and (if chosen) images. Pure: runs in the browser and in tests.
 */
import { elementRanges, escapeXml, openPkg, parseRels, propertyNames, clearProperties, dropPart, dropRels, relsPath, removeElements, resolveTarget, savePkg, unescapeXml, unwrap, readableStrings, type Pkg } from './xml'

export type DocxPart = 'body' | 'header' | 'footer' | 'footnote' | 'endnote' | 'comment'

/** The parts Redact reads, in the order their paragraphs are listed. */
export async function docxTextParts(pkg: Pkg): Promise<{ file: string; part: DocxPart }[]> {
  const out: { file: string; part: DocxPart }[] = [{ file: 'word/document.xml', part: 'body' }]
  const kinds: [RegExp, DocxPart][] = [[/^word\/header\d*\.xml$/, 'header'], [/^word\/footer\d*\.xml$/, 'footer'], [/^word\/footnotes\.xml$/, 'footnote'], [/^word\/endnotes\.xml$/, 'endnote'], [/^word\/comments\.xml$/, 'comment']]
  for (const [re, part] of kinds) for (const f of pkg.list(re)) out.push({ file: f, part })
  return out
}

/* ---------- tracked changes and hidden text ---------- */

/**
 * Accept every tracked change, as Word's "Accept all changes" does for text: deleted and moved-from text goes,
 * inserted and moved-to text stays, and the record of formatting changes goes.
 */
export function acceptChanges(xml: string): string {
  let x = xml
  x = removeElements(x, 'w:del')
  x = removeElements(x, 'w:moveFrom')
  x = x.replace(/<w:(?:moveFrom|moveTo)Range(?:Start|End)\b[^>]*\/>/g, '')
  x = unwrap(x, 'w:ins')
  x = unwrap(x, 'w:moveTo')
  for (const t of ['w:rPrChange', 'w:pPrChange', 'w:sectPrChange', 'w:tblPrChange', 'w:trPrChange', 'w:tcPrChange', 'w:tblGridChange', 'w:tblPrExChange', 'w:numberingChange', 'w:cellIns', 'w:cellDel', 'w:cellMerge']) x = removeElements(x, t)
  return x
}

const VANISH = /^<w:r\b[^>]*>\s*<w:rPr>(?:(?!<\/w:rPr>)[\s\S])*<w:vanish(?:\s+w:val="(?:true|1|on)")?\s*\/>/

/** Remove runs formatted as hidden text (`w:vanish`), which Word doesn't show but anyone can turn on. */
export const removeHidden = (xml: string) => removeElements(xml, 'w:r', (el) => VANISH.test(el))

/** What Redact reads and changes: the part with tracked changes accepted and hidden text removed. */
export const normalisePart = (xml: string) => removeHidden(acceptChanges(xml))

/* ---------- paragraphs, with where their text sits in the XML ---------- */

type TNode = { start: number; end: number; tagStart: number; tag: string; text: string; at: number }
/** `start` and `end` bound the paragraph's XML. `marks` are its tabs, breaks and hyphens: one character of `text` each. */
export type WordParagraph = { text: string; nodes: TNode[]; start: number; end: number; marks: { start: number; end: number; at: number; xml: string }[] }

/**
 * Every paragraph in a part, innermost first-class: a paragraph in a text box is its own paragraph, and its text
 * isn't counted in the paragraph around it. Text is joined across runs, with tabs and breaks as characters.
 */
export function wordParagraphs(xml: string): WordParagraph[] {
  const out: WordParagraph[] = []
  const stack: WordParagraph[] = []
  const re = /<w:p(?=[\s>/])[^>]*?(\/?)>|<\/w:p>|(<w:t(?=[\s>/])[^>]*?)\/>|(<w:t(?=[\s>])[^>]*>)([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:(?:br|cr)(?=[\s/])[^>]*\/>|<w:noBreakHyphen\s*\/>/g
  for (const m of xml.matchAll(re)) {
    const s = m[0]
    if (s.startsWith('<w:p') && !s.startsWith('<w:pPr')) {
      const p: WordParagraph = { text: '', nodes: [], start: m.index!, end: m.index! + s.length, marks: [] }
      out.push(p)
      if (m[1] !== '/') stack.push(p)
      continue
    }
    if (s === '</w:p>') { const done = stack.pop(); if (done) done.end = m.index! + s.length; continue }
    const p = stack[stack.length - 1]
    if (!p) continue
    if (m[3] !== undefined) {
      const text = unescapeXml(m[4])
      const start = m.index! + m[3].length
      p.nodes.push({ start, end: start + m[4].length, tagStart: m.index!, tag: m[3], text, at: p.text.length })
      p.text += text
      continue
    }
    if (m[2] !== undefined) continue
    p.marks.push({ start: m.index!, end: m.index! + s.length, at: p.text.length, xml: s })
    p.text += s.startsWith('<w:tab') ? '\t' : s.startsWith('<w:noBreakHyphen') ? '-' : '\n'
  }
  return out
}

/** Paragraph texts of every part, as Redact reviews them. `index` counts per part kind, `at` per file. */
export async function docxReadable(bytes: Uint8Array): Promise<{ file: string; part: DocxPart; index: number; at: number; text: string }[]> {
  const pkg = await openPkg(bytes)
  const out: { file: string; part: DocxPart; index: number; at: number; text: string }[] = []
  const count = new Map<DocxPart, number>()
  for (const { file, part } of await docxTextParts(pkg)) {
    wordParagraphs(normalisePart(await pkg.read(file))).forEach((p, at) => {
      const index = count.get(part) ?? 0
      count.set(part, index + 1)
      out.push({ file, part, index, at, text: p.text })
    })
  }
  return out
}

/* ---------- redaction ---------- */

export type WordSpan = { file: string; at: number; start: number; end: number; replacement: string }

/**
 * Replace spans of paragraph text in a part's XML. Text split across runs is handled: the replacement goes in the
 * first run the span touches (keeping that run's formatting), and the rest of the span is removed from the others.
 */
export function redactPart(xml: string, spans: { at: number; start: number; end: number; replacement: string }[]): string {
  if (!spans.length) return xml
  const paras = wordParagraphs(xml)
  const edits = new Map<TNode, string>()
  const byPara = new Map<number, typeof spans>()
  for (const s of spans) byPara.set(s.at, [...(byPara.get(s.at) ?? []), s])
  for (const [at, list] of byPara) {
    const p = paras[at]
    if (!p) continue
    for (const s of [...list].sort((a, b) => b.start - a.start)) {
      let placed = false
      for (const n of p.nodes) {
        const cur = edits.get(n) ?? n.text
        const a = Math.max(s.start, n.at) - n.at, b = Math.min(s.end, n.at + n.text.length) - n.at
        if (a >= b && !(a === b && !placed && s.start === s.end)) continue
        const before = cur.slice(0, a), after = cur.slice(b)
        edits.set(n, before + (placed ? '' : s.replacement) + after)
        placed = true
      }
    }
  }
  const nodes = [...edits.keys()].sort((x, y) => y.tagStart - x.tagStart)
  let out = xml
  for (const n of nodes) {
    const tag = /xml:space="preserve"/.test(n.tag) ? n.tag : n.tag.replace(/^<w:t/, '<w:t xml:space="preserve"')
    out = out.slice(0, n.tagStart) + tag + escapeXml(edits.get(n)!) + out.slice(n.end)
  }
  return out
}

/* ---------- what else a Word file carries ---------- */

export type DocxFindings = {
  properties: string[]
  comments: number
  trackedChanges: number
  hiddenText: number
  revisionIds: boolean
  template: boolean
  docVars: boolean
  customXml: number
  embedded: number
  images: { path: string; name: string; size: number; bytes: Uint8Array }[]
  people: boolean
}

export async function inspectDocx(bytes: Uint8Array): Promise<DocxFindings> {
  const pkg = await openPkg(bytes)
  let tracked = 0, hidden = 0, rsid = false, embedded = 0
  for (const { file } of await docxTextParts(pkg)) {
    const xml = await pkg.read(file)
    tracked += (xml.match(/<w:(?:ins|del|moveFrom|moveTo)\b[^>]*>/g) ?? []).length + (xml.match(/<w:\w+PrChange\b/g) ?? []).length
    hidden += elementRanges(xml, 'w:r').filter(([s, e]) => VANISH.test(xml.slice(s, e))).length
    rsid ||= /\sw:rsid\w*="/.test(xml)
    embedded += (xml.match(/<w:object\b/g) ?? []).length
  }
  const settings = await pkg.read('word/settings.xml')
  const comments = ((await pkg.read('word/comments.xml')).match(/<w:comment\b/g) ?? []).length
  const images: DocxFindings['images'] = []
  for (const path of pkg.list(/^word\/media\//)) {
    const b = await pkg.zip.file(path)!.async('uint8array')
    images.push({ path, name: path.split('/').pop()!, size: b.length, bytes: b })
  }
  return {
    properties: await propertyNames(pkg), comments, trackedChanges: tracked, hiddenText: hidden,
    revisionIds: rsid || /<w:rsids>/.test(settings), template: /<w:attachedTemplate\b/.test(settings), docVars: /<w:docVars>/.test(settings),
    customXml: pkg.list(/^customXml\/item\d+\.xml$/).length, embedded: embedded + pkg.list(/^word\/embeddings\//).length, images,
    people: pkg.has('word/people.xml'),
  }
}

export type DocxCleanOptions = {
  acceptChanges: boolean
  hiddenText: boolean
  comments: boolean
  properties: boolean
  revisionIds: boolean
  template: boolean
  docVars: boolean
  customXml: boolean
  embedded: boolean
  /** Media paths (word/media/…) to remove, with every picture that shows them. */
  removeImages: string[]
}

export const DOCX_CLEAN_ALL: DocxCleanOptions = { acceptChanges: true, hiddenText: true, comments: true, properties: true, revisionIds: true, template: true, docVars: true, customXml: true, embedded: true, removeImages: [] }

const COMMENT_PARTS = /^word\/(?:comments|commentsExtended|commentsIds|commentsExtensible|people)\.xml$/

/** Clean a Word package in place (Redact runs this with everything on, then redacts). */
export async function cleanDocx(pkg: Pkg, o: DocxCleanOptions) {
  const parts = (await docxTextParts(pkg)).map((p) => p.file)
  const imageSet = new Set(o.removeImages)
  for (const file of parts) {
    let xml = await pkg.read(file)
    if (o.acceptChanges) xml = acceptChanges(xml)
    if (o.hiddenText) xml = removeHidden(xml)
    if (o.comments) xml = removeElements(xml.replace(/<w:comment(?:RangeStart|RangeEnd)\b[^>]*\/>/g, ''), 'w:commentReference')
    if (o.revisionIds) xml = xml.replace(/\sw:rsid\w*="[^"]*"/g, '')
    if (o.embedded) xml = removeElements(xml, 'w:object')
    if (imageSet.size) {
      const rels = parseRels(await pkg.read(relsPath(file)))
      const ids = new Set(rels.filter((r) => imageSet.has(resolveTarget(file, r.target))).map((r) => r.id))
      const uses = (el: string) => [...el.matchAll(/r:(?:embed|id|link)="([^"]+)"/g)].some((m) => ids.has(m[1]))
      if (ids.size) {
        xml = removeElements(xml, 'w:drawing', uses)
        xml = removeElements(xml, 'w:pict', uses)
        await dropRels(pkg, file, (r) => ids.has(r.id))
      }
    }
    pkg.write(file, xml)
  }
  if (o.comments) {
    for (const f of pkg.list(COMMENT_PARTS)) await dropPart(pkg, f)
    await dropRels(pkg, 'word/document.xml', (r) => /(?:^|\/)(?:comments|commentsExtended|commentsIds|commentsExtensible|people)\.xml$/.test(r.target))
  }
  let settings = await pkg.read('word/settings.xml')
  if (settings) {
    if (o.revisionIds) settings = removeElements(settings, 'w:rsids')
    if (o.template) { settings = settings.replace(/<w:attachedTemplate\b[^>]*\/>/g, ''); await dropRels(pkg, 'word/settings.xml', (r) => /attachedTemplate$/.test(r.type)) }
    if (o.docVars) settings = removeElements(settings, 'w:docVars')
    pkg.write('word/settings.xml', settings)
  }
  if (o.properties) await clearProperties(pkg)
  if (o.customXml) {
    for (const f of pkg.list(/^customXml\//)) pkg.remove(f)
    await dropRels(pkg, 'word/document.xml', (r) => /\/customXml$/.test(r.type))
    const ct = await pkg.read('[Content_Types].xml')
    pkg.write('[Content_Types].xml', ct.replace(/<Override\b[^>]*PartName="\/customXml\/[^"]*"[^>]*\/>/g, ''))
  }
  if (o.embedded) {
    for (const file of parts) await dropRels(pkg, file, (r) => /\/(?:oleObject|package)$/.test(r.type))
    for (const f of pkg.list(/^word\/embeddings\//)) pkg.remove(f)
  }
  if (imageSet.size) {
    // Remove the image files no picture uses any more.
    const still = new Set<string>()
    for (const r of pkg.list(/_rels\/[^/]+\.rels$/)) {
      const owner = r.replace(/_rels\/([^/]+)\.rels$/, '$1')
      for (const rel of parseRels(await pkg.read(r))) if (!rel.external) still.add(resolveTarget(owner, rel.target))
    }
    for (const p of imageSet) if (!still.has(p)) pkg.remove(p)
  }
}

/* ---------- scrubbing values outside reviewed text ---------- */

/**
 * The safety net after redaction: replace any redacted value still found in element text, alternative text,
 * titles, tooltips or external link targets anywhere in the package (field codes, hyperlinks, text boxes the rules
 * reached through another copy) with its replacement. Namespaces, types and names are never touched.
 */
export async function scrubPkg(pkg: Pkg, values: { re: RegExp; replacement: string }[]) {
  if (!values.length) return
  const sub = (t: string) => { for (const v of values) t = t.replace(new RegExp(v.re.source, `${v.re.flags.replace('g', '')}g`), v.replacement); return t }
  for (const path of Object.keys(pkg.zip.files).filter((p) => !pkg.zip.files[p].dir && /\.(?:xml|rels)$/.test(p) && !/\[Content_Types\]/.test(p))) {
    const xml = await pkg.read(path)
    let next: string
    if (path.endsWith('.rels')) {
      next = xml.replace(/<Relationship\b[^>]*TargetMode="External"[^>]*\/?>/g, (tag) => tag.replace(/Target="([^"]*)"/, (all, t: string) => { const u = unescapeXml(t); const r = sub(u); return r === u ? all : `Target="${escapeXml(r)}"` }))
    } else {
      next = xml.replace(/>([^<]+)</g, (all, text: string) => { const t = unescapeXml(text); const r = sub(t); return r === t ? all : `>${escapeXml(r)}<` })
        .replace(/(\s(?:descr|title|tooltip|w:tooltip|alt)=")([^"]*)"/g, (all, pre: string, val: string) => { const t = unescapeXml(val); const r = sub(t); return r === t ? all : `${pre}${escapeXml(r)}"` })
    }
    if (next !== xml) pkg.write(path, next)
  }
}

/** Every text and attribute value in a Word package's XML, for the check, with where it is. */
export async function docxAllText(bytes: Uint8Array): Promise<{ where: string; text: string }[]> {
  const pkg = await openPkg(bytes)
  const out: { where: string; text: string }[] = []
  for (const { file, part } of await docxTextParts(pkg)) {
    wordParagraphs(await pkg.read(file)).forEach((p, i) => { if (p.text.trim()) out.push({ where: `${part === 'body' ? 'the document' : `a ${part}`} (paragraph ${i + 1})`, text: p.text }) })
  }
  for (const path of Object.keys(pkg.zip.files).filter((p) => /\.(?:xml|rels)$/.test(p))) {
    const strings = readableStrings(await pkg.read(path), path)
    if (strings.length) out.push({ where: path, text: strings.join('\n') })
  }
  return out
}

export { openPkg, savePkg }
