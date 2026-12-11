/**
 * ArchiMate notation catalogue for both supported versions, 3.2 and 4 (competitive handoff §1.1; AM1).
 *
 * Built the way free tools such as Archi do it: names and structure come from the published specifications,
 * definitions are written in our own words (src/reference/archimate.ts), and the shapes are our own drawings
 * (src/apps/Archi.svg.ts). ArchiMate® is a registered trademark of The Open Group.
 *
 * ArchiMate 4 data comes from public sources only, because the full specification is licensed:
 *   - The Open Group's publication page for the ArchiMate 4 Specification (C260), which lists the removed and
 *     merged elements: https://publications.opengroup.org/c260
 *   - Bizzdesign, "What really changes in the ArchiMate 4 Specification" (60 elements in 3.2 → 42 in 4).
 *   - Linked.Archi's ArchiMate 3.2 → 4 guide and taxonomy (migration paths).
 * Where those sources disagree or say nothing, the entry says so (`note`) and Studio labels it as guidance.
 */

export type ArchiVersion = '3.2' | '4'
export const ARCHI_VERSIONS: readonly ArchiVersion[] = ['3.2', '4']
export const DEFAULT_ARCHI_VERSION: ArchiVersion = '3.2'

/** 3.2 calls these layers; 4 calls them domains and adds a Common domain for the generic elements. */
export type Domain = 'common' | 'strategy' | 'business' | 'application' | 'technology' | 'physical' | 'motivation' | 'implementation' | 'other'
export type Aspect = 'active' | 'behaviour' | 'passive' | 'motivation' | 'composite'

export type Replacement = {
  /** Version 4 element(s) to use instead. The first is the default choice; more than one means "needs a choice". */
  to: string[]
  /** How to choose, or what's lost. Our own words. */
  rule: string
}

export type NotationElement = {
  key: string
  label: string
  /** Domain (layer) in each version the element exists in. */
  domain: Partial<Record<ArchiVersion, Domain>>
  aspect: Aspect
  /** Active structure that does work itself (can be assigned to a role), as opposed to an interface. */
  internal?: boolean
  /** Shape key in Archi.svg.ts `icon()`. Version 4 generic elements reuse the 3.2 behaviour glyphs. */
  glyph: string
  /** 3.2-only elements: what to use in version 4. Feeds the 3.2 → 4 converter (AM2). */
  replacedBy?: Replacement
  note?: string
}

const both = (d: Domain, d4: Domain = d) => ({ '3.2': d, '4': d4 })
const only32 = (d: Domain) => ({ '3.2': d })
const only4 = (d: Domain) => ({ '4': d })

type Spec = Omit<NotationElement, 'glyph'> & { glyph?: string }
const el = (s: Spec): NotationElement => ({ glyph: s.key, ...s })

const generic = (kind: 'process' | 'function' | 'event' | 'service' | 'interaction', layer: string) => ({
  to: kind === 'interaction' ? ['process', 'function'] : [kind],
  rule:
    kind === 'interaction'
      ? `Interactions are gone in ArchiMate 4. Use a Process (or a Function if there's no sequence), assigned to the Collaboration that performed the ${layer} interaction.`
      : `Merged into the generic ${kind[0]!.toUpperCase()}${kind.slice(1)}. What used to be the ${layer} layer now comes from what's assigned to it.`,
})

export const ELEMENTS: NotationElement[] = [
  // ---- Strategy (unchanged)
  el({ key: 'resource', label: 'Resource', domain: both('strategy'), aspect: 'passive' }),
  el({ key: 'capability', label: 'Capability', domain: both('strategy'), aspect: 'behaviour' }),
  el({ key: 'value-stream', label: 'Value Stream', domain: both('strategy'), aspect: 'behaviour' }),
  el({ key: 'course-of-action', label: 'Course of Action', domain: both('strategy'), aspect: 'behaviour' }),

  // ---- Business
  el({ key: 'business-actor', label: 'Business Actor', domain: both('business'), aspect: 'active', internal: true }),
  el({ key: 'business-role', label: 'Business Role', domain: only32('business'), aspect: 'active', internal: true, replacedBy: { to: ['role'], rule: 'Replaced by the generic Role, which any internal active structure element can be assigned to.' } }),
  el({ key: 'business-collaboration', label: 'Business Collaboration', domain: only32('business'), aspect: 'active', internal: true, glyph: 'business-collaboration', replacedBy: { to: ['collaboration'], rule: 'The three collaborations merged into one Collaboration.' } }),
  el({ key: 'business-interface', label: 'Business Interface', domain: both('business'), aspect: 'active' }),
  el({ key: 'business-process', label: 'Business Process', domain: only32('business'), aspect: 'behaviour', replacedBy: generic('process', 'business') }),
  el({ key: 'business-function', label: 'Business Function', domain: only32('business'), aspect: 'behaviour', replacedBy: generic('function', 'business') }),
  el({ key: 'business-interaction', label: 'Business Interaction', domain: only32('business'), aspect: 'behaviour', replacedBy: generic('interaction', 'business') }),
  el({ key: 'business-event', label: 'Business Event', domain: only32('business'), aspect: 'behaviour', replacedBy: generic('event', 'business') }),
  el({ key: 'business-service', label: 'Business Service', domain: only32('business'), aspect: 'behaviour', replacedBy: generic('service', 'business') }),
  el({ key: 'business-object', label: 'Business Object', domain: both('business'), aspect: 'passive' }),
  el({ key: 'business-contract', label: 'Contract', domain: only32('business'), aspect: 'passive', replacedBy: { to: ['business-object'], rule: 'Contract was removed. Use a Business Object (a specialization named “Contract” keeps the meaning).' } }),
  el({
    key: 'representation', label: 'Representation', domain: only32('business'), aspect: 'passive',
    replacedBy: { to: ['business-object', 'data-object', 'artifact'], rule: 'Representation was removed. Use a Business Object for a paper or human-readable form, a Data Object for an electronic one, or an Artifact for a file.' },
  }),
  el({ key: 'product', label: 'Product', domain: both('business'), aspect: 'composite' }),

  // ---- Application
  el({ key: 'application-component', label: 'Application Component', domain: both('application'), aspect: 'active', internal: true }),
  el({ key: 'application-collaboration', label: 'Application Collaboration', domain: only32('application'), aspect: 'active', internal: true, replacedBy: { to: ['collaboration'], rule: 'The three collaborations merged into one Collaboration.' } }),
  el({ key: 'application-interface', label: 'Application Interface', domain: both('application'), aspect: 'active' }),
  el({ key: 'application-function', label: 'Application Function', domain: only32('application'), aspect: 'behaviour', replacedBy: generic('function', 'application') }),
  el({ key: 'application-interaction', label: 'Application Interaction', domain: only32('application'), aspect: 'behaviour', replacedBy: generic('interaction', 'application') }),
  el({ key: 'application-process', label: 'Application Process', domain: only32('application'), aspect: 'behaviour', replacedBy: generic('process', 'application') }),
  el({ key: 'application-event', label: 'Application Event', domain: only32('application'), aspect: 'behaviour', replacedBy: generic('event', 'application') }),
  el({ key: 'application-service', label: 'Application Service', domain: only32('application'), aspect: 'behaviour', replacedBy: generic('service', 'application') }),
  el({ key: 'data-object', label: 'Data Object', domain: both('application'), aspect: 'passive' }),

  // ---- Technology
  el({ key: 'node', label: 'Node', domain: both('technology'), aspect: 'active', internal: true }),
  el({ key: 'device', label: 'Device', domain: both('technology'), aspect: 'active', internal: true }),
  el({ key: 'system-software', label: 'System Software', domain: both('technology'), aspect: 'active', internal: true }),
  el({ key: 'technology-collaboration', label: 'Technology Collaboration', domain: only32('technology'), aspect: 'active', internal: true, replacedBy: { to: ['collaboration'], rule: 'The three collaborations merged into one Collaboration.' } }),
  el({ key: 'technology-interface', label: 'Technology Interface', domain: both('technology'), aspect: 'active' }),
  el({ key: 'path', label: 'Path', domain: both('technology', 'common'), aspect: 'active', internal: true, note: 'Moves from the technology layer to the Common domain in ArchiMate 4.' }),
  el({ key: 'communication-network', label: 'Communication Network', domain: both('technology'), aspect: 'active', internal: true }),
  el({ key: 'technology-function', label: 'Technology Function', domain: only32('technology'), aspect: 'behaviour', replacedBy: generic('function', 'technology') }),
  el({ key: 'technology-process', label: 'Technology Process', domain: only32('technology'), aspect: 'behaviour', replacedBy: generic('process', 'technology') }),
  el({ key: 'technology-interaction', label: 'Technology Interaction', domain: only32('technology'), aspect: 'behaviour', replacedBy: generic('interaction', 'technology') }),
  el({ key: 'technology-event', label: 'Technology Event', domain: only32('technology'), aspect: 'behaviour', replacedBy: generic('event', 'technology') }),
  el({ key: 'technology-service', label: 'Technology Service', domain: only32('technology'), aspect: 'behaviour', replacedBy: generic('service', 'technology') }),
  el({ key: 'artifact', label: 'Artifact', domain: both('technology'), aspect: 'passive' }),

  // ---- Physical (unchanged)
  el({ key: 'equipment', label: 'Equipment', domain: both('physical'), aspect: 'active', internal: true }),
  el({ key: 'facility', label: 'Facility', domain: both('physical'), aspect: 'active', internal: true }),
  el({ key: 'distribution-network', label: 'Distribution Network', domain: both('physical'), aspect: 'active', internal: true }),
  el({ key: 'material', label: 'Material', domain: both('physical'), aspect: 'passive' }),

  // ---- Motivation
  el({ key: 'stakeholder', label: 'Stakeholder', domain: both('motivation'), aspect: 'motivation' }),
  el({ key: 'driver', label: 'Driver', domain: both('motivation'), aspect: 'motivation' }),
  el({ key: 'assessment', label: 'Assessment', domain: both('motivation'), aspect: 'motivation' }),
  el({ key: 'goal', label: 'Goal', domain: both('motivation'), aspect: 'motivation' }),
  el({ key: 'outcome', label: 'Outcome', domain: both('motivation'), aspect: 'motivation' }),
  el({ key: 'principle', label: 'Principle', domain: both('motivation'), aspect: 'motivation' }),
  el({ key: 'requirement', label: 'Requirement', domain: both('motivation'), aspect: 'motivation' }),
  el({ key: 'constraint', label: 'Constraint', domain: only32('motivation'), aspect: 'motivation', replacedBy: { to: ['requirement'], rule: 'Constraint was removed. Use a Requirement (a specialization named “Constraint” keeps the meaning).' } }),
  el({ key: 'meaning', label: 'Meaning', domain: both('motivation'), aspect: 'motivation' }),
  el({ key: 'value', label: 'Value', domain: both('motivation'), aspect: 'motivation' }),

  // ---- Implementation and migration
  el({ key: 'work-package', label: 'Work Package', domain: both('implementation'), aspect: 'behaviour' }),
  el({ key: 'deliverable', label: 'Deliverable', domain: both('implementation'), aspect: 'passive' }),
  el({ key: 'implementation-event', label: 'Implementation Event', domain: only32('implementation'), aspect: 'behaviour', glyph: 'business-event', replacedBy: { to: ['event'], rule: 'Replaced by the generic Event.' } }),
  el({ key: 'plateau', label: 'Plateau', domain: both('implementation'), aspect: 'composite' }),
  el({
    key: 'gap', label: 'Gap', domain: only32('implementation'), aspect: 'passive',
    replacedBy: { to: [], rule: 'Gap was removed and the public sources name no single replacement. The converter keeps it as a note on the relationship between the two plateaus and reports it.' },
  }),

  // ---- Composite elements: “other” in 3.2, Common domain in 4
  el({ key: 'grouping', label: 'Grouping', domain: both('other', 'common'), aspect: 'composite' }),
  el({ key: 'location', label: 'Location', domain: both('other', 'common'), aspect: 'composite' }),

  // ---- ArchiMate 4 Common domain: generic elements that replace the per-layer ones
  el({ key: 'role', label: 'Role', domain: only4('common'), aspect: 'active', glyph: 'business-role', note: 'Any internal active structure element can be assigned to a Role.' }),
  el({ key: 'collaboration', label: 'Collaboration', domain: only4('common'), aspect: 'active', internal: true, glyph: 'business-collaboration', note: 'Can aggregate active structure elements from any domain.' }),
  el({ key: 'process', label: 'Process', domain: only4('common'), aspect: 'behaviour', glyph: 'business-process' }),
  el({ key: 'function', label: 'Function', domain: only4('common'), aspect: 'behaviour', glyph: 'business-function' }),
  el({ key: 'event', label: 'Event', domain: only4('common'), aspect: 'behaviour', glyph: 'business-event' }),
  el({ key: 'service', label: 'Service', domain: only4('common'), aspect: 'behaviour', glyph: 'business-service' }),
]

export const ELEMENT: Record<string, NotationElement> = Object.fromEntries(ELEMENTS.map((e) => [e.key, e]))

export const inVersion = (e: NotationElement | undefined, v: ArchiVersion): boolean => Boolean(e && e.domain[v])
export const elementsFor = (v: ArchiVersion): NotationElement[] => ELEMENTS.filter((e) => inVersion(e, v))
export const domainOf = (e: NotationElement, v: ArchiVersion): Domain | undefined => e.domain[v]

export type RelationKey = 'composition' | 'aggregation' | 'assignment' | 'realization' | 'serving' | 'access' | 'influence' | 'association' | 'triggering' | 'flow' | 'specialization'
export type NotationRelation = { key: RelationKey; label: string; in: ArchiVersion[]; note?: string }

export const RELATIONS: NotationRelation[] = [
  {
    key: 'composition', label: 'Composition', in: ['3.2', '4'],
    note: 'Public summaries of ArchiMate 4 disagree on whether composition stays as its own relationship or becomes a kind of aggregation. We keep it in both versions and treat 4.0 checks on it as guidance.',
  },
  { key: 'aggregation', label: 'Aggregation', in: ['3.2', '4'] },
  { key: 'assignment', label: 'Assignment', in: ['3.2', '4'] },
  { key: 'realization', label: 'Realization', in: ['3.2', '4'] },
  { key: 'serving', label: 'Serving', in: ['3.2', '4'] },
  { key: 'access', label: 'Access', in: ['3.2', '4'] },
  { key: 'influence', label: 'Influence', in: ['3.2', '4'] },
  { key: 'association', label: 'Association', in: ['3.2', '4'] },
  { key: 'triggering', label: 'Triggering', in: ['3.2', '4'] },
  { key: 'flow', label: 'Flow', in: ['3.2', '4'] },
  { key: 'specialization', label: 'Specialization', in: ['3.2', '4'] },
]
export const RELATION: Record<string, NotationRelation> = Object.fromEntries(RELATIONS.map((r) => [r.key, r]))
