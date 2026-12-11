/**
 * “View in ArchiMate 4” for the diagram generator (AM3). The landscape stays ArchiMate 3.2, as typed or imported,
 * and exports stay 3.2. This converts it on screen with the shared converter and lists what changed.
 * ArchiMate 4 checks are guidance (see src/notation/archimate/validity.ts).
 */
import { ELEMENT, convert32to4, inVersion, type ArchiModel, type ConversionReport } from '../notation/archimate'
import type { Layout } from './Archi.layout'
import { EL, index, relKey, type Landscape } from './Archi.model'

/** The generator's landscape as a plain ArchiMate 3.2 model. Groups become Groupings; relationship types are normalised. */
export function toArchiModel(m: Landscape): ArchiModel {
  const idx = index(m)
  return {
    version: '3.2',
    elements: [...idx.values()].map((it) => ({ id: it.id, type: it.el, name: it.name })),
    relationships: m.relationships.flatMap((r, i) => {
      const type = relKey(r.type)
      return type && idx.has(r.from) && idx.has(r.to) ? [{ id: `r${i}`, type, source: r.from, target: r.to, name: r.label }] : []
    }),
  }
}

export type V4View = {
  layout: Layout
  report: ConversionReport
  /** One line per element type that changed, with how many boxes it affects. */
  summary: { from: string; to: string; count: number; note: string }[]
}

/** Same positions, version 4 element types. Elements with no ArchiMate 4 equivalent keep their 3.2 shape and are listed. */
export function viewIn4(m: Landscape, L: Layout): V4View {
  const { model, report } = convert32to4(toArchiModel(m))
  const typeOf = new Map(model.elements.map((e) => [e.id, e.type]))
  const boxes = L.boxes.map((b) => {
    const t = typeOf.get(b.id)
    return t && t !== b.el && EL[t] ? { ...b, el: t } : b
  })
  const to4 = (k: string) => (ELEMENT[k] && !inVersion(ELEMENT[k], '4') ? (ELEMENT[k]!.replacedBy?.to[0] ?? k) : k)
  const elements = [...new Set(L.legend.elements.map(to4))].filter((k) => EL[k])
  const counts = new Map<string, { from: string; to: string; count: number; note: string }>()
  for (const l of [...report.changed, ...report.choices]) {
    const key = `${l.from}→${l.to}`
    const c = counts.get(key) ?? { from: l.from, to: l.to ?? '', count: 0, note: l.note }
    c.count++
    counts.set(key, c)
  }
  return {
    layout: { ...L, boxes, legend: { ...L.legend, elements } },
    report,
    summary: [...counts.values()].sort((a, b) => b.count - a.count || a.from.localeCompare(b.from)),
  }
}
