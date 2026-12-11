/**
 * What the Studio palette offers (D3). ArchiMate shapes come from the shared notation catalogue for the
 * project's ArchiMate version, grouped by layer; C4 shapes are the usual C4 model set. AWS and Azure icons
 * join when the official icon sets are imported.
 */
import { domainOf, elementsFor, type ArchiVersion, type Domain } from '../notation/archimate'
import type { StudioNotation } from './model'
import { C4_NAMES } from './edit'

export type PaletteItem = { notation: StudioNotation; type: string; label: string; hint?: string }
export type PaletteGroup = { notation: StudioNotation; title: string; items: PaletteItem[] }

const DOMAIN_TITLES: Record<Domain, string> = {
  common: 'Common', strategy: 'Strategy', business: 'Business', application: 'Application', technology: 'Technology',
  physical: 'Physical', motivation: 'Motivation', implementation: 'Implementation and migration', other: 'Other',
}
const DOMAIN_ORDER: Domain[] = ['strategy', 'common', 'business', 'application', 'technology', 'physical', 'motivation', 'implementation', 'other']

export const C4_PALETTE: PaletteItem[] = [
  { notation: 'c4', type: 'person', label: C4_NAMES.person!, hint: 'Someone who uses the system' },
  { notation: 'c4', type: 'software-system', label: C4_NAMES['software-system']!, hint: 'The system you’re describing' },
  { notation: 'c4', type: 'external-system', label: C4_NAMES['external-system']!, hint: 'A system you depend on but don’t own' },
  { notation: 'c4', type: 'container', label: C4_NAMES.container!, hint: 'An app, API, service or job' },
  { notation: 'c4', type: 'database', label: C4_NAMES.database!, hint: 'A data store' },
  { notation: 'c4', type: 'component', label: C4_NAMES.component!, hint: 'A part inside a container' },
  { notation: 'c4', type: 'boundary', label: C4_NAMES.boundary!, hint: 'A frame around a system’s containers' },
  { notation: 'c4', type: 'deployment-node', label: C4_NAMES['deployment-node']!, hint: 'Where containers run' },
]

/** ArchiMate palette groups for one version. Junctions are left out until connectors can join at them. */
export function archimatePalette(v: ArchiVersion): PaletteGroup[] {
  const by = new Map<Domain, PaletteItem[]>()
  for (const e of elementsFor(v)) {
    if (e.key.includes('junction')) continue
    const d = domainOf(e, v) ?? 'other'
    by.set(d, [...(by.get(d) ?? []), { notation: 'archimate', type: e.key, label: e.label }])
  }
  return DOMAIN_ORDER.filter((d) => by.has(d)).map((d) => ({ notation: 'archimate', title: `ArchiMate ${v} · ${DOMAIN_TITLES[d]}`, items: by.get(d)! }))
}

/** All palette groups the project can use: its own notation first, then the others that are switched on. */
export function paletteFor(first: StudioNotation, enabled: Partial<Record<StudioNotation, boolean>> & { archimate4?: boolean }, v: ArchiVersion): PaletteGroup[] {
  const groups: Record<'c4' | 'archimate', PaletteGroup[]> = {
    c4: [{ notation: 'c4', title: 'C4 model', items: C4_PALETTE }],
    archimate: (v === '4' ? enabled.archimate4 !== false : enabled.archimate) ? archimatePalette(v) : [],
  }
  const order: ('c4' | 'archimate')[] = first === 'archimate' ? ['archimate', 'c4'] : ['c4', 'archimate']
  return order.flatMap((n) => groups[n])
}

export function searchPalette(groups: PaletteGroup[], q: string): PaletteGroup[] {
  const s = q.trim().toLowerCase()
  if (!s) return groups
  return groups.map((g) => ({ ...g, items: g.items.filter((i) => `${i.label} ${i.hint ?? ''}`.toLowerCase().includes(s)) })).filter((g) => g.items.length)
}
