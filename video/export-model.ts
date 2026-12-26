/** Prints what the Blender scene needs from the site: the template's model, our own icons and the relationship styles. */
import { readFileSync } from 'node:fs'
import { REL_STYLE, icon } from '../src/apps/Archi.svg'
import { ELEMENT, domainOf, type ArchiVersion } from '../src/notation/archimate'
import { TEMPLATES, projectFromTemplate } from '../src/studio/templates'

type El = { id: string; type: string; name: string; color?: string }
type Rel = { source: string; target: string; type: string }
type Model = { version?: ArchiVersion; template?: string; elements?: El[]; relationships?: Rel[] }

const model = (JSON.parse(readFileSync(process.argv[2], 'utf8')) as { model: Model }).model
const t = model.template ? TEMPLATES.find((x) => x.id === model.template) : undefined
if (model.template && !t) throw new Error(`No Diagram Studio template called ${model.template}`)
if (t && t.notation !== 'archimate') throw new Error(`${t.id} is a ${t.notation} template. Vendor icons must not be drawn in 3D: use plain boxes instead.`)
const p = t ? projectFromTemplate(t) : undefined
const extra = model.elements ?? []
const elements: El[] = [
  ...(p?.elements ?? []).filter((e) => !extra.some((x) => x.id === e.id)).map(({ id, type, name }) => ({ id, type, name })),
  ...extra,
]
const relationships: Rel[] = [...(p?.relationships ?? []).map(({ source, target, type }) => ({ source, target, type })), ...(model.relationships ?? [])]
const PLAIN: Record<string, { layer: string; aspect: string; icon: string }> = {
  box: { layer: 'other', aspect: 'structure', icon: '' },
  'rounded-box': { layer: 'other', aspect: 'behaviour', icon: '' },
}
const types = Object.fromEntries([...new Set(elements.map((e) => e.type))].map((k) => {
  const d = ELEMENT[k], v = model.version ?? '3.2', layer = d && domainOf(d, v)
  if (!layer && !PLAIN[k]) throw new Error(`${k} isn't an ArchiMate ${v} element`)
  return [k, d ? { layer, aspect: d.aspect, icon: icon(d.glyph, 0, 0, '#FFFFFF') } : PLAIN[k]]
}))
console.log(JSON.stringify({ elements, relationships, types, relStyle: { ...REL_STYLE, line: {} } }))
