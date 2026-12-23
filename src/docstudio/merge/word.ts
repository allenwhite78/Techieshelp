/**
 * Mail merge for Word (handoff §10): the reader's own .docx is the template. Each part's XML is read once and cut
 * into fixed text and slots, so filling a row is only joining strings, and everything around a placeholder (fonts,
 * tables, pictures, headers) stays exactly as it was. Rows become one file each, or one document with a section per
 * row. Pure: runs the same in the browser and in tests.
 */
import JSZip from 'jszip'
import { docxTextParts, normalisePart, wordParagraphs, type WordParagraph } from '../office/docx'
import { dropPart, dropRels, elementRanges, escapeXml, openPkg, parseRels, relsPath, removeElements, savePkg, unescapeXml, type Pkg } from '../office/xml'
import { brokenPlaceholders, PLACEHOLDER, placeholders, type RowValues } from './fields'

/* ---------- Word's own merge fields ---------- */

const MERGEFIELD = /^\s*MERGEFIELD\s+(?:"([^"]+)"|(\S+))([\s\S]*)$/i
const OTHER_FIELD = /^\s*(IF|NEXT|NEXTIF|SKIPIF|ADDRESSBLOCK|GREETINGLINE|MERGEREC|MERGESEQ|ASK|FILLIN|SET)\b/i
type FieldNotes = { converted: number; switches: number; other: Set<string>; unread: number }

const firstProps = (xml: string) => /<w:rPr>[\s\S]*?<\/w:rPr>/.exec(xml)?.[0] ?? ''
const asRun = (name: string, props: string) => `<w:r>${props}<w:t xml:space="preserve">{{${escapeXml(name)}}}</w:t></w:r>`

/** Turn Word's MERGEFIELD fields into {{placeholders}}, keeping the look of the text they showed. */
export function convertMergeFields(xml: string, notes: FieldNotes): string {
  const edits: { start: number; end: number; text: string }[] = []
  const read = (instr: string) => {
    const m = MERGEFIELD.exec(instr)
    if (!m) { const o = OTHER_FIELD.exec(instr); if (o) notes.other.add(o[1].toUpperCase()); return null }
    if (/\\[@#bf]/.test(m[3])) notes.switches++
    return (m[1] ?? m[2]).trim()
  }
  for (const [s, e] of elementRanges(xml, 'w:fldSimple')) {
    const el = xml.slice(s, e)
    const name = read(unescapeXml(/\bw:instr="([^"]*)"/.exec(el)?.[1] ?? ''))
    if (name) edits.push({ start: s, end: e, text: asRun(name, firstProps(el)) })
  }
  // Complex fields: begin … instruction … separate … result … end, spread over several runs.
  const runs = elementRanges(xml, 'w:r')
  const runAt = (i: number) => runs.filter(([s, e]) => s <= i && i < e).pop()
  const stack: { begin: number; instr: string; separated: number; nested: boolean }[] = []
  for (const m of xml.matchAll(/<w:fldChar\b[^>]*w:fldCharType="(begin|separate|end)"[^>]*>|<w:instrText\b[^>]*>([\s\S]*?)<\/w:instrText>/g)) {
    const top = stack[stack.length - 1]
    if (m[1] === 'begin') { if (top) top.nested = true; stack.push({ begin: m.index!, instr: '', separated: 0, nested: false }); continue }
    if (!top) continue
    if (m[2] !== undefined) { if (!top.separated) top.instr += unescapeXml(m[2]); continue }
    if (m[1] === 'separate') { top.separated = m.index!; continue }
    stack.pop()
    const name = read(top.instr)
    if (!name) continue
    const a = runAt(top.begin), b = runAt(m.index!)
    if (!a || !b || stack.length || top.nested) { notes.unread++; continue }
    const slice = xml.slice(a[0], b[1])
    // Only swap a field that sits in whole runs of one paragraph, with nothing else sharing its first and last run.
    const between = removeElements(slice, 'w:r').replace(/<w:(?:proofErr|bookmarkStart|bookmarkEnd)\b[^>]*\/>/g, '').trim()
    const sharing = /<w:t[\s>]/.test(xml.slice(a[0], top.begin)) || /<w:t[\s>]/.test(xml.slice(m.index!, b[1]))
    if (between || sharing) { notes.unread++; continue }
    const kept = [...slice.matchAll(/<w:bookmark(?:Start|End)\b[^>]*\/>/g)].map((x) => x[0]).join('')
    const shown = top.separated ? xml.slice(top.separated, b[1]) : ''
    edits.push({ start: a[0], end: b[1], text: asRun(name, firstProps(shown.slice(shown.indexOf('</w:r>') + 6)) || firstProps(slice)) + kept })
  }
  notes.converted += edits.length
  let out = xml
  for (const e of edits.sort((x, y) => y.start - x.start)) out = out.slice(0, e.start) + e.text + out.slice(e.end)
  return out
}

/* ---------- a part, cut into fixed text and slots ---------- */

type Slot = (v: RowValues) => string
type Piece = string | Slot
type Compiled = Piece[]

/** Characters XML can't hold (control characters pasted into a cell), removed. */
const legal = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
/** A value as Word text: line breaks and tabs become Word's own. */
const wordText = (s: string) => escapeXml(legal(s).replace(/\r\n?/g, '\n')).replace(/\n/g, '</w:t><w:br/><w:t xml:space="preserve">').replace(/\t/g, '</w:t><w:tab/><w:t xml:space="preserve">')

const names = (text: string) => [...text.matchAll(PLACEHOLDER)].map((m) => m[1].trim())
/** A line that would hold nothing but punctuation once its placeholders are empty: "{{Town}}, {{County}}". */
const onlyPlaceholders = (line: string) => names(line).length > 0 && /^[\s,;.·|–-]*$/.test(line.replace(PLACEHOLDER, ''))
const isEmpty = (v: RowValues, fields: string[]) => fields.every((f) => { const x = v(f); return x !== undefined && x.trim() === '' })
const plainBreak = (x: string) => !/w:type="(?:page|column)"/.test(x)

/** Paragraphs that must stay even when empty: ones holding a picture, a section's settings, a field or another paragraph. */
const mustStay = (el: string) => /<w:(?:sectPr|drawing|pict|object|fldChar|commentRangeStart|footnoteReference|endnoteReference)\b/.test(el) || (el.match(/<w:p[\s>]/g) ?? []).length > 1
  || (el.match(/<w:bookmarkStart\b/g) ?? []).length !== (el.match(/<w:bookmarkEnd\b/g) ?? []).length

function compile(xml: string, dropLines: boolean, wrap: (s: string) => string): Compiled {
  const edits: { start: number; end: number; piece: Slot }[] = []
  const drops: { start: number; end: number; fields: string[] }[] = []
  for (const p of wordParagraphs(xml)) {
    if (!p.text.includes('{{') || !names(p.text).length) continue
    const lines = splitLines(p)
    const gone = lines.map((l) => (dropLines && onlyPlaceholders(l.text) ? names(l.text) : null))
    // The next thing after the paragraph has to be a paragraph: a table cell or text box can't be left without one.
    if (gone.every(Boolean) && /^\s*<w:p[\s>/]/.test(xml.slice(p.end, p.end + 40)) && !mustStay(xml.slice(p.start, p.end))) drops.push({ start: p.start, end: p.end, fields: gone.flatMap((g) => g!) })
    const kept = (v: RowValues, i: number) => !gone[i] || !isEmpty(v, gone[i]!)
    if (lines.length > 1 && gone.some(Boolean)) {
      // Keep one break between lines that stay.
      p.marks.filter((k) => k.xml.startsWith('<w:br') && plainBreak(k.xml)).forEach((k, i) => {
        if (i + 1 >= lines.length) return
        edits.push({ start: k.start, end: k.end, piece: (v) => (kept(v, i + 1) && lines.slice(0, i + 1).some((_, j) => kept(v, j)) ? k.xml : '') })
      })
    }
    const found = [...p.text.matchAll(PLACEHOLDER)].map((m) => ({ name: m[1].trim(), start: m.index!, end: m.index! + m[0].length }))
    const lineOf = (i: number) => lines.findIndex((l) => i >= l.start && i < l.end + 1)
    for (const node of p.nodes) {
      const a = node.at, b = node.at + node.text.length
      const here = found.filter((f) => f.start < b && f.end > a)
      if (!here.length && !(gone.some(Boolean) && node.text)) continue
      const bits: (string | { name: string })[] = []
      let i = a
      for (const f of here) {
        bits.push(node.text.slice(i - a, Math.max(i, f.start) - a))
        // The value goes in the first run the placeholder touches, so it takes that run's look.
        if (f.start >= a) bits.push({ name: f.name })
        i = Math.min(b, f.end)
      }
      bits.push(node.text.slice(i - a))
      const tag = /xml:space="preserve"/.test(node.tag) ? node.tag : node.tag.replace(/^<w:t/, '<w:t xml:space="preserve"')
      const at = lineOf(a)
      edits.push({
        start: node.tagStart, end: node.end,
        piece: (v) => tag + (at >= 0 && !kept(v, at) ? '' : bits.map((x) => {
          if (typeof x === 'string') return escapeXml(x)
          const value = v(x.name)
          return value === undefined ? `{{${escapeXml(x.name)}}}` : wordText(wrap(value))
        }).join('')),
      })
    }
  }
  const build = (from: number, to: number, list: typeof edits): Compiled => {
    const out: Compiled = []
    let i = from
    for (const e of list) { out.push(xml.slice(i, e.start), e.piece); i = e.end }
    out.push(xml.slice(i, to))
    return out
  }
  edits.sort((x, y) => x.start - y.start)
  const all: typeof edits = []
  let k = 0
  for (const d of drops) {
    while (k < edits.length && edits[k].start < d.start) all.push(edits[k++])
    const inner: typeof edits = []
    while (k < edits.length && edits[k].start < d.end) inner.push(edits[k++])
    const body = build(d.start, d.end, inner)
    all.push({ start: d.start, end: d.end, piece: (v) => (isEmpty(v, d.fields) ? '' : render(body, v)) })
  }
  while (k < edits.length) all.push(edits[k++])
  return build(0, xml.length, all)
}

const render = (c: Compiled, v: RowValues) => { let s = ''; for (const p of c) s += typeof p === 'string' ? p : p(v); return s }

/** A paragraph's lines, split at line breaks (not page breaks), as ranges of its text. */
function splitLines(p: WordParagraph): { start: number; end: number; text: string }[] {
  const out: { start: number; end: number; text: string }[] = []
  let from = 0
  for (const k of p.marks) if (k.xml.startsWith('<w:br') && plainBreak(k.xml)) { out.push({ start: from, end: k.at, text: p.text.slice(from, k.at) }); from = k.at + 1 }
  out.push({ start: from, end: p.text.length, text: p.text.slice(from) })
  return out
}

/* ---------- the template ---------- */

export type Template = {
  fields: string[]
  /** Things the reader should know about the template, in plain words. */
  notes: string[]
  size: number
  pkg: Pkg
  /** Each part with text in it: body, headers, footers and notes, ready to fill. */
  parts: { file: string; xml: string }[]
}

const DOCX_TEMPLATE_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.template.main+xml'
const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'

export async function readTemplate(bytes: Uint8Array): Promise<Template> {
  const pkg = await openPkg(bytes)
  if (!pkg.has('word/document.xml')) throw new Error('This isn’t a Word document (.docx).')
  const found: FieldNotes = { converted: 0, switches: 0, other: new Set(), unread: 0 }
  const parts: Template['parts'] = []
  const fields: string[] = [], broken: string[] = [], seen = new Set<string>()
  let tracked = false, comments = false
  for (const { file, part } of await docxTextParts(pkg)) {
    if (part === 'comment') continue
    let xml = await pkg.read(file)
    tracked ||= /<w:(?:ins|del|moveFrom|moveTo)\b[^>]*>/.test(xml)
    comments ||= /<w:commentReference\b/.test(xml)
    xml = normalisePart(xml).replace(/<w:comment(?:RangeStart|RangeEnd)\b[^>]*\/>/g, '')
    xml = convertMergeFields(removeElements(xml, 'w:commentReference'), found)
    for (const p of wordParagraphs(xml)) {
      if (!/\{\{|\}\}/.test(p.text)) continue
      for (const f of placeholders(p.text)) { const k = f.toLowerCase(); if (!seen.has(k)) { seen.add(k); fields.push(f) } }
      for (const b of brokenPlaceholders(p.text)) if (!broken.includes(b)) broken.push(b)
    }
    pkg.write(file, xml)
    parts.push({ file, xml })
  }
  for (const f of pkg.list(/^word\/(?:comments|commentsExtended|commentsIds|commentsExtensible|people)\.xml$/)) await dropPart(pkg, f)
  await dropRels(pkg, 'word/document.xml', (r) => /(?:^|\/)(?:comments|commentsExtended|commentsIds|commentsExtensible|people)\.xml$/.test(r.target))
  // A Word mail merge template remembers its data source, with its path: it would ask the reader's recipient to open it.
  const settings = await pkg.read('word/settings.xml')
  const source = /<w:mailMerge\b/.test(settings)
  if (source) { pkg.write('word/settings.xml', removeElements(settings, 'w:mailMerge')); await dropRels(pkg, 'word/settings.xml', (r) => /\/(?:mailMergeSource|mailMergeHeaderSource|recipientData)$/.test(r.type)) }
  if (source) for (const f of pkg.list(/^word\/recipientData\d*\.xml$/)) await dropPart(pkg, f)
  const ct = await pkg.read('[Content_Types].xml')
  if (ct.includes(DOCX_TEMPLATE_TYPE)) pkg.write('[Content_Types].xml', ct.replace(DOCX_TEMPLATE_TYPE, DOCX_TYPE))

  const links: string[] = []
  for (const f of pkg.list(/^word\/_rels\/.*\.rels$/)) for (const r of parseRels(await pkg.read(f))) if (r.external && /\{\{|%7B%7B/i.test(r.target)) links.push(r.target)
  const notes: string[] = []
  if (broken.length) notes.push(`${broken.length === 1 ? 'This looks' : 'These look'} like a placeholder but the curly brackets don’t match: ${broken.slice(0, 5).map((b) => `“${b}”`).join(', ')}. ${broken.length === 1 ? 'It' : 'They'} will be left as written.`)
  if (found.converted) notes.push(`${found.converted} Word merge field${found.converted === 1 ? ' was' : 's were'} read as ${found.converted === 1 ? 'a placeholder' : 'placeholders'}.`)
  if (found.switches) notes.push('Date and number formats set inside Word’s merge fields aren’t used. Choose them under “Write as” instead.')
  if (found.other.size) notes.push(`Word’s ${[...found.other].join(', ')} field${found.other.size === 1 ? ' isn’t' : 's aren’t'} supported, so ${found.other.size === 1 ? 'it stays' : 'they stay'} as ${found.other.size === 1 ? 'it is' : 'they are'}.`)
  if (found.unread) notes.push(`${found.unread} merge field${found.unread === 1 ? '' : 's'} couldn’t be read. Type ${found.unread === 1 ? 'it' : 'them'} as {{placeholders}} instead.`)
  if (links.length) notes.push('A link’s address has a placeholder in it. Only text is filled in, not link addresses.')
  if (tracked) notes.push('The template has tracked changes. They’re accepted in the files this makes.')
  if (comments) notes.push('Comments in the template are left out.')
  return { fields, notes, size: bytes.length, pkg, parts }
}

/* ---------- a preview ---------- */

export type PreviewLine = { part: 'header' | 'body' | 'footer' | 'note'; runs: { text: string; value: boolean }[] }
const OPEN = '\ue000', CLOSE = '\ue001'

/** One row's text, with what came from the data marked. */
export function previewRow(t: Template, v: RowValues, dropLines: boolean): PreviewLine[] {
  const out: PreviewLine[] = []
  const order = (f: string) => (/header/.test(f) ? 0 : /document/.test(f) ? 1 : /note/.test(f) ? 2 : 3)
  for (const { file, xml } of [...t.parts].sort((a, b) => order(a.file) - order(b.file))) {
    const part = (['header', 'body', 'note', 'footer'] as const)[order(file)]
    const filled = render(compile(xml, dropLines, (s) => (s ? OPEN + s + CLOSE : '')), v)
    // A text box is written twice, once for older versions of Word: show it once.
    for (const p of wordParagraphs(removeElements(filled, 'mc:Fallback'))) {
      const runs: PreviewLine['runs'] = []
      for (const [i, chunk] of p.text.split(OPEN).entries()) {
        const [value, rest] = i === 0 ? ['', chunk] : chunk.split(CLOSE)
        if (value) runs.push({ text: value, value: true })
        if (rest) runs.push({ text: rest, value: false })
      }
      if (runs.length || part === 'body') out.push({ part, runs })
    }
  }
  return out
}

/* ---------- one file per row ---------- */

const same = (s: string) => s
/** Already compressed, so packing them again for every row only costs time. */
const PACKED = /\.(?:png|jpe?g|gif|webp|emf\.gz)$/i

/** Makes one row's file at a time, so a long run can show its progress and be stopped. */
export async function rowFiles(t: Template, dropLines: boolean): Promise<(v: RowValues) => Promise<Uint8Array>> {
  const compiled = new Map(t.parts.map((p) => [p.file, compile(p.xml, dropLines, same)]))
  const fixed: [string, Uint8Array][] = []
  for (const [name, f] of Object.entries(t.pkg.zip.files)) if (!f.dir && !compiled.has(name)) fixed.push([name, await f.async('uint8array')])
  const order = Object.keys(t.pkg.zip.files)
  fixed.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
  return async (v) => {
    const zip = new JSZip()
    for (const [name, b] of fixed) zip.file(name, b, { createFolders: false, compression: PACKED.test(name) ? 'STORE' : 'DEFLATE' })
    for (const [name, c] of compiled) zip.file(name, render(c, v), { createFolders: false, compression: 'DEFLATE' })
    return zip.generateAsync({ type: 'uint8array' })
  }
}

/* ---------- every row in one document ---------- */

const attr = (el: string, name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(el)?.[1]
const REFS = /<w:(header|footer)Reference\b[^>]*\/>/g

/** A section's settings, so this copy starts on a new page with its pages numbered from 1. */
function firstSection(sect: string, notes: boolean): string {
  let s = sect.endsWith('/>') && !sect.includes('</w:sectPr>') ? sect.replace(/\/>$/, '></w:sectPr>') : sect
  s = s.replace(/<w:type\b[^>]*w:val="(?:continuous|nextColumn)"[^>]*\/>/, '<w:type w:val="nextPage"/>')
  if (/<w:pgNumType\b/.test(s)) { if (!/<w:pgNumType\b[^>]*w:start=/.test(s)) s = s.replace('<w:pgNumType', '<w:pgNumType w:start="1"') }
  else {
    // The schema fixes the order: page number settings come before columns and everything after them.
    const at = s.search(/<w:(?:cols|formProt|vAlign|noEndnote|titlePg|textDirection|bidi|rtlGutter|docGrid|printerSettings|sectPrChange)\b|<\/w:sectPr>/)
    s = `${s.slice(0, at)}<w:pgNumType w:start="1"/>${s.slice(at)}`
  }
  if (notes && !/<w:footnotePr\b/.test(s)) {
    const at = s.search(/<w:(?!headerReference|footerReference|sectPr\b)\w+|<\/w:sectPr>/)
    s = `${s.slice(0, at)}<w:footnotePr><w:numRestart w:val="eachSect"/></w:footnotePr>${s.slice(at)}`
  }
  return s
}

/** Why this template can't go into one document, or null when it can. */
export function cannotCombine(t: Template): string | null {
  const sects = [...bodyOf(t).matchAll(/<w:sectPr\b[^>]*?(?:\/>|>[\s\S]*?<\/w:sectPr>)/g)].map((m) => m[0])
  const kinds = (s: string) => [...s.matchAll(REFS)].map((m) => `${m[1]}:${attr(m[0], 'w:type') ?? 'default'}`)
  const first = new Set(kinds(sects[0] ?? ''))
  // A section without its own header takes the one before it, which would be the previous person's.
  if (sects.slice(1).some((s) => kinds(s).some((k) => !first.has(k)))) return 'Later sections of this template have headers or footers that the first one doesn’t, so one combined document would repeat them in the wrong place. Make one file per row instead.'
  return null
}
const bodyOf = (t: Template) => t.parts.find((p) => p.file === 'word/document.xml')!.xml

/** Lists start again at 1 for each row: every copy needs its own numbering, in the body and through styles. */
async function listsOf(t: Template, body: string) {
  const numbering = await t.pkg.read('word/numbering.xml')
  const styles = await t.pkg.read('word/styles.xml')
  const abstract = new Map([...numbering.matchAll(/<w:abstractNum\b[\s\S]*?<\/w:abstractNum>/g)].map((m) => [attr(m[0], 'w:abstractNumId')!, m[0]]))
  const nums = new Map<string, { abstract: string; levels: string[] }>()
  for (const m of numbering.matchAll(/<w:num\b[\s\S]*?<\/w:num>/g)) {
    const id = attr(m[0], 'w:numId')!, a = attr(/<w:abstractNumId\b[^>]*>/.exec(m[0])?.[0] ?? '', 'w:val') ?? ''
    const def = abstract.get(a) ?? ''
    const lvls = [...def.matchAll(/<w:lvl\b[\s\S]*?<\/w:lvl>/g)].map((x) => x[0])
    if (lvls.length && lvls.every((l) => /<w:numFmt w:val="(?:bullet|none)"/.test(l))) continue
    const over = [...m[0].matchAll(/<w:lvlOverride\b[\s\S]*?<\/w:lvlOverride>/g)].map((x) => x[0])
    nums.set(id, {
      abstract: a,
      levels: Array.from({ length: 9 }, (_, i) => {
        const own = over.find((o) => attr(o, 'w:ilvl') === String(i)) ?? ''
        const lvl = lvls.find((l) => attr(l, 'w:ilvl') === String(i)) ?? ''
        const start = /<w:startOverride w:val="(\d+)"/.exec(own)?.[1] ?? /<w:start w:val="(\d+)"/.exec(/<w:lvl\b[\s\S]*<\/w:lvl>/.exec(own)?.[0] ?? lvl)?.[1] ?? '1'
        return `<w:lvlOverride w:ilvl="${i}"><w:startOverride w:val="${start}"/>${/<w:lvl\b[\s\S]*<\/w:lvl>/.exec(own)?.[0] ?? ''}</w:lvlOverride>`
      }),
    })
  }
  const byStyle = new Map<string, { num: string; level: string }>()
  for (const m of styles.matchAll(/<w:style\b[^>]*w:type="paragraph"[^>]*>[\s\S]*?<\/w:style>/g)) {
    const np = /<w:numPr>([\s\S]*?)<\/w:numPr>/.exec(m[0])?.[1]
    const id = np && /<w:numId w:val="(\d+)"/.exec(np)?.[1]
    if (id && nums.has(id)) byStyle.set(attr(m[0], 'w:styleId')!, { num: id, level: /<w:ilvl w:val="(\d+)"/.exec(np)?.[1] ?? '0' })
  }
  // Say the numbering on the paragraph itself where it comes only from the style, so it can change per copy.
  const direct = byStyle.size ? body.replace(/<w:pPr>((?:(?!<\/w:pPr>)[\s\S])*?)<\/w:pPr>/g, (all, inner: string) => {
    const s = byStyle.get(/<w:pStyle w:val="([^"]*)"/.exec(inner)?.[1] ?? '')
    if (!s || /<w:numPr>/.test(inner)) return all
    const at = /^(?:\s*<w:(?:pStyle|keepNext|keepLines|pageBreakBefore|framePr|widowControl)\b[^>]*\/>)*/.exec(inner)![0].length
    return `<w:pPr>${inner.slice(0, at)}<w:numPr><w:ilvl w:val="${s.level}"/><w:numId w:val="${s.num}"/></w:numPr>${inner.slice(at)}</w:pPr>`
  }) : body
  const used = [...new Set([...direct.matchAll(/<w:numId w:val="(\d+)"/g)].map((m) => m[1]))].filter((id) => nums.has(id))
  const top = Math.max(0, ...[...numbering.matchAll(/<w:num\b[^>]*w:numId="(\d+)"/g)].map((m) => Number(m[1])))
  return { direct, numbering, used, nums, top }
}

/** Notes at the foot of the page or the end: each copy needs its own set, with its own numbers. */
type Notes = { file: string; kind: 'footnote' | 'endnote'; head: string; fixed: string; items: { id: number; parts: Compiled }[]; tail: string; step: number }
function notesOf(t: Template, kind: Notes['kind'], dropLines: boolean): Notes | null {
  const p = t.parts.find((x) => x.file === `word/${kind}s.xml`)
  if (!p) return null
  const all = elementRanges(p.xml, `w:${kind}`)
  if (!all.length) return null
  const items: Notes['items'] = []
  let fixed = ''
  for (const [s, e] of all) {
    const el = p.xml.slice(s, e), id = Number(attr(el, 'w:id'))
    if (/^<[^>]*w:type="(?!normal)/.test(el) || id < 1) fixed += el
    else items.push({ id, parts: compile(el, dropLines, same) })
  }
  if (!items.length) return null
  return { file: p.file, kind, head: p.xml.slice(0, all[0][0]), fixed, items, tail: p.xml.slice(all[all.length - 1][1]), step: Math.max(...items.map((i) => i.id)) + 1 }
}
const newId = (xml: string, id: number) => xml.replace(/\bw:id="[^"]*"/, `w:id="${id}"`)

export async function combined(t: Template, rows: RowValues[], dropLines: boolean, progress?: (done: number) => Promise<void> | void): Promise<Uint8Array> {
  const problem = cannotCombine(t)
  if (problem) throw new Error(problem)
  const xml = bodyOf(t)
  const from = xml.indexOf('>', xml.indexOf('<w:body')) + 1, to = xml.lastIndexOf('</w:body>')
  const whole = xml.slice(from, to)
  const lastSect = elementRanges(whole, 'w:sectPr').filter(([, e]) => whole.slice(e).trim() === '').pop()
  const lists = await listsOf(t, lastSect ? whole.slice(0, lastSect[0]) : whole)
  const sect = lastSect ? whole.slice(...lastSect) : '<w:sectPr></w:sectPr>'
  const body = compile(lists.direct, dropLines, same)
  const notes = (['footnote', 'endnote'] as const).map((k) => notesOf(t, k, dropLines)).filter((x): x is Notes => !!x)
  const noteXml = notes.map((n) => [n.head, n.fixed])
  const hasFootnotes = notes.some((n) => n.kind === 'footnote')
  const sections = elementRanges(lists.direct, 'w:sectPr').length + 1
  const marks = [...new Set([...lists.direct.matchAll(/<w:bookmarkStart\b[^>]*w:name="([^"]*)"/g)].map((m) => m[1]))]
  const marksRe = marks.length ? new RegExp(`(w:name="|w:anchor="|(?:REF|PAGEREF|NOTEREF)\\s+)(${marks.sort((a, b) => b.length - a.length).map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?=["\\s<])`, 'g') : null

  // Headers and footers with placeholders in them are written once per row.
  const rels = parseRels(await t.pkg.read(relsPath('word/document.xml')))
  const personal = new Map<string, { file: string; compiled: Compiled; type: string; rels: string }>()
  for (const p of t.parts) {
    if (!/^word\/(?:header|footer)\d*\.xml$/.test(p.file)) continue
    // "Page 1 of 2" has to count this copy's pages, not the whole document's.
    const fixed = sections === 1 ? p.xml.replace(/(<w:instrText\b[^>]*>\s*)NUMPAGES\b/g, '$1SECTIONPAGES').replace(/(w:instr="\s*)NUMPAGES\b/g, '$1SECTIONPAGES') : p.xml
    if (fixed !== p.xml) t.pkg.write(p.file, fixed)
    if (!placeholders(wordParagraphs(fixed).map((x) => x.text).join('\n')).length) continue
    const r = rels.find((x) => !x.external && `word/${x.target.replace(/^\/word\//, '')}` === p.file)
    if (r) personal.set(r.id, { file: p.file, compiled: compile(fixed, dropLines, same), type: r.type, rels: t.pkg.has(relsPath(p.file)) ? await t.pkg.read(relsPath(p.file)) : '' })
  }
  const restore = t.parts.map((p) => [p.file, p.xml] as const)
  const pkg = await openPkg(await savePkg(t.pkg))
  for (const [f, x] of restore) t.pkg.write(f, x)

  const addRels: string[] = [], addTypes: string[] = [], addNums: string[] = [], out: string[] = []
  let shape = 1, mark = 1
  for (const [k, v] of rows.entries()) {
    let copy = render(body, v)
    let end = sect
    if (lists.used.length && k > 0) {
      const map = new Map(lists.used.map((id, i) => [id, lists.top + (k - 1) * lists.used.length + i + 1]))
      copy = copy.replace(/<w:numId w:val="(\d+)"/g, (all, id: string) => (map.has(id) ? `<w:numId w:val="${map.get(id)}"` : all))
      for (const [id, to] of map) { const n = lists.nums.get(id)!; addNums.push(`<w:num w:numId="${to}"><w:abstractNumId w:val="${n.abstract}"/>${n.levels.join('')}</w:num>`) }
    }
    for (const [i, n] of notes.entries()) {
      for (const it of n.items) noteXml[i].push(newId(render(it.parts, v), it.id + k * n.step))
      if (k) copy = copy.replace(new RegExp(`<w:${n.kind}Reference\\b[^>]*/>`, 'g'), (el) => newId(el, Number(attr(el, 'w:id')) + k * n.step))
    }
    // Numbers that must be unique in a document: bookmarks, shapes, content controls and paragraph marks.
    if (k) {
      if (marksRe) copy = copy.replace(marksRe, (_, pre: string, name: string) => `${pre}${name.slice(0, 32)}_${k + 1}`)
      copy = copy.replace(/\sw14:(?:paraId|textId)="[^"]*"/g, '').replace(/(<w:sdtPr>(?:(?!<\/w:sdtPr>)[\s\S])*?)<w:id\b[^>]*\/>/g, '$1')
    }
    if (marks.length) {
      const base = mark
      const ids = new Map<string, number>()
      copy = copy.replace(/<w:bookmark(?:Start|End)\b[^>]*>/g, (el) => { const id = attr(el, 'w:id')!; if (!ids.has(id)) ids.set(id, base + ids.size); return newId(el, ids.get(id)!) })
      mark = base + ids.size
    }
    copy = copy.replace(/(<wp:docPr\b[^>]*?\bid=")\d+"/g, (_, pre: string) => `${pre}${shape++}"`)
    if (personal.size) {
      const mine = new Map<string, string>()
      for (const [id, p] of personal) {
        const name = p.file.replace(/^word\/(\w+)\.xml$/, `$1-row${k + 1}.xml`), rid = `${id}row${k + 1}`
        pkg.write(`word/${name}`, render(p.compiled, v))
        if (p.rels) pkg.write(relsPath(`word/${name}`), p.rels)
        addRels.push(`<Relationship Id="${rid}" Type="${p.type}" Target="${name}"/>`)
        addTypes.push(`<Override PartName="/word/${name}" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${/header/.test(p.file) ? 'header' : 'footer'}+xml"/>`)
        mine.set(id, rid)
      }
      const point = (x: string) => x.replace(REFS, (el) => el.replace(/r:id="([^"]*)"/, (all, id: string) => (mine.has(id) ? `r:id="${mine.get(id)}"` : all)))
      copy = point(copy); end = point(end)
    }
    // The first section of each copy starts the new page.
    const inner = elementRanges(copy, 'w:sectPr')[0]
    if (inner) copy = copy.slice(0, inner[0]) + firstSection(copy.slice(...inner), hasFootnotes) + copy.slice(inner[1])
    else end = firstSection(end, hasFootnotes)
    out.push(k === rows.length - 1 ? copy + end : closeSection(copy, end))
    if (progress && k % 25 === 24) await progress(k + 1)
  }

  pkg.write('word/document.xml', xml.slice(0, from) + out.join('') + xml.slice(to))
  if (addRels.length) { const p = relsPath('word/document.xml'); pkg.write(p, (await pkg.read(p)).replace('</Relationships>', `${addRels.join('')}</Relationships>`)) }
  if (addTypes.length) pkg.write('[Content_Types].xml', (await pkg.read('[Content_Types].xml')).replace('</Types>', `${addTypes.join('')}</Types>`))
  if (addNums.length) { const at = lists.numbering.search(/<w:numIdMacAtCleanup\b|<\/w:numbering>/); pkg.write('word/numbering.xml', lists.numbering.slice(0, at) + addNums.join('') + lists.numbering.slice(at)) }
  for (const [i, n] of notes.entries()) pkg.write(n.file, noteXml[i].join('') + n.tail)
  return savePkg(pkg)
}

/** End a copy's section in its last paragraph, as Word does, so no blank line is added; after a table, in a tiny one. */
function closeSection(copy: string, sect: string): string {
  const last = /<\/w:p>\s*$/.test(copy) ? elementRanges(copy, 'w:p').filter(([, e]) => copy.slice(e).trim() === '').shift() : undefined
  const small = `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>${sect}</w:pPr></w:p>`
  if (!last) {
    const empty = /<w:p(\s[^>]*)?\/>\s*$/.exec(copy)
    return empty ? `${copy.slice(0, empty.index)}<w:p><w:pPr>${sect}</w:pPr></w:p>` : copy + small
  }
  const el = copy.slice(...last)
  if (/^<w:p\b[^>]*>\s*<w:pPr>(?:(?!<\/w:pPr>)[\s\S])*<w:sectPr\b/.test(el)) return copy + small
  const open = /^<w:p\b[^>]*>/.exec(el)![0]
  const rest = el.slice(open.length)
  const props = /^\s*<w:pPr>/.exec(rest)
  const next = props ? open + rest.slice(0, rest.indexOf('</w:pPr>')) + sect + rest.slice(rest.indexOf('</w:pPr>')) : `${open}<w:pPr>${sect}</w:pPr>${rest.replace(/^\s*<w:pPr\s*\/>/, '')}`
  return copy.slice(0, last[0]) + next + copy.slice(last[1])
}
