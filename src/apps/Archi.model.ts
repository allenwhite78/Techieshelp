/**
 * The landscape model (the same as Chalkimate's, so files move between the two), the ArchiMate 3.2
 * element and relationship catalogues, and a friendly text format for typing a landscape in the page.
 */

// ---------- Model ----------

export type Group = { id: string; name: string; row?: number; order?: number; componentsPerRow?: number }
export type Component = { id: string; name: string; group: string; functionColumns?: number; colour?: string; type?: string }
export type Func = { id: string; name: string; component: string; type?: string }
export type Actor = { id: string; name: string; nearGroup?: string; type?: string }
export type Tech = { id: string; name: string; type?: string; parent?: string; nearGroup?: string }
export type Rel = { from: string; to: string; type?: string; label?: string }
export type Landscape = {
  diagram: { title?: string; subtitle?: string }
  groups: Group[]
  components: Component[]
  functions: Func[]
  actors: Actor[]
  technology: Tech[]
  relationships: Rel[]
}
export const emptyLandscape = (): Landscape => ({ diagram: {}, groups: [], components: [], functions: [], actors: [], technology: [], relationships: [] })

// ---------- ArchiMate catalogue ----------

export type Layer = 'business' | 'application' | 'technology' | 'physical' | 'motivation' | 'strategy' | 'implementation' | 'other'
export type Aspect = 'active' | 'behaviour' | 'passive' | 'motivation' | 'composite'
export type ElementDef = { key: string; label: string; layer: Layer; aspect: Aspect; xsi: string; puml: string; drawio: string }

const E = (key: string, label: string, layer: Layer, aspect: Aspect, xsi: string, puml: string, drawio: string): ElementDef => ({ key, label, layer, aspect, xsi, puml, drawio })
const app = (t: string, shape: 'square' | 'rounded') => `shape=mxgraph.archimate3.application;appType=${t};archiType=${shape};`
export const ELEMENTS: ElementDef[] = [
  E('business-actor', 'Business Actor', 'business', 'active', 'BusinessActor', 'Business_Actor', app('actor', 'square')),
  E('business-role', 'Business Role', 'business', 'active', 'BusinessRole', 'Business_Role', app('role', 'square')),
  E('business-collaboration', 'Business Collaboration', 'business', 'active', 'BusinessCollaboration', 'Business_Collaboration', app('collab', 'square')),
  E('business-interface', 'Business Interface', 'business', 'active', 'BusinessInterface', 'Business_Interface', app('interface', 'square')),
  E('business-process', 'Business Process', 'business', 'behaviour', 'BusinessProcess', 'Business_Process', app('proc', 'rounded')),
  E('business-function', 'Business Function', 'business', 'behaviour', 'BusinessFunction', 'Business_Function', app('func', 'rounded')),
  E('business-interaction', 'Business Interaction', 'business', 'behaviour', 'BusinessInteraction', 'Business_Interaction', app('interaction', 'rounded')),
  E('business-event', 'Business Event', 'business', 'behaviour', 'BusinessEvent', 'Business_Event', app('event', 'rounded')),
  E('business-service', 'Business Service', 'business', 'behaviour', 'BusinessService', 'Business_Service', app('serv', 'rounded')),
  E('business-object', 'Business Object', 'business', 'passive', 'BusinessObject', 'Business_Object', 'shape=mxgraph.archimate3.businessObject;overflow=fill;'),
  E('application-component', 'Application Component', 'application', 'active', 'ApplicationComponent', 'Application_Component', app('comp', 'square')),
  E('application-collaboration', 'Application Collaboration', 'application', 'active', 'ApplicationCollaboration', 'Application_Collaboration', app('collab', 'square')),
  E('application-interface', 'Application Interface', 'application', 'active', 'ApplicationInterface', 'Application_Interface', app('interface', 'square')),
  E('application-function', 'Application Function', 'application', 'behaviour', 'ApplicationFunction', 'Application_Function', app('func', 'rounded')),
  E('application-interaction', 'Application Interaction', 'application', 'behaviour', 'ApplicationInteraction', 'Application_Interaction', app('interaction', 'rounded')),
  E('application-process', 'Application Process', 'application', 'behaviour', 'ApplicationProcess', 'Application_Process', app('proc', 'rounded')),
  E('application-event', 'Application Event', 'application', 'behaviour', 'ApplicationEvent', 'Application_Event', app('event', 'rounded')),
  E('application-service', 'Application Service', 'application', 'behaviour', 'ApplicationService', 'Application_Service', app('serv', 'rounded')),
  E('data-object', 'Data Object', 'application', 'passive', 'DataObject', 'Application_DataObject', 'shape=mxgraph.archimate3.businessObject;overflow=fill;'),
  E('node', 'Node', 'technology', 'active', 'Node', 'Technology_Node', app('node', 'square')),
  E('device', 'Device', 'technology', 'active', 'Device', 'Technology_Device', app('device', 'square')),
  E('system-software', 'System Software', 'technology', 'active', 'SystemSoftware', 'Technology_SystemSoftware', app('sysSw', 'square')),
  E('communication-network', 'Communication Network', 'technology', 'active', 'CommunicationNetwork', 'Technology_CommunicationNetwork', app('netw', 'square')),
  E('technology-interface', 'Technology Interface', 'technology', 'active', 'TechnologyInterface', 'Technology_Interface', app('interface', 'square')),
  E('technology-function', 'Technology Function', 'technology', 'behaviour', 'TechnologyFunction', 'Technology_Function', app('func', 'rounded')),
  E('technology-process', 'Technology Process', 'technology', 'behaviour', 'TechnologyProcess', 'Technology_Process', app('proc', 'rounded')),
  E('technology-event', 'Technology Event', 'technology', 'behaviour', 'TechnologyEvent', 'Technology_Event', app('event', 'rounded')),
  E('technology-service', 'Technology Service', 'technology', 'behaviour', 'TechnologyService', 'Technology_Service', app('serv', 'rounded')),
  E('artifact', 'Artifact', 'technology', 'passive', 'Artifact', 'Technology_Artifact', 'shape=mxgraph.archimate3.artifact;'),
  E('equipment', 'Equipment', 'physical', 'active', 'Equipment', 'Physical_Equipment', app('equipment', 'square')),
  E('facility', 'Facility', 'physical', 'active', 'Facility', 'Physical_Facility', app('facility', 'square')),
  E('capability', 'Capability', 'strategy', 'behaviour', 'Capability', 'Strategy_Capability', app('capability', 'rounded')),
  E('value-stream', 'Value Stream', 'strategy', 'behaviour', 'ValueStream', 'Strategy_ValueStream', app('valueStream', 'rounded')),
  E('resource', 'Resource', 'strategy', 'passive', 'Resource', 'Strategy_Resource', app('resource', 'square')),
  E('stakeholder', 'Stakeholder', 'motivation', 'motivation', 'Stakeholder', 'Motivation_Stakeholder', app('role', 'square')),
  E('goal', 'Goal', 'motivation', 'motivation', 'Goal', 'Motivation_Goal', app('goal', 'square')),
  E('requirement', 'Requirement', 'motivation', 'motivation', 'Requirement', 'Motivation_Requirement', app('requirement', 'square')),
  E('principle', 'Principle', 'motivation', 'motivation', 'Principle', 'Motivation_Principle', app('principle', 'square')),
  E('driver', 'Driver', 'motivation', 'motivation', 'Driver', 'Motivation_Driver', app('driver', 'square')),
  E('assessment', 'Assessment', 'motivation', 'motivation', 'Assessment', 'Motivation_Assessment', app('assessment', 'square')),
  E('outcome', 'Outcome', 'motivation', 'motivation', 'Outcome', 'Motivation_Outcome', app('outcome', 'square')),
  E('constraint', 'Constraint', 'motivation', 'motivation', 'Constraint', 'Motivation_Constraint', app('constraint', 'square')),
  E('work-package', 'Work Package', 'implementation', 'behaviour', 'WorkPackage', 'Implementation_WorkPackage', app('workPackage', 'rounded')),
  E('plateau', 'Plateau', 'implementation', 'composite', 'Plateau', 'Implementation_Plateau', app('plateau', 'square')),
  E('deliverable', 'Deliverable', 'implementation', 'passive', 'Deliverable', 'Implementation_Deliverable', app('deliverable', 'square')),
  E('implementation-event', 'Implementation Event', 'implementation', 'behaviour', 'ImplementationEvent', 'Implementation_Event', app('event', 'rounded')),
  E('gap', 'Gap', 'implementation', 'passive', 'Gap', 'Implementation_Gap', app('gap', 'square')),
  E('location', 'Location', 'other', 'composite', 'Location', 'Other_Location', app('location', 'square')),
  E('grouping', 'Grouping', 'other', 'composite', 'Grouping', 'Grouping', 'shape=mxgraph.archimate3.application;appType=grouping;'),
]
export const EL = Object.fromEntries(ELEMENTS.map((e) => [e.key, e])) as Record<string, ElementDef>

export type RelDef = { key: string; label: string; xsi: string; puml: string; drawio: string; directed: boolean }
export const RELATIONS: RelDef[] = [
  { key: 'flow', label: 'Flow', xsi: 'Flow', puml: 'Rel_Flow', drawio: 'endArrow=block;endFill=1;dashed=1;', directed: true },
  { key: 'serving', label: 'Serving', xsi: 'Serving', puml: 'Rel_Serving', drawio: 'endArrow=open;endFill=0;', directed: true },
  { key: 'realization', label: 'Realization', xsi: 'Realization', puml: 'Rel_Realization', drawio: 'endArrow=block;endFill=0;dashed=1;', directed: true },
  { key: 'triggering', label: 'Triggering', xsi: 'Triggering', puml: 'Rel_Triggering', drawio: 'endArrow=block;endFill=1;', directed: true },
  { key: 'access', label: 'Access', xsi: 'Access', puml: 'Rel_Access', drawio: 'endArrow=open;endFill=0;dashed=1;dashPattern=1 4;', directed: true },
  { key: 'association', label: 'Association', xsi: 'Association', puml: 'Rel_Association', drawio: 'endArrow=none;', directed: false },
  { key: 'assignment', label: 'Assignment', xsi: 'Assignment', puml: 'Rel_Assignment', drawio: 'startArrow=oval;startFill=1;endArrow=block;endFill=1;', directed: true },
  { key: 'composition', label: 'Composition', xsi: 'Composition', puml: 'Rel_Composition', drawio: 'startArrow=diamondThin;startFill=1;endArrow=none;startSize=12;', directed: true },
  { key: 'aggregation', label: 'Aggregation', xsi: 'Aggregation', puml: 'Rel_Aggregation', drawio: 'startArrow=diamondThin;startFill=0;endArrow=none;startSize=12;', directed: true },
  { key: 'specialization', label: 'Specialization', xsi: 'Specialization', puml: 'Rel_Specialization', drawio: 'endArrow=block;endFill=0;', directed: true },
  { key: 'influence', label: 'Influence', xsi: 'Influence', puml: 'Rel_Influence', drawio: 'endArrow=open;endFill=0;dashed=1;dashPattern=6 4;', directed: true },
]
export const REL = Object.fromEntries(RELATIONS.map((r) => [r.key, r])) as Record<string, RelDef>

const norm = (s = '') => s.toLowerCase().replace(/[^a-z]/g, '')

/** Relationship type from a label such as "Flow", "serves", "realizes". Flow when blank. */
export function relKey(type?: string): string | null {
  const t = norm(type)
  if (!t) return 'flow'
  const words: Record<string, string> = {
    flow: 'flow', flows: 'flow', serving: 'serving', serves: 'serving', serve: 'serving', usedby: 'serving',
    realization: 'realization', realisation: 'realization', realizes: 'realization', realises: 'realization', realize: 'realization',
    triggering: 'triggering', triggers: 'triggering', access: 'access', accesses: 'access', reads: 'access', writes: 'access',
    association: 'association', associates: 'association', associatedwith: 'association',
    assignment: 'assignment', assignedto: 'assignment', assigns: 'assignment',
    composition: 'composition', composedof: 'composition', contains: 'composition',
    aggregation: 'aggregation', aggregates: 'aggregation', specialization: 'specialization', specialisation: 'specialization', specializes: 'specialization', specialises: 'specialization',
    influence: 'influence', influences: 'influence',
  }
  return words[t] ?? null
}

export type Kind = 'group' | 'component' | 'function' | 'actor' | 'tech'

/** Chalkimate's archType(): model kind plus sub-type → ArchiMate element key. */
export function archType(kind: Kind, type?: string): string {
  const t = norm(type)
  switch (kind) {
    case 'group': return 'grouping'
    case 'component':
      if (!t || t === 'applicationcomponent' || t === 'component' || t === 'application') return 'application-component'
      return techType(t) ?? 'application-component'
    case 'function': {
      const m: Record<string, string> = { function: 'application-function', applicationfunction: 'application-function', interface: 'application-interface', service: 'application-service', process: 'application-process', event: 'application-event', interaction: 'application-interaction', collaboration: 'application-collaboration', dataobject: 'data-object', data: 'data-object' }
      return m[t] ?? (t.startsWith('application') ? `application-${t.slice(11)}` in EL ? `application-${t.slice(11)}` : 'application-function' : 'application-function')
    }
    case 'actor': {
      const m: Record<string, string> = { actor: 'business-actor', businessactor: 'business-actor', role: 'business-role', businessrole: 'business-role', function: 'business-function', businessfunction: 'business-function', process: 'business-process', businessprocess: 'business-process', service: 'business-service', businessservice: 'business-service', event: 'business-event', businessevent: 'business-event', interface: 'business-interface', collaboration: 'business-collaboration', capability: 'capability', stakeholder: 'stakeholder', location: 'location', object: 'business-object', businessobject: 'business-object' }
      return m[t] ?? 'business-actor'
    }
    case 'tech':
      if (t === 'group' || t === 'grouping') return 'grouping'
      return techType(t) ?? 'node'
  }
}
function techType(t: string): string | null {
  const m: Record<string, string> = { node: 'node', device: 'device', systemsoftware: 'system-software', software: 'system-software', network: 'communication-network', communicationnetwork: 'communication-network', artifact: 'artifact', artefact: 'artifact', technologyservice: 'technology-service', service: 'technology-service', technologyfunction: 'technology-function', technologyinterface: 'technology-interface', interface: 'technology-interface', equipment: 'equipment', facility: 'facility' }
  return m[t] ?? null
}

// ---------- Index and validation ----------

export type Item = { id: string; name: string; kind: Kind; el: string }
export type Issue = { level: 'error' | 'warn'; msg: string }

export function index(m: Landscape): Map<string, Item> {
  const map = new Map<string, Item>()
  const add = (id: string, name: string, kind: Kind, type?: string) => { if (!map.has(id)) map.set(id, { id, name, kind, el: archType(kind, type) }) }
  // Groups last: when a group and a system share an ID (allowed by Chalkimate), relationships mean the system.
  m.components.forEach((c) => add(c.id, c.name, 'component', c.type))
  m.functions.forEach((f) => add(f.id, f.name, 'function', f.type))
  m.actors.forEach((a) => add(a.id, a.name, 'actor', a.type))
  m.technology.forEach((t) => add(t.id, t.name, 'tech', t.type))
  m.groups.forEach((g) => add(g.id, g.name, 'group'))
  return map
}

/** Is this relationship allowed between these element types? (A compact form of the ArchiMate 3.2 table, including derivations.) */
export function relAllowed(rel: string, from: ElementDef, to: ElementDef): boolean {
  const a = from.aspect, b = to.aspect
  if (rel === 'association') return true
  if (from.key === 'grouping' || to.key === 'grouping' || from.key === 'location' || to.key === 'location') return ['composition', 'aggregation', 'association', 'flow', 'serving', 'triggering', 'realization', 'influence'].includes(rel)
  switch (rel) {
    case 'specialization': return from.key === to.key
    case 'composition': case 'aggregation': return a !== 'motivation' && b !== 'motivation' ? (from.layer === to.layer || from.layer === 'physical' || to.layer === 'physical' || (a === 'active' && to.layer === 'technology')) : a === b
    case 'flow': case 'triggering': return (a === 'active' || a === 'behaviour') && (b === 'active' || b === 'behaviour')
    case 'serving': return (a === 'active' || a === 'behaviour') && (b === 'active' || b === 'behaviour')
    case 'access': return (a === 'active' || a === 'behaviour') && b === 'passive'
    case 'assignment': return a === 'active' && (b === 'behaviour' || b === 'active' || to.key === 'artifact')
    case 'realization': return a !== 'motivation' || b === 'motivation'
    case 'influence': return b === 'motivation' || a === 'motivation'
  }
  return false
}

export function validate(m: Landscape): Issue[] {
  const issues: Issue[] = []
  const seen = new Map<string, string>()
  const groupIds = new Set(m.groups.map((g) => g.id))
  const dup = (id: string, where: string) => {
    if (!id) { issues.push({ level: 'error', msg: `A row in ${where} has no ID` }); return }
    if (seen.has(id)) issues.push({ level: 'error', msg: `ID “${id}” is used twice (${seen.get(id)} and ${where}). IDs must be unique across all sheets` })
    else if (groupIds.has(id)) issues.push({ level: 'warn', msg: `ID “${id}” is both a group and an item in ${where}. Relationships to “${id}” use the ${where === 'Components' ? 'component' : 'item'}; consider renaming the group ID` })
    else seen.set(id, where)
  }
  for (const g of m.groups) { if (seen.has(g.id)) issues.push({ level: 'error', msg: `Group ID “${g.id}” is used twice` }); else if (!g.id) issues.push({ level: 'error', msg: 'A row in Groups has no ID' }); seen.set(g.id, 'Groups') }
  seen.clear()
  m.components.forEach((c) => dup(c.id, 'Components'))
  m.functions.forEach((f) => dup(f.id, 'Functions'))
  m.actors.forEach((a) => dup(a.id, 'Actors'))
  m.technology.forEach((t) => dup(t.id, 'Technology'))
  const groups = new Set(m.groups.map((g) => g.id))
  const comps = new Set(m.components.map((c) => c.id))
  const techs = new Set(m.technology.map((t) => t.id))
  for (const c of m.components) {
    if (!groups.has(c.group)) issues.push({ level: 'warn', msg: `Component “${c.name}” is in group “${c.group || '(blank)'}”, which doesn’t exist; it’s drawn in an extra group` })
    if (c.colour && !/^#[0-9a-f]{6}$/i.test(c.colour)) issues.push({ level: 'warn', msg: `Component “${c.name}” has colour “${c.colour}”: use #RRGGBB` })
  }
  for (const f of m.functions) if (!comps.has(f.component)) issues.push({ level: 'error', msg: `Function “${f.name}” is in component “${f.component || '(blank)'}”, which doesn’t exist` })
  for (const a of m.actors) if (a.nearGroup && !groups.has(a.nearGroup)) issues.push({ level: 'warn', msg: `Actor “${a.name}” is near group “${a.nearGroup}”, which doesn’t exist` })
  for (const t of m.technology) {
    if (t.parent && !techs.has(t.parent)) issues.push({ level: 'warn', msg: `Technology “${t.name}” has parent “${t.parent}”, which isn’t on the Technology sheet` })
    if (t.parent === t.id) issues.push({ level: 'error', msg: `Technology “${t.name}” is its own parent` })
  }
  const idx = index(m)
  const relSeen = new Set<string>()
  for (const r of m.relationships) {
    const k = relKey(r.type)
    if (!k) issues.push({ level: 'error', msg: `Relationship ${r.from} → ${r.to} has unknown type “${r.type}”` })
    const a = idx.get(r.from), b = idx.get(r.to)
    if (!a) issues.push({ level: 'error', msg: `Relationship from “${r.from}”: no element has that ID` })
    if (!b) issues.push({ level: 'error', msg: `Relationship to “${r.to}”: no element has that ID` })
    if (a && b && k) {
      if (a.kind === 'group' || b.kind === 'group') issues.push({ level: 'warn', msg: `Relationship ${r.from} → ${r.to} connects a group frame; connect the systems inside it instead` })
      else if (!relAllowed(k, EL[a.el], EL[b.el])) issues.push({ level: 'warn', msg: `${REL[k].label} from ${EL[a.el].label} “${a.name}” to ${EL[b.el].label} “${b.name}” isn’t allowed in ArchiMate 3.2` })
      if (r.from === r.to) issues.push({ level: 'warn', msg: `Relationship ${r.from} → ${r.to} points at itself` })
    }
    const key = `${r.from}|${r.to}|${k}|${r.label ?? ''}`
    if (relSeen.has(key)) issues.push({ level: 'warn', msg: `Duplicate relationship ${r.from} → ${r.to}${r.label ? ` “${r.label}”` : ''}` })
    relSeen.add(key)
  }
  if (m.relationships.length > 0 && m.relationships.every((r) => relKey(r.type) === 'flow') && m.actors.length) issues.push({ level: 'warn', msg: 'Actors aren’t connected. Add Serving relationships from the systems they use (e.g. web serving customer)' })
  return issues
}

// ---------- Normalising JSON (Chalkimate format) ----------

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v)).trim()
const num = (v: unknown) => { const n = Number(str(v)); return str(v) !== '' && Number.isFinite(n) ? n : undefined }
const arr = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') as Record<string, unknown>[] : [])
/** Read keys case- and space-insensitively, so "Function Columns", "functionColumns" and "function_columns" all work. */
const pick = (o: Record<string, unknown>, ...keys: string[]) => {
  const want = keys.map(norm)
  for (const [k, v] of Object.entries(o)) if (want.includes(norm(k))) return v
  return undefined
}

export function fromJson(raw: unknown): Landscape {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const d = (pick(o, 'diagram') ?? {}) as Record<string, unknown>
  const notBlank = <T extends { id?: string; from?: string }>(x: T) => Boolean(x.id ?? x.from)
  return {
    diagram: { title: str(pick(d, 'title')) || undefined, subtitle: str(pick(d, 'subtitle')) || undefined },
    groups: arr(pick(o, 'groups')).map((g) => ({ id: str(pick(g, 'id')), name: str(pick(g, 'name')), row: num(pick(g, 'row')), order: num(pick(g, 'order')), componentsPerRow: num(pick(g, 'componentsPerRow')) })).filter(notBlank),
    components: arr(pick(o, 'components')).map((c) => ({ id: str(pick(c, 'id')), name: str(pick(c, 'name')), group: str(pick(c, 'group')), functionColumns: num(pick(c, 'functionColumns')), colour: str(pick(c, 'colour', 'color')) || undefined, type: str(pick(c, 'type')) || undefined })).filter(notBlank),
    functions: arr(pick(o, 'functions')).map((f) => ({ id: str(pick(f, 'id')), name: str(pick(f, 'name')), component: str(pick(f, 'component')), type: str(pick(f, 'type')) || undefined })).filter(notBlank),
    actors: arr(pick(o, 'actors')).map((a) => ({ id: str(pick(a, 'id')), name: str(pick(a, 'name')), nearGroup: str(pick(a, 'nearGroup')) || undefined, type: str(pick(a, 'type')) || undefined })).filter(notBlank),
    technology: arr(pick(o, 'technology')).map((t) => ({ id: str(pick(t, 'id')), name: str(pick(t, 'name')), type: str(pick(t, 'type')) || undefined, parent: str(pick(t, 'parent')) || undefined, nearGroup: str(pick(t, 'nearGroup')) || undefined })).filter(notBlank),
    relationships: arr(pick(o, 'relationships')).map((r) => ({ from: str(pick(r, 'from')), to: str(pick(r, 'to')), type: str(pick(r, 'type')) || undefined, label: str(pick(r, 'label')) || undefined })).filter((r) => r.from || r.to),
  }
}

/** Chalkimate's JSON: camelCase keys, every column present. */
export function toJson(m: Landscape): string {
  const o = {
    diagram: { title: m.diagram.title ?? '', subtitle: m.diagram.subtitle ?? '' },
    groups: m.groups.map((g) => ({ id: g.id, name: g.name, row: g.row ?? 0, order: g.order ?? 0, componentsPerRow: g.componentsPerRow ?? 0 })),
    components: m.components.map((c) => ({ id: c.id, name: c.name, group: c.group, functionColumns: c.functionColumns ?? 1, colour: c.colour ?? '', type: c.type ?? '' })),
    functions: m.functions.map((f) => ({ id: f.id, name: f.name, component: f.component, type: f.type ?? 'Function' })),
    actors: m.actors.map((a) => ({ id: a.id, name: a.name, nearGroup: a.nearGroup ?? '', type: a.type ?? '' })),
    technology: m.technology.map((t) => ({ id: t.id, name: t.name, type: t.type ?? 'Node', parent: t.parent ?? '', nearGroup: t.nearGroup ?? '' })),
    relationships: m.relationships.map((r) => ({ from: r.from, to: r.to, type: r.type ?? 'Flow', label: r.label ?? '' })),
  }
  return JSON.stringify(o, null, 2)
}

// ---------- Sheets (shared by the CSV and Excel formats) ----------

export const SHEETS: { name: string; key: keyof Landscape | 'diagram'; cols: string[] }[] = [
  { name: 'Diagram', key: 'diagram', cols: ['Setting', 'Value'] },
  { name: 'Groups', key: 'groups', cols: ['ID', 'Name', 'Row', 'Order', 'Components Per Row'] },
  { name: 'Components', key: 'components', cols: ['ID', 'Name', 'Group', 'Function Columns', 'Colour', 'Type'] },
  { name: 'Functions', key: 'functions', cols: ['ID', 'Name', 'Component', 'Type'] },
  { name: 'Actors', key: 'actors', cols: ['ID', 'Name', 'Near Group', 'Type'] },
  { name: 'Technology', key: 'technology', cols: ['ID', 'Name', 'Type', 'Parent', 'Near Group'] },
  { name: 'Relationships', key: 'relationships', cols: ['From', 'To', 'Type', 'Label'] },
]
export const INSTRUCTIONS: [string, string][] = [
  ['Diagram', 'Title and Subtitle shown at the top of the drawing.'],
  ['Groups', 'Capability groups (dashed frames). Row = which row of the page (1 = top); Order = left-to-right position; Components Per Row = how many systems sit side by side inside the frame.'],
  ['Components', 'Applications/systems. Group = a Group ID. Function Columns = how many functions per row inside the box. Colour = #RRGGBB used by the coloured-style drawing (optional). Type = blank for Application Component, or Node, Device, System Software or Network.'],
  ['Functions', 'Capabilities inside a component. Component = a Component ID. Type = Function (default), Interface, Service, Process, Event, Interaction, Collaboration or Data Object.'],
  ['Actors', 'People/organisations drawn in the top band. Near Group = Group ID they sit above (optional). Type = Business Actor (default), Role, Business Function, Process, Service or Capability.'],
  ['Technology', 'Infrastructure in the bottom band. Type = Node, Device, System Software, Network, Artifact or Group (a plain frame). Parent = another Technology ID to nest inside. Near Group = Group ID it sits under (optional).'],
  ['Relationships', 'From/To = any Component, Function, Actor or Technology ID. Type = Flow (default), Serving, Realization, Triggering, Access, Association, Assignment, Composition, Aggregation, Specialization or Influence. Label = text on the line (e.g. the data exchanged).'],
]

/** Landscape → rows for each sheet (header first). */
export function toSheets(m: Landscape): Record<string, string[][]> {
  const j = JSON.parse(toJson(m)) as Record<string, Record<string, unknown>[]> & { diagram: Record<string, string> }
  const out: Record<string, string[][]> = {}
  for (const s of SHEETS) {
    if (s.key === 'diagram') { out[s.name] = [s.cols, ['Title', j.diagram.title], ['Subtitle', j.diagram.subtitle]]; continue }
    const keys = s.cols.map((c) => c.replace(/ (\w)/g, (_, x: string) => x.toUpperCase()).replace(/^\w/, (x) => x.toLowerCase()).replace(/^iD$/, 'id'))
    out[s.name] = [s.cols, ...j[s.key].map((row) => keys.map((k) => { const v = row[k]; return v === 0 && k !== 'functionColumns' ? '' : String(v ?? '') }))]
  }
  return out
}

/** Rows for each sheet (header first; sheet names matched case-insensitively) → landscape. */
export function fromSheets(sheets: Record<string, string[][]>): Landscape {
  const find = (name: string) => Object.entries(sheets).find(([k]) => norm(k) === norm(name) || norm(k).endsWith(norm(name)))?.[1] ?? []
  const rows = (name: string) => {
    const [head = [], ...body] = find(name)
    return body.filter((r) => r.some((c) => str(c))).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])))
  }
  const diagram: Record<string, string> = {}
  for (const r of find('Diagram').slice(1)) if (r[0]) diagram[norm(r[0])] = str(r[1])
  return fromJson({ diagram, groups: rows('Groups'), components: rows('Components'), functions: rows('Functions'), actors: rows('Actors'), technology: rows('Technology'), relationships: rows('Relationships') })
}

// ---------- CSV ----------

export function csvParse(text: string, delim = ','): string[][] {
  const t = text.replace(/^﻿/, '')
  const rows: string[][] = []
  let row: string[] = [], cell = '', q = false
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]
    if (q) {
      if (ch === '"' && t[i + 1] === '"') { cell += '"'; i++ } else if (ch === '"') q = false; else cell += ch
    } else if (ch === '"') q = true
    else if (ch === delim) { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = '' }
    else cell += ch
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}
export const csvLine = (r: string[]) => r.map((c) => (/[",\n\r]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')
/** One CSV per sheet, UTF-8 with BOM, as Chalkimate writes them. */
export function toCsvFiles(m: Landscape): { name: string; text: string }[] {
  const s = toSheets(m)
  return SHEETS.map((x) => ({ name: `${x.name}.csv`, text: '﻿' + s[x.name].map(csvLine).join('\r\n') + '\r\n' }))
}

// ---------- Friendly text format ----------
//
//   title Contoso Retail – key systems
//   subtitle Business → Application → Technology
//
//   group sales "Online Sales" row=1 order=1 per-row=2
//     component web "Web Shop" colour=#1E6FD9 columns=2
//       function web_cat "Product Catalogue"
//       service web_api "Orders API"
//   actor customer "Customer" near=sales
//   node azapp "Azure App Service" near=sales
//     system-software … (indented under a technology item = nested inside it)
//
//   web_api -> pay_auth "Card payment"        (Flow)
//   web serving customer

const FN_WORDS = ['function', 'interface', 'service', 'process', 'event', 'interaction', 'collaboration', 'data-object']
const ACTOR_WORDS: Record<string, string> = { actor: '', role: 'Role', 'business-function': 'Business Function', 'business-process': 'Process', 'business-service': 'Service', capability: 'Capability', stakeholder: 'Stakeholder' }
const TECH_WORDS: Record<string, string> = { node: 'Node', device: 'Device', 'system-software': 'System Software', network: 'Network', artifact: 'Artifact', 'tech-group': 'Group', 'technology-service': 'Technology Service' }
const COMPONENT_TECH = new Set(['node', 'device', 'system-software', 'network'])
const FN_TYPE: Record<string, string> = { function: 'Function', interface: 'Interface', service: 'Service', process: 'Process', event: 'Event', interaction: 'Interaction', collaboration: 'Collaboration', 'data-object': 'Data Object' }

export type ParseResult = { model: Landscape; errors: { line: number; msg: string }[] }

function tokens(s: string): string[] {
  const out: string[] = []
  const re = /"((?:[^"\\]|\\.)*)"|(\S+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(s))) out.push(m[1] !== undefined ? m[1].replace(/\\(.)/g, '$1') : m[2])
  return out
}
const ID_RE = /^[A-Za-z0-9_.:-]+$/

export function parseText(text: string): ParseResult {
  const model = emptyLandscape()
  const errors: ParseResult['errors'] = []
  const trimmed = text.trim()
  if (trimmed.startsWith('{')) {
    try { return { model: fromJson(JSON.parse(trimmed)), errors } } catch (e) { return { model, errors: [{ line: 1, msg: `Invalid JSON: ${(e as Error).message}` }] } }
  }
  // Stack of open containers by indentation.
  let group: { indent: number; id: string } | null = null
  let comp: { indent: number; id: string } | null = null
  const techStack: { indent: number; id: string }[] = []
  const lines = text.split(/\r?\n/)
  lines.forEach((raw, i) => {
    const line = i + 1
    const content = raw.replace(/^\s*(#|\/\/).*$/, '')
    if (!content.trim()) return
    const indent = raw.match(/^\s*/)![0].replace(/\t/g, '  ').length
    const [kw0, ...rest] = tokens(content)
    const kw = kw0.toLowerCase()
    if (kw === 'title' || kw === 'subtitle') { model.diagram[kw] = content.trim().slice(kw.length).trim().replace(/^"|"$/g, ''); return }
    if (comp && indent <= comp.indent) comp = null
    if (group && indent <= group.indent) { group = null; comp = null }
    while (techStack.length && indent <= techStack[techStack.length - 1].indent) techStack.pop()

    // Relationship: a -> b "label" | a <type> b "label"
    const arrow = rest[0] === '->' || rest[0] === '→'
    if (rest.length >= 2 && (arrow || relKey(rest[0]) !== null) && !(kw in ACTOR_WORDS) && !(kw in TECH_WORDS) && !['group', 'component', ...FN_WORDS].includes(kw)) {
      const type = arrow ? 'Flow' : REL[relKey(rest[0])!].label
      model.relationships.push({ from: kw0, to: rest[1], type, label: rest.slice(2).join(' ') || undefined })
      return
    }
    const [id, name, ...opts] = rest
    if (!id || !ID_RE.test(id)) { errors.push({ line, msg: `Expected an ID after “${kw0}” (letters, numbers, _ - . only)` }); return }
    const o: Record<string, string> = {}
    for (const p of opts) { const m = p.match(/^([a-z-]+)=(.*)$/i); if (m) o[m[1].toLowerCase()] = m[2]; else if (/^#[0-9a-f]{6}$/i.test(p)) o.colour = p }
    const nm = name ?? id
    if (kw === 'group') {
      model.groups.push({ id, name: nm, row: num(o.row), order: num(o.order), componentsPerRow: num(o['per-row'] ?? o.perrow ?? o.columns) })
      group = { indent, id }; comp = null; techStack.length = 0
    } else if (kw === 'component' || (group && !comp && COMPONENT_TECH.has(kw))) {
      if (!group) { errors.push({ line, msg: `Component “${nm}” must be indented under a group` }); return }
      model.components.push({ id, name: nm, group: group.id, functionColumns: num(o.columns ?? o.cols), colour: o.colour ?? o.color, type: kw === 'component' ? o.type : TECH_WORDS[kw] })
      comp = { indent, id }
    } else if (FN_WORDS.includes(kw)) {
      if (!comp) { errors.push({ line, msg: `${FN_TYPE[kw]} “${nm}” must be indented under a component` }); return }
      model.functions.push({ id, name: nm, component: comp.id, type: FN_TYPE[kw] })
    } else if (kw in ACTOR_WORDS) {
      model.actors.push({ id, name: nm, nearGroup: o.near, type: ACTOR_WORDS[kw] || undefined })
    } else if (kw in TECH_WORDS) {
      const parent = techStack[techStack.length - 1]?.id
      model.technology.push({ id, name: nm, type: TECH_WORDS[kw], parent, nearGroup: o.near })
      techStack.push({ indent, id })
    } else errors.push({ line, msg: `Unknown line starting “${kw0}”. Start with group, component, function, actor, node… or write “a -> b”` })
  })
  return { model, errors }
}

const q = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
const kwFor = (map: Record<string, string>, type?: string, fallback = '') => Object.entries(map).find(([, v]) => norm(v) === norm(type))?.[0] ?? fallback

/** Landscape → friendly text (so imported files can be edited in the page). */
export function toText(m: Landscape): string {
  const out: string[] = []
  if (m.diagram.title) out.push(`title ${m.diagram.title}`)
  if (m.diagram.subtitle) out.push(`subtitle ${m.diagram.subtitle}`)
  if (out.length) out.push('')
  const groupIds = new Set(m.groups.map((g) => g.id))
  const orphans = m.components.filter((c) => !groupIds.has(c.group))
  const groups = [...m.groups, ...(orphans.length ? [...new Set(orphans.map((c) => c.group || 'other'))].map((id) => ({ id, name: id === 'other' ? 'Other' : id } as Group)) : [])]
  for (const g of groups) {
    out.push(`group ${g.id} ${q(g.name)}${g.row ? ` row=${g.row}` : ''}${g.order ? ` order=${g.order}` : ''}${g.componentsPerRow ? ` per-row=${g.componentsPerRow}` : ''}`)
    for (const c of m.components.filter((c) => (c.group || 'other') === g.id)) {
      const tk = c.type ? kwFor(TECH_WORDS, c.type, '') : ''
      out.push(`  ${COMPONENT_TECH.has(tk) ? tk : 'component'} ${c.id} ${q(c.name)}${c.colour ? ` colour=${c.colour}` : ''}${c.functionColumns && c.functionColumns !== 1 ? ` columns=${c.functionColumns}` : ''}${c.type && !COMPONENT_TECH.has(tk) && norm(c.type) !== 'applicationcomponent' ? ` type=${q(c.type)}` : ''}`)
      for (const f of m.functions.filter((f) => f.component === c.id)) out.push(`    ${kwFor(FN_TYPE, f.type, 'function')} ${f.id} ${q(f.name)}`)
    }
  }
  const orphanFns = m.functions.filter((f) => !m.components.some((c) => c.id === f.component))
  if (orphanFns.length) out.push(`# ${orphanFns.length} function(s) refer to missing components and were left out`)
  if (m.actors.length) out.push('')
  for (const a of m.actors) out.push(`${kwFor(ACTOR_WORDS, a.type, 'actor')} ${a.id} ${q(a.name)}${a.nearGroup ? ` near=${a.nearGroup}` : ''}`)
  if (m.technology.length) out.push('')
  const byParent = (p?: string) => m.technology.filter((t) => (t.parent || undefined) === p || (p === undefined && t.parent && !m.technology.some((x) => x.id === t.parent)))
  const walk = (p: string | undefined, depth: number, seen: Set<string>) => {
    for (const t of byParent(p)) {
      if (seen.has(t.id)) continue
      seen.add(t.id)
      out.push(`${'  '.repeat(depth)}${kwFor(TECH_WORDS, t.type, 'node')} ${t.id} ${q(t.name)}${t.nearGroup && depth === 0 ? ` near=${t.nearGroup}` : ''}`)
      walk(t.id, depth + 1, seen)
    }
  }
  walk(undefined, 0, new Set())
  if (m.relationships.length) out.push('')
  for (const r of m.relationships) {
    const k = relKey(r.type) ?? 'flow'
    out.push(`${r.from} ${k === 'flow' ? '->' : k} ${r.to}${r.label ? ` ${q(r.label)}` : ''}`)
  }
  return out.join('\n') + '\n'
}

/** Chalkimate's caption heuristic for the quick-add box. */
export function guessKind(caption: string): 'actor' | 'node' | 'device' | 'network' | 'component' {
  const c = caption.toLowerCase()
  if (/\b(users?|customers?|staff|employees?|people|person|colleagues?|team|suppliers?|partners?|admins?|members?|public|citizens?|drivers?|agents?)\b/.test(c)) return 'actor'
  if (/\b(network|subnet|vnet|vpc|lan|wan)\b/.test(c)) return 'network'
  if (/\b(laptop|phone|mobile|pc|desktop|tablet|client|device|handheld|kiosk|till|printer|scanner)\b/.test(c)) return 'device'
  if (/\b(vm|server|load ?balancer|lb|gateway|firewall|database|db|ip|host|cluster|container|kubernetes|storage)\b/.test(c)) return 'node'
  return 'component'
}
