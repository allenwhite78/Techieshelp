/**
 * ArchiMate 3.2 → 4 converter, plus a best-effort 4 → 3.2 (competitive handoff §1.2; AM2).
 *
 * Pure and deterministic: the input model is never changed; a new model comes back with a report of what
 * changed automatically, what needed a choice (and what we chose), and what couldn't be converted.
 * The mapping comes from `replacedBy` in the catalogue, which follows the public summaries of ArchiMate 4
 * cited there. Every converted element keeps its old type in a property, so converting back is exact.
 */
import { ELEMENT, inVersion, type ArchiVersion } from './catalogue'
import { relAllowed } from './validity'

export type ArchiElementInstance = { id: string; type: string; name: string; props?: Record<string, string> }
export type ArchiRelationshipInstance = { id: string; type: string; source: string; target: string; name?: string; props?: Record<string, string> }
export type ArchiModel = { version: ArchiVersion; elements: ArchiElementInstance[]; relationships: ArchiRelationshipInstance[] }

export type ReportLine = { id: string; name: string; from: string; to?: string; note: string }
export type ConversionReport = {
  from: ArchiVersion
  to: ArchiVersion
  /** One clear replacement. */
  changed: ReportLine[]
  /** Several replacements were possible; `to` is the one we picked. */
  choices: ReportLine[]
  /** Removed, with the reason. */
  dropped: ReportLine[]
  /** Kept, but the relationship isn't valid in the target version's rules. */
  check: ReportLine[]
}

/** Property that records the element's type before conversion. */
export const ORIGINAL_TYPE = 'archimate-3.2-type'

const label = (type: string) => ELEMENT[type]?.label ?? type

export function convert32to4(model: ArchiModel): { model: ArchiModel; report: ConversionReport } {
  const report: ConversionReport = { from: '3.2', to: '4', changed: [], choices: [], dropped: [], check: [] }
  if (model.version !== '3.2') throw new Error(`Expected an ArchiMate 3.2 model, got ${model.version}`)
  const removed = new Set<string>()
  const elements: ArchiElementInstance[] = []

  for (const e of model.elements) {
    const def = ELEMENT[e.type]
    if (!def) {
      report.dropped.push({ id: e.id, name: e.name, from: e.type, note: 'Unknown element type' })
      removed.add(e.id)
      continue
    }
    if (inVersion(def, '4')) {
      elements.push({ ...e, props: e.props ? { ...e.props } : undefined })
      continue
    }
    const r = def.replacedBy
    if (!r || !r.to.length) {
      report.dropped.push({ id: e.id, name: e.name, from: def.label, note: r?.rule ?? 'No ArchiMate 4 equivalent' })
      removed.add(e.id)
      continue
    }
    const to = r.to[0]!
    elements.push({ ...e, type: to, props: { ...(e.props ?? {}), [ORIGINAL_TYPE]: e.type } })
    const line = { id: e.id, name: e.name, from: def.label, to: label(to), note: r.rule }
    if (r.to.length > 1) report.choices.push({ ...line, note: `${r.rule} We chose ${label(to)}; change it if another fits better.` })
    else report.changed.push(line)
  }

  const typeOf = new Map(elements.map((e) => [e.id, e.type]))
  const relationships: ArchiRelationshipInstance[] = []
  for (const r of model.relationships) {
    if (removed.has(r.source) || removed.has(r.target)) {
      report.dropped.push({ id: r.id, name: r.name ?? '', from: r.type, note: 'It connected an element that couldn’t be converted.' })
      continue
    }
    relationships.push({ ...r, props: r.props ? { ...r.props } : undefined })
    const s = typeOf.get(r.source), t = typeOf.get(r.target)
    if (s && t && !relAllowed('4', r.type, s, t)) {
      report.check.push({ id: r.id, name: r.name ?? '', from: r.type, note: `${r.type} from ${label(s)} to ${label(t)} doesn’t match the ArchiMate 4 guidance rules. Check it.` })
    }
  }
  return { model: { version: '4', elements, relationships }, report }
}

/**
 * Best effort 4 → 3.2. Elements converted from 3.2 go back to their recorded type. Elements created in 4 map to
 * a layer-specific 3.2 element: business by default, or the layer of the element assigned to them when there is one.
 */
export function convert4to32(model: ArchiModel): { model: ArchiModel; report: ConversionReport } {
  const report: ConversionReport = { from: '4', to: '3.2', changed: [], choices: [], dropped: [], check: [] }
  if (model.version !== '4') throw new Error(`Expected an ArchiMate 4 model, got ${model.version}`)
  const byId = new Map(model.elements.map((e) => [e.id, e]))
  const layerOf = (id: string): 'business' | 'application' | 'technology' | undefined => {
    for (const r of model.relationships) {
      if (r.type !== 'assignment' || r.target !== id) continue
      const d = ELEMENT[byId.get(r.source)?.type ?? '']?.domain['4']
      if (d === 'business' || d === 'application' || d === 'technology') return d
    }
    return undefined
  }
  const elements: ArchiElementInstance[] = model.elements.map((e) => {
    const props = { ...(e.props ?? {}) }
    const original = props[ORIGINAL_TYPE]
    delete props[ORIGINAL_TYPE]
    const clean = Object.keys(props).length ? props : undefined
    if (original && inVersion(ELEMENT[original], '3.2')) {
      if (original !== e.type) report.changed.push({ id: e.id, name: e.name, from: label(e.type), to: label(original), note: 'Restored the type it had before conversion.' })
      return { ...e, type: original, props: clean }
    }
    if (inVersion(ELEMENT[e.type], '3.2')) return { ...e, props: clean }
    const layer = layerOf(e.id)
    const base = e.type === 'role' ? 'role' : e.type
    let to: string
    if (base === 'role') to = 'business-role'
    else if (base === 'collaboration') to = `${layer ?? 'business'}-collaboration`
    else to = `${layer ?? 'business'}-${base}`
    if (!inVersion(ELEMENT[to], '3.2')) to = `business-${base}`
    const line = { id: e.id, name: e.name, from: label(e.type), to: label(to), note: layer ? `Layer taken from the ${layer} element assigned to it.` : 'Nothing assigned to it says which layer, so we used business.' }
    if (layer || base === 'role') report.changed.push(line)
    else report.choices.push(line)
    return { ...e, type: to, props: clean }
  })
  const typeOf = new Map(elements.map((e) => [e.id, e.type]))
  const relationships = model.relationships.map((r) => {
    const s = typeOf.get(r.source), t = typeOf.get(r.target)
    if (s && t && !relAllowed('3.2', r.type, s, t)) report.check.push({ id: r.id, name: r.name ?? '', from: r.type, note: `${r.type} from ${label(s)} to ${label(t)} isn’t allowed in ArchiMate 3.2. Check it.` })
    return { ...r, props: r.props ? { ...r.props } : undefined }
  })
  return { model: { version: '3.2', elements, relationships }, report }
}
