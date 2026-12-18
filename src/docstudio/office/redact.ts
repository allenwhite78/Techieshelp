/**
 * Apply for Word and Excel (handoff §2.4–2.5): redact in place, clean what the file carries, scrub any copy of a
 * redacted value left elsewhere in the package, then read the output back and search all of it. Pure.
 */
import { findSurvivors, survivorPattern, valuesToVerify, type ApplySettings, type Survivor } from '../apply'
import { spanReplacement, type Candidate } from '../detect'
import { labelFor } from '../redact'
import type { TextUnit } from '../units'
import { DOCX_CLEAN_ALL, cleanDocx, docxAllText, docxTextParts, inspectDocx, normalisePart, redactPart, scrubPkg } from './docx'
import { XLSX_REDACT_CLEAN, cleanXlsx, inspectXlsx, pruneSharedStrings, redactCells, renameSheets, xlsxAllText, xlsxSheetList } from './xlsx'
import { openPkg, savePkg, unescapeXml, type Pkg } from './xml'

type Match = Candidate & { label?: string }

export type OfficeOptions = { removeComments: boolean; removeImages: string[] }
export type OfficeResult = { bytes: Uint8Array; survivors: Survivor[]; leftovers: string[]; removed: string[]; warnings: string[]; count: number; keptElsewhere: number }

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** The replacement for each accepted match, numbered across the whole file, and the first replacement per value. */
function replacements(matches: Match[], s: ApplySettings) {
  const numbering = new Map<string, string>()
  const byMatch = new Map<string, string>()
  const byValue = new Map<string, string>()
  for (const m of matches.filter((x) => x.accepted)) {
    const r = spanReplacement({ ...m, label: s.labelMode === 'none' ? undefined : labelFor(s.labelMode, s.codes, m.label) }, s.textStyle, numbering)
    byMatch.set(m.id, r)
    if (!byValue.has(m.value.toLowerCase())) byValue.set(m.value.toLowerCase(), r)
  }
  return { byMatch, byValue }
}

function scrubList(matches: Match[], byValue: Map<string, string>) {
  const { check, keptElsewhere } = valuesToVerify(matches.map((m) => ({ value: m.value, accepted: m.accepted })))
  const values = check.flatMap((v) => { const re = survivorPattern(v); return re ? [{ re, replacement: byValue.get(v.toLowerCase()) ?? '[REDACTED]' }] : [] })
  return { check, keptElsewhere, values }
}

/* ---------- Word ---------- */

export async function redactDocx(bytes: Uint8Array, units: TextUnit[], matches: Match[], s: ApplySettings, o: OfficeOptions): Promise<OfficeResult> {
  const before = await inspectDocx(bytes)
  const pkg = await openPkg(bytes)
  // The same reading Redact reviewed: tracked changes accepted and hidden text gone.
  for (const { file } of await docxTextParts(pkg)) pkg.write(file, normalisePart(await pkg.read(file)))

  const { byMatch, byValue } = replacements(matches, s)
  const unitById = new Map(units.map((u) => [u.id, u]))
  const perFile = new Map<string, { at: number; start: number; end: number; replacement: string }[]>()
  for (const m of matches.filter((x) => x.accepted)) {
    const l = unitById.get(m.unitId)?.location
    if (l?.kind !== 'paragraph' || l.file === undefined || l.at === undefined) continue
    perFile.set(l.file, [...(perFile.get(l.file) ?? []), { at: l.at, start: m.start, end: m.end, replacement: byMatch.get(m.id)! }])
  }
  for (const [file, spans] of perFile) pkg.write(file, redactPart(await pkg.read(file), spans))

  await cleanDocx(pkg, { ...DOCX_CLEAN_ALL, acceptChanges: false, hiddenText: false, comments: o.removeComments, removeImages: o.removeImages })
  const { check, keptElsewhere, values } = scrubList(matches, byValue)
  await scrubPkg(pkg, values)
  const out = await savePkg(pkg)

  const after = await inspectDocx(out)
  const leftovers: string[] = []
  if (after.properties.length) leftovers.push(`document properties (${after.properties.join(', ')})`)
  if (after.trackedChanges) leftovers.push('tracked changes')
  if (after.hiddenText) leftovers.push('hidden text')
  if (o.removeComments && after.comments) leftovers.push('comments')
  if (after.customXml) leftovers.push('custom XML data')
  if (after.embedded) leftovers.push('embedded objects')
  if (after.revisionIds || after.template || after.docVars) leftovers.push('revision IDs, template path or document variables')
  const removed: string[] = []
  if (before.trackedChanges) removed.push(`${plural(before.trackedChanges, 'tracked change')} (accepted)`)
  if (before.hiddenText) removed.push(plural(before.hiddenText, 'piece of hidden text', 'pieces of hidden text'))
  if (o.removeComments && before.comments) removed.push(plural(before.comments, 'comment'))
  if (before.properties.length) removed.push(`properties (${before.properties.join(', ')})`)
  if (before.revisionIds) removed.push('revision IDs')
  if (before.template) removed.push('template path')
  if (before.docVars) removed.push('document variables')
  if (before.customXml) removed.push('custom XML data')
  if (before.embedded) removed.push(plural(before.embedded, 'embedded object'))
  if (o.removeImages.length) removed.push(plural(o.removeImages.length, 'image'))
  const survivors = findSurvivors(await docxAllText(out), check)
  return { bytes: out, survivors, leftovers, removed, warnings: [], count: matches.filter((m) => m.accepted).length, keptElsewhere: keptElsewhere.length }
}

/* ---------- Excel ---------- */

/** Sheet names can't hold [ ] : * ? / \ and are at most 31 characters: "Redacted1", "Redacted2"… */
const sheetName = (n: number) => `Redacted${n}`

/** Formulas that mention a redacted value are replaced by their last values (their text would carry the value). */
async function dropFormulasMentioning(pkg: Pkg, res: RegExp[]): Promise<number> {
  let n = 0
  if (!res.length) return 0
  for (const s of await xlsxSheetList(pkg)) {
    let xml = await pkg.read(s.path)
    const shared = new Set<string>()
    xml = xml.replace(/<f\b([^>]*)>([\s\S]*?)<\/f>/g, (all, attrs: string, body: string) => {
      const text = unescapeXml(body)
      if (!res.some((re) => re.test(text))) return all
      n++
      const si = /\bsi="(\d+)"/.exec(attrs)?.[1]
      if (si) shared.add(si)
      return ''
    })
    for (const si of shared) xml = xml.replace(new RegExp(`<f\\b[^>]*\\bsi="${si}"[^>]*/>`, 'g'), () => { n++; return '' })
    pkg.write(s.path, xml)
  }
  return n
}

export async function redactXlsx(bytes: Uint8Array, units: TextUnit[], matches: Match[], s: ApplySettings, o: OfficeOptions): Promise<OfficeResult> {
  const before = await inspectXlsx(bytes)
  const pkg = await openPkg(bytes)
  const { byMatch, byValue } = replacements(matches, s)
  const accepted = matches.filter((m) => m.accepted)

  // Cells: rebuild each redacted cell's text with its replacements.
  const edits: { sheet: string; ref: string; text: string }[] = []
  const renames = new Map<string, string>()
  for (const u of units) {
    const mine = accepted.filter((m) => m.unitId === u.id).sort((a, b) => b.start - a.start)
    if (!mine.length) continue
    let text = u.text
    for (const m of mine) text = text.slice(0, m.start) + byMatch.get(m.id) + text.slice(m.end)
    if (u.location.kind === 'cell') edits.push({ sheet: u.location.sheet, ref: u.location.ref, text })
    if (u.location.kind === 'sheet-name') renames.set(u.location.sheet, sheetName(renames.size + 1))
  }
  const { check, keptElsewhere, values } = scrubList(matches, byValue)
  let formulas = await redactCells(pkg, edits)
  formulas += await dropFormulasMentioning(pkg, values.map((v) => v.re))
  await renameSheets(pkg, renames)
  await pruneSharedStrings(pkg)
  await cleanXlsx(pkg, { ...XLSX_REDACT_CLEAN, comments: o.removeComments })
  // Renamed sheets: the scrub must not put brackets into sheet references, so their names map to the new names.
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const sheetValues = [...renames].map(([old, now]) => ({ re: new RegExp(`'${esc(old.replace(/'/g, "''"))}'!|(?<![\\w.])${esc(old)}!`, 'i'), replacement: `'${now}'!` }))
  await scrubPkg(pkg, [...sheetValues, ...values])
  const out = await savePkg(pkg)

  const after = await inspectXlsx(out)
  const leftovers: string[] = []
  if (after.properties.length) leftovers.push(`document properties (${after.properties.join(', ')})`)
  if (o.removeComments && after.comments) leftovers.push('comments or notes')
  const removed: string[] = []
  if (o.removeComments && before.comments) removed.push(plural(before.comments, 'comment or note', 'comments and notes'))
  if (before.properties.length) removed.push(`properties (${before.properties.join(', ')})`)
  if (renames.size) removed.push(`${plural(renames.size, 'sheet name')} replaced`)
  const warnings = formulas ? [`${plural(formulas, 'formula')} replaced by ${formulas === 1 ? 'its value' : 'their values'}, because ${formulas === 1 ? 'it' : 'they'} used redacted text. Check any totals that depended on ${formulas === 1 ? 'it' : 'them'}.`] : []
  const survivors = findSurvivors(await xlsxAllText(out), check)
  return { bytes: out, survivors, leftovers, removed, warnings, count: accepted.length, keptElsewhere: keptElsewhere.length }
}


