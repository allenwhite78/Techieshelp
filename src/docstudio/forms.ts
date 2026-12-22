/**
 * Fill PDF forms (handoff §7): read a PDF's own form fields (AcroForm), set the reader's answers, and optionally
 * flatten, so the answers become part of the page and can't be edited. Answers can be saved and used again on the
 * same form. Pure pdf-lib: runs the same in the browser and in tests.
 */
import {
  drawObject, PDFArray, PDFCheckBox, PDFDict, PDFDocument, PDFDropdown, PDFName, PDFNumber, PDFOptionList, PDFRadioGroup, PDFRef,
  PDFSignature, PDFStream, PDFTextField, popGraphicsState, pushGraphicsState, concatTransformationMatrix, StandardFonts, type PDFField, type PDFFont, type PDFPage,
} from 'pdf-lib'
import { pruneUnreachable } from './clean'
import { drawMarks, unsupportedChars, type Mark } from './marks'
import { safeText, visualFrame } from './workbench'

export type FieldKind = 'text' | 'check' | 'radio' | 'choice' | 'list'
export type Answer = string | boolean | string[]
export type Answers = Record<string, Answer>
/** Where a field is drawn, as fractions of the visible page from the top left. Radio buttons have one per option. */
export type Spot = { page: number; x: number; y: number; w: number; h: number; option?: string }
export type FormField = {
  name: string
  /** The form's own description of the field (its tooltip) when there is one, else its name tidied up. */
  label: string
  kind: FieldKind
  value: Answer
  options?: string[]
  multiline?: boolean
  maxLength?: number
  required?: boolean
  readOnly?: boolean
  /** A choice that also takes typed text. */
  editable?: boolean
  spots: Spot[]
}
export type FormInfo = {
  fields: FormField[]
  /** A certified or approval signature is already in the file: any change breaks it. */
  signed: boolean
  /** Things the page should say about this form, in plain words. */
  notes: string[]
}

const N = PDFName.of
const load = (bytes: Uint8Array) => PDFDocument.load(bytes, { updateMetadata: false })

/** "form1[0].Page1[0].First_Name[0]" → "First Name". */
export function tidyName(name: string): string {
  const last = name.split('.').pop()!.replace(/\[\d+\]/g, '')
  return last.replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim() || name
}

const toVisual = (page: PDFPage, r: { x: number; y: number; width: number; height: number }) => {
  const f = visualFrame(page)
  const b = page.getCropBox()
  const inv = (ux: number, uy: number): [number, number] => {
    const x = ux - b.x, y = uy - b.y
    return f.rotate === 0 ? [x, y] : f.rotate === 90 ? [y, b.width - x] : f.rotate === 180 ? [b.width - x, b.height - y] : [b.height - y, x]
  }
  const [x1, y1] = inv(r.x, r.y), [x2, y2] = inv(r.x + r.width, r.y + r.height)
  return { x: Math.min(x1, x2) / f.vw, y: 1 - Math.max(y1, y2) / f.vh, w: Math.abs(x2 - x1) / f.vw, h: Math.abs(y2 - y1) / f.vh }
}

/** Each widget dictionary's page (forms often leave out the widget's own /P entry). */
function widgetPages(doc: PDFDocument): Map<PDFDict, number> {
  const out = new Map<PDFDict, number>()
  doc.getPages().forEach((p, i) => {
    const annots = p.node.Annots()
    for (let k = 0; k < (annots?.size() ?? 0); k++) { const d = doc.context.lookup(annots!.get(k)); if (d instanceof PDFDict) out.set(d, i) }
  })
  return out
}

const FLAG = { hidden: 2, noView: 32 }
const flagsOf = (d: PDFDict) => { const f = d.lookup(N('F')); return f instanceof PDFNumber ? f.asNumber() : 0 }
const isHidden = (d: PDFDict) => (flagsOf(d) & (FLAG.hidden | FLAG.noView)) !== 0

/** The option each radio button stands for: the form's export value when it has them, else its on state. */
function radioOptions(f: PDFRadioGroup): string[] {
  const exported = f.acroField.getExportValues()
  return f.acroField.getWidgets().map((w, i) => exported?.[i]?.decodeText() ?? w.getOnValue()?.decodeText() ?? '')
}

const acroForm = (doc: PDFDocument) => doc.catalog.lookup(N('AcroForm'))

export async function readForm(bytes: Uint8Array): Promise<FormInfo> {
  const doc = await load(bytes)
  const acro = acroForm(doc)
  if (!(acro instanceof PDFDict)) return { fields: [], signed: false, notes: [] }
  const xfa = acro.has(N('XFA'))
  const calculated = acro.has(N('CO'))
  const form = doc.getForm()
  const where = widgetPages(doc)
  const pages = doc.getPages()
  const fields: FormField[] = []
  let signed = false, skipped = 0
  for (const f of form.getFields()) {
    if (f instanceof PDFSignature) { if (f.acroField.dict.has(N('V'))) signed = true; continue }
    const widgets = f.acroField.getWidgets()
    const options = f instanceof PDFRadioGroup ? radioOptions(f) : []
    const spots = widgets.flatMap((w, i): Spot[] => {
      const page = where.get(w.dict)
      if (page === undefined || isHidden(w.dict)) return []
      return [{ page: page + 1, ...toVisual(pages[page], w.getRectangle()), ...(f instanceof PDFRadioGroup ? { option: options[i] } : {}) }]
    })
    if (!spots.length) continue
    const tu = f.acroField.dict.lookup(N('TU'))
    const tip = tu && 'decodeText' in tu ? (tu as unknown as { decodeText: () => string }).decodeText().trim() : ''
    const base = { name: f.getName(), label: tip || tidyName(f.getName()), required: f.isRequired(), readOnly: f.isReadOnly(), spots }
    if (f instanceof PDFTextField) {
      let value = ''
      try { value = f.getText() ?? '' } catch { skipped++; continue } // rich text: pdf-lib can't write it back
      fields.push({ ...base, kind: 'text', value, multiline: f.isMultiline(), maxLength: f.getMaxLength() })
    } else if (f instanceof PDFCheckBox) fields.push({ ...base, kind: 'check', value: f.isChecked() })
    else if (f instanceof PDFRadioGroup) fields.push({ ...base, kind: 'radio', value: f.getSelected() ?? '', options: [...new Set(options)].filter(Boolean) })
    else if (f instanceof PDFDropdown) fields.push({ ...base, kind: 'choice', value: f.getSelected()[0] ?? '', options: f.getOptions(), editable: f.isEditable() })
    else if (f instanceof PDFOptionList) fields.push({ ...base, kind: 'list', value: f.getSelected(), options: f.getOptions() })
  }
  // Page order, then top to bottom: the order people fill a form in, whatever order the file lists its fields.
  fields.sort((a, b) => a.spots[0].page - b.spots[0].page || a.spots[0].y - b.spots[0].y || a.spots[0].x - b.spots[0].x)
  const notes: string[] = []
  if (signed) notes.push('This PDF already has a digital signature. Any change, including filling it in here, makes that signature invalid.')
  if (xfa && !fields.length) notes.push('This is an XFA form, made for Adobe software. Its fields can’t be read here; you can still add text on top.')
  else if (xfa) notes.push('This form also has an Adobe XFA copy of its fields. The saved file keeps the standard fields only.')
  if (calculated) notes.push('Some fields are worked out by the form’s own script, which doesn’t run here. Check totals and type them in.')
  if (skipped) notes.push(`${skipped} rich text field${skipped === 1 ? '' : 's'} can’t be edited here and ${skipped === 1 ? 'is' : 'are'} left as ${skipped === 1 ? 'it is' : 'they are'}.`)
  return { fields, signed, notes }
}

/* ---------- answers ---------- */

/** A short id for a form: its field names and kinds, so a saved set can say whether it was made for this form. */
export function formId(fields: Pick<FormField, 'name' | 'kind'>[]): string {
  let h = 0x811c9dc5
  for (const c of fields.map((f) => `${f.kind}:${f.name}`).sort().join('\n')) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193) >>> 0
  return h.toString(16).padStart(8, '0')
}

export type AnswerSet = { kind: 'techieshelp-form-answers'; version: 1; name: string; form: string; answers: Answers }
export const answerSet = (name: string, fields: FormField[], answers: Answers): AnswerSet => ({
  kind: 'techieshelp-form-answers', version: 1, name, form: formId(fields),
  answers: Object.fromEntries(fields.filter((f) => !f.readOnly).map((f) => [f.name, answers[f.name] ?? f.value])),
})

/** An answer that fits its field, or undefined. */
function fit(f: FormField, v: unknown): Answer | undefined {
  if (f.kind === 'check') return typeof v === 'boolean' ? v : undefined
  if (f.kind === 'list') return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!f.options?.includes(x)) : undefined
  if (typeof v !== 'string') return undefined
  if (f.kind === 'text') return f.maxLength ? v.slice(0, f.maxLength) : v
  return v === '' || f.editable || f.options?.includes(v) ? v : undefined
}

/** Read a saved set (from this browser or a .json file) against a form: the answers that fit, and how many didn't. */
export function readAnswerSet(raw: unknown, fields: FormField[]): { answers: Answers; used: number; left: number; sameForm: boolean } | null {
  const o = raw as Partial<AnswerSet> | null
  if (!o || typeof o !== 'object' || o.kind !== 'techieshelp-form-answers' || !o.answers || typeof o.answers !== 'object') return null
  const byName = new Map(fields.map((f) => [f.name, f]))
  const answers: Answers = {}
  let used = 0, left = 0
  for (const [k, v] of Object.entries(o.answers)) {
    const f = byName.get(k)
    const a = f && !f.readOnly ? fit(f, v) : undefined
    if (a === undefined) left++
    else { answers[k] = a; used++ }
  }
  return { answers, used, left, sameForm: o.form === formId(fields) }
}

/** Required fields still empty (the page warns; it doesn't stop the reader). */
export const missingRequired = (fields: FormField[], answers: Answers) => fields.filter((f) => {
  if (!f.required || f.readOnly) return false
  const v = answers[f.name] ?? f.value
  return v === '' || v === false || (Array.isArray(v) && !v.length)
})

/* ---------- writing ---------- */

function setAnswer(f: PDFField, v: Answer) {
  if (f instanceof PDFTextField) f.setText(typeof v === 'string' && v ? v : undefined)
  else if (f instanceof PDFCheckBox) { if (v) f.check(); else f.uncheck() }
  else if (f instanceof PDFRadioGroup) { if (v) f.select(String(v)); else f.clear() }
  else if (f instanceof PDFDropdown) { if (v) f.select(String(v)); else f.clear() }
  else if (f instanceof PDFOptionList) { if (Array.isArray(v) && v.length) f.select(v); else f.clear() }
}

/** Lines a paragraph takes at a size, wrapping at spaces as PDF readers do. */
function lineCount(font: PDFFont, text: string, size: number, width: number): number {
  let n = 0
  for (const para of text.split(/\r?\n/)) {
    let line = ''
    n++
    for (const word of para.split(' ')) {
      const next = line ? `${line} ${word}` : word
      if (line && font.widthOfTextAtSize(safeText(font, next), size) > width) { n++; line = word } else line = next
    }
  }
  return n
}

/**
 * Many forms leave the text size as "auto" (0). pdf-lib then makes the words as big as the box allows, so two short
 * lines in a tall box come out enormous (and it stores that size in forms it makes). Use 12 points for those, keep
 * any other size the form sets, and go smaller when the answer wouldn't fit, so nothing is cut off.
 */
function autoSize(f: PDFTextField, font: PDFFont) {
  const text = f.getText() ?? ''
  for (const w of f.acroField.getWidgets()) {
    const da = w.getDefaultAppearance() ?? f.acroField.getDefaultAppearance() ?? '0 g /Helv 0 Tf'
    const set = Number(/([\d.]+)\s+Tf/.exec(da)?.[1])
    if (!Number.isFinite(set)) continue
    const r = w.getRectangle(), turned = ((w.getAppearanceCharacteristics()?.getRotation() ?? 0) % 180) !== 0
    const box = { w: (turned ? r.height : r.width) - 6, h: (turned ? r.width : r.height) - 4 }
    let s = set > 0 && !(f.isMultiline() && set > 24) ? set : 12
    const fits = () => (f.isMultiline() ? lineCount(font, text, s, box.w) * s * 1.2 <= box.h : font.widthOfTextAtSize(safeText(font, text), s) <= box.w && s <= box.h)
    while (s > 5 && !fits()) s -= 0.5
    if (s !== set) w.setDefaultAppearance(da.replace(/[\d.]+(\s+Tf)/, `${s}$1`))
  }
}

const num = (a: PDFArray, i: number) => { const v = a.lookup(i); return v instanceof PDFNumber ? v.asNumber() : 0 }

/**
 * Draw every widget's current look into its page, then remove the form. Our own version rather than pdf-lib's
 * `form.flatten()`, which stops with an error on forms whose empty tick boxes have no "off" picture (common).
 * The placement follows ISO 32000 "Algorithm: appearance streams": the look's box, turned by its matrix, is fitted
 * to the widget's rectangle.
 */
function flattenForm(doc: PDFDocument) {
  const ctx = doc.context
  const acro = acroForm(doc)
  for (const page of doc.getPages()) {
    const annots = page.node.Annots()
    if (!annots) continue
    const remove: PDFRef[] = []
    let direct = false
    for (let i = 0; i < annots.size(); i++) {
      const raw = annots.get(i)
      const d = ctx.lookup(raw)
      if (!(d instanceof PDFDict) || d.lookup(N('Subtype')) !== N('Widget')) continue
      if (raw instanceof PDFRef) remove.push(raw); else direct = true
      if (isHidden(d)) continue
      const ap = d.lookup(N('AP'))
      let ref = ap instanceof PDFDict ? ap.get(N('N')) : undefined
      let look = ctx.lookup(ref)
      if (look instanceof PDFDict && !(look instanceof PDFStream)) {
        const state = d.lookup(N('AS'))
        ref = state instanceof PDFName ? look.get(state) : undefined
        look = ctx.lookup(ref)
      }
      if (!(ref instanceof PDFRef) || !(look instanceof PDFStream)) continue
      const rect = d.lookup(N('Rect')), box = look.dict.lookup(N('BBox')), mat = look.dict.lookup(N('Matrix'))
      if (!(rect instanceof PDFArray) || !(box instanceof PDFArray)) continue
      const [a, b, c, dd, e, f] = mat instanceof PDFArray ? [0, 1, 2, 3, 4, 5].map((k) => num(mat, k)) : [1, 0, 0, 1, 0, 0]
      const corners = [[num(box, 0), num(box, 1)], [num(box, 2), num(box, 1)], [num(box, 0), num(box, 3)], [num(box, 2), num(box, 3)]].map(([x, y]) => [a * x + c * y + e, b * x + dd * y + f])
      const x0 = Math.min(...corners.map((p) => p[0])), x1 = Math.max(...corners.map((p) => p[0]))
      const y0 = Math.min(...corners.map((p) => p[1])), y1 = Math.max(...corners.map((p) => p[1]))
      const rx = Math.min(num(rect, 0), num(rect, 2)), ry = Math.min(num(rect, 1), num(rect, 3))
      const rw = Math.abs(num(rect, 2) - num(rect, 0)), rh = Math.abs(num(rect, 3) - num(rect, 1))
      if (!(x1 > x0 && y1 > y0 && rw > 0 && rh > 0)) continue
      const sx = rw / (x1 - x0), sy = rh / (y1 - y0)
      look.dict.set(N('Type'), N('XObject')); look.dict.set(N('Subtype'), N('Form'))
      const key = page.node.newXObject('Field', ref)
      page.pushOperators(pushGraphicsState(), concatTransformationMatrix(sx, 0, 0, sy, rx - x0 * sx, ry - y0 * sy), drawObject(key), popGraphicsState())
    }
    for (const r of remove) page.node.removeAnnot(r)
    if (direct) for (let i = annots.size() - 1; i >= 0; i--) { const d = ctx.lookup(annots.get(i)); if (d instanceof PDFDict && d.lookup(N('Subtype')) === N('Widget')) annots.remove(i) }
  }
  if (acro) doc.catalog.delete(N('AcroForm'))
}

export type FillOptions = { answers: Answers; marks: Mark[]; flatten: boolean }
export type FillResult = { bytes: Uint8Array; filled: number; marks: number; flattened: boolean }

/** The PDF with the answers and marks written in. Throws a plain-English error naming the field when one can't be written. */
export async function fillAndMark(bytes: Uint8Array, o: FillOptions): Promise<FillResult> {
  const doc = await load(bytes)
  let filled = 0
  if (acroForm(doc) instanceof PDFDict) {
    const form = doc.getForm()
    const font = await doc.embedFont(StandardFonts.Helvetica)
    for (const f of form.getFields()) {
      const v = o.answers[f.getName()]
      if (v === undefined || f.isReadOnly()) continue
      const bad = await unsupportedChars(Array.isArray(v) ? v.join('') : typeof v === 'string' ? v : '')
      if (bad.length) throw new Error(`“${tidyName(f.getName())}” has characters this tool can’t write into a PDF form: ${bad.slice(0, 5).join(' ')}. It writes Western European letters only.`)
      try { setAnswer(f, v) } catch { throw new Error(`“${tidyName(f.getName())}” couldn’t be filled in. Its answer may be too long or not one of its choices.`) }
      filled++
    }
    for (const f of form.getFields()) {
      if (!(f instanceof PDFTextField || f instanceof PDFDropdown || f instanceof PDFOptionList)) continue
      // Fields nobody has opened before can hold a value with no drawn look; draw those too, or flattening loses them.
      const noLook = f.acroField.getWidgets().some((w) => !w.dict.has(N('AP')))
      const dirty = o.answers[f.getName()] !== undefined && !f.isReadOnly()
      if (dirty || noLook) { try { if (f instanceof PDFTextField) autoSize(f, font); f.updateAppearances(font) } catch { if (dirty) throw new Error(`“${tidyName(f.getName())}” couldn’t be drawn in this form.`) } }
    }
    if (o.flatten) flattenForm(doc)
  }
  await drawMarks(doc, o.marks)
  if (o.flatten) pruneUnreachable(doc)
  return { bytes: await doc.save({ useObjectStreams: true, updateFieldAppearances: false }), filled, marks: o.marks.length, flattened: o.flatten }
}
