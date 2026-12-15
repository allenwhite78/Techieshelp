/**
 * Which relationships are allowed between two ArchiMate elements, per version (AM1).
 *
 * These are compact rules from each version's metamodel (aspects, layers/domains and the main derivation
 * rules), not a copy of the specification's full relationship tables. They catch the common modelling
 * mistakes. Studio shows the source of the check next to every message (`VALIDITY_SOURCE`).
 */
import { ELEMENT, inVersion, RELATION, type ArchiVersion, type Domain, type NotationElement } from './catalogue'

export const VALIDITY_SOURCE: Record<ArchiVersion, { label: string; note: string }> = {
  '3.2': {
    label: 'ArchiMate 3.2 rules',
    note: 'Compact rules from the ArchiMate 3.2 metamodel, including the main derivations. Not a copy of the specification’s full relationship table.',
  },
  '4': {
    label: 'ArchiMate 4 guidance',
    note: 'Guidance, not the official relationship table: built from public summaries of ArchiMate 4, because the full specification is licensed. Check important models against the specification.',
  },
}

const CORE: Domain[] = ['business', 'application', 'technology', 'common']

/** Same layer, or (in 4) a Common-domain element alongside any core domain. Physical sits with technology. */
function related(a: Domain, b: Domain, v: ArchiVersion): boolean {
  if (a === b) return true
  if (a === 'physical' || b === 'physical') return true
  if (v === '4' && (a === 'common' || b === 'common') && CORE.includes(a) && CORE.includes(b)) return true
  return false
}

function check(v: ArchiVersion, rel: string, from: NotationElement, to: NotationElement): boolean {
  const a = from.aspect, b = to.aspect
  const da = from.domain[v]!, db = to.domain[v]!
  if (rel === 'association') return true
  const composite = (e: NotationElement) => e.key === 'grouping' || e.key === 'location'
  // Plateaus follow one another in a migration: triggering (and flow) between them is allowed in both versions.
  if (from.key === 'plateau' && to.key === 'plateau' && (rel === 'triggering' || rel === 'flow')) return true
  // A plateau is a stable state of the architecture: it aggregates (or is composed of) the core elements in it.
  if (from.key === 'plateau' && (rel === 'composition' || rel === 'aggregation') && to.aspect !== 'motivation') return true
  if (composite(from) || composite(to)) return ['composition', 'aggregation', 'association', 'flow', 'serving', 'triggering', 'realization', 'influence'].includes(rel)
  switch (rel) {
    case 'specialization':
      return from.key === to.key
    case 'composition':
    case 'aggregation':
      if (a === 'motivation' || b === 'motivation') return a === b
      // Version 4: a Collaboration can aggregate active structure from any domain.
      if (v === '4' && from.key === 'collaboration' && b === 'active') return true
      return related(da, db, v) || (a === 'active' && db === 'technology')
    case 'flow':
    case 'triggering':
    case 'serving':
      return (a === 'active' || a === 'behaviour') && (b === 'active' || b === 'behaviour')
    case 'access':
      return (a === 'active' || a === 'behaviour') && b === 'passive'
    case 'assignment':
      // Version 4: any internal active structure element can be assigned to the generic Role.
      if (v === '4' && to.key === 'role') return a === 'active' && Boolean(from.internal)
      return a === 'active' && (b === 'behaviour' || b === 'active' || to.key === 'artifact')
    case 'realization':
      return a !== 'motivation' || b === 'motivation'
    case 'influence':
      return b === 'motivation' || a === 'motivation'
  }
  return false
}

/**
 * Is `rel` allowed from `fromKey` to `toKey` in this version? False when either element or the relationship
 * doesn't exist in that version, so a 3.2-only element is never valid in a version 4 model.
 */
export function relAllowed(v: ArchiVersion, rel: string, fromKey: string, toKey: string): boolean {
  const from = ELEMENT[fromKey], to = ELEMENT[toKey], r = RELATION[rel]
  if (!r || !from || !to || !r.in.includes(v) || !inVersion(from, v) || !inVersion(to, v)) return false
  return check(v, rel, from, to)
}

/** Relationships allowed between two elements, most specific first (for Studio's connector menu). */
const ORDER = ['serving', 'flow', 'triggering', 'access', 'assignment', 'realization', 'composition', 'aggregation', 'influence', 'specialization', 'association']
export const allowedRelations = (v: ArchiVersion, fromKey: string, toKey: string): string[] => ORDER.filter((r) => relAllowed(v, r, fromKey, toKey))
