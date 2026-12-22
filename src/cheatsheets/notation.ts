/**
 * Small notation drawings for cheat sheets, built from the shared notation modules so symbols never drift:
 * ArchiMate icons and relationship line ends from src/apps/Archi.svg.ts, C4 colours from the walkthrough renderer.
 */
import { icon, markerDefs, REL_STYLE } from '../apps/Archi.svg'
import { ARCHI_ELEMENTS, ARCHI_RELATIONSHIPS, LAYER_INFO, type ArchiLayer } from '../reference/archimate'
import { ADM_PHASES } from '../reference/togaf'
import { elementsFor, type Domain, type NotationElement } from '../notation/archimate'

const INK = '#2B2B2B'

/** Box form of an element: layer colour, shape by aspect, corner icon. */
export function archiBox(id: string): string {
  const el = ARCHI_ELEMENTS.find((e) => e.id === id)!
  const fill = LAYER_INFO[el.layer].colour
  const stroke = '#6B6B6B'
  const w = 44
  const h = 28
  let shape: string
  if (id === 'junction') return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><circle cx="14" cy="14" r="5" fill="${INK}"/><circle cx="30" cy="14" r="5" fill="#FFFFFF" stroke="${INK}" stroke-width="1.2"/></svg>`
  if (id === 'grouping') shape = `<path d="M1 7V27H43V7H20V1H1Z" fill="none" stroke="${INK}" stroke-width="1" stroke-dasharray="4 3"/>`
  else if (el.aspect === 'behaviour') shape = `<rect x="1" y="1" width="42" height="26" rx="7" fill="${fill}" stroke="${stroke}"/>`
  else if (el.aspect === 'motivation') shape = `<path d="M6 1H38L43 6V22L38 27H6L1 22V6Z" fill="${fill}" stroke="${stroke}"/>`
  else shape = `<rect x="1" y="1" width="42" height="26" fill="${fill === '#FFFFFF' ? '#FFFFFF' : fill}" stroke="${stroke}"/>`
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${shape}${id === 'grouping' ? '' : icon(id, 25, 3, fill)}</svg>`
}

/** A relationship drawn as a short line with its ArchiMate line style and ends. */
export function archiLine(id: string): string {
  const s = REL_STYLE[id] ?? {}
  const p = `rel-${id}`
  const ref = (m?: string) => (m ? `url(#${p}-${m.replace(/^mk-/, '')})` : '')
  return `<svg viewBox="0 0 60 16" width="60" height="16" aria-hidden="true">${markerDefs(INK, p)}<path d="M6 8H54" fill="none" stroke="${INK}" stroke-width="1.3"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}${s.start ? ` marker-start="${ref(s.start)}"` : ''}${s.end ? ` marker-end="${ref(s.end)}"` : ''}/></svg>`
}

export const archiLayerItems = (layer: ArchiLayer) => ARCHI_ELEMENTS.filter((e) => e.layer === layer).map((e) => ({ label: e.name, svg: archiBox(e.id), desc: e.definition }))
export const archiRelItems = () => ARCHI_RELATIONSHIPS.map((r) => ({ label: r.name, svg: archiLine(r.id), desc: r.meaning }))

/** C4 swatches, matching the walkthrough renderer's C4 colours. */
export const C4_COLOURS = { person: '#08427B', system: '#1168BD', external: '#8A8A8A', container: '#438DD5', component: '#85BBF0' } as const
export function c4Box(kind: keyof typeof C4_COLOURS): string {
  const fill = C4_COLOURS[kind]
  const text = kind === 'component' ? '#0B1220' : '#FFFFFF'
  if (kind === 'person') return `<svg viewBox="0 0 44 32" width="44" height="32" aria-hidden="true"><circle cx="22" cy="8" r="7" fill="${fill}"/><rect x="6" y="14" width="32" height="17" rx="6" fill="${fill}"/></svg>`
  return `<svg viewBox="0 0 44 32" width="44" height="32" aria-hidden="true"><rect x="1" y="4" width="42" height="24" rx="4" fill="${fill}"/><rect x="8" y="13" width="28" height="3" rx="1.5" fill="${text}" opacity="0.7"/></svg>`
}
export function c4Database(): string {
  const fill = C4_COLOURS.container
  return `<svg viewBox="0 0 44 32" width="44" height="32" aria-hidden="true"><path d="M6 7V25A16 4 0 0 0 38 25V7" fill="${fill}"/><ellipse cx="22" cy="7" rx="16" ry="4" fill="#6FA8DC" stroke="${fill}"/></svg>`
}

/** A tiny system context diagram: person → system → external system, with labelled arrows. */
export function c4ContextExample(): string {
  const box = (x: number, y: number, w: number, fill: string, title: string, sub: string, dark = true) =>
    `<rect x="${x}" y="${y}" width="${w}" height="52" rx="6" fill="${fill}"/><text x="${x + w / 2}" y="${y + 22}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${dark ? '#FFFFFF' : '#0B1220'}">${title}</text><text x="${x + w / 2}" y="${y + 38}" text-anchor="middle" font-size="9.5" fill="${dark ? '#FFFFFF' : '#0B1220'}">${sub}</text>`
  const arrow = (x1: number, y1: number, x2: number, y2: number, label: string, ly: number) =>
    `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#5F6B7D" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#c4a)"/><text x="${(x1 + x2) / 2}" y="${ly}" text-anchor="middle" font-size="9" fill="#5F6B7D">${label}</text>`
  return `<svg viewBox="0 0 400 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="System context example: a customer uses the ordering system, which sends email through an external email service." font-family="inherit"><defs><marker id="c4a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#5F6B7D"/></marker></defs>
<circle cx="45" cy="22" r="11" fill="${C4_COLOURS.person}"/><rect x="5" y="34" width="80" height="44" rx="10" fill="${C4_COLOURS.person}"/><text x="45" y="54" text-anchor="middle" font-size="11.5" font-weight="700" fill="#FFFFFF">Customer</text><text x="45" y="68" text-anchor="middle" font-size="9.5" fill="#FFFFFF">[Person]</text>
${box(140, 30, 120, C4_COLOURS.system, 'Ordering system', '[Software System]')}${box(300, 30, 96, C4_COLOURS.external, 'Email service', '[External system]')}
${arrow(86, 56, 138, 56, 'Places orders', 100)}${arrow(261, 56, 298, 56, 'Sends email [SMTP]', 100)}
<text x="200" y="140" text-anchor="middle" font-size="10" fill="#0B1220" font-weight="700">System Context diagram for the ordering system</text></svg>`
}

/** The eight lettered ADM phases, for the wheel. */
const PHASES = ADM_PHASES.filter((p) => p.key.length === 1).map((p) => [p.key, p.short, p.id] as const)

/**
 * Our own drawing of the ADM cycle (not The Open Group's figure): eight phases around Requirements Management,
 * with Preliminary above. The space between two <text> lines keeps the spoken name matching what's drawn. With `links`, each phase links to its card on the page (#<phase id>).
 */
export function admWheel(opts: { links?: boolean } = {}): string {
  const cx = 160
  const cy = 128
  const r = 82
  const link = (id: string, label: string, inner: string) => (opts.links ? `<a href="#${id}" aria-label="${label}">${inner}</a>` : inner)
  const nodes = PHASES.map(([k, name, id], i) => {
    const a = (-90 + i * 45) * (Math.PI / 180)
    const x = cx + r * Math.cos(a)
    const y = cy + r * Math.sin(a)
    return link(id, `Phase ${k}: ${name}`, `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="26" fill="#E0F2F7" stroke="#0E7490" stroke-width="1.3"/><text x="${x.toFixed(1)}" y="${(y - 2).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="700" fill="#0E7490">${k}</text> <text x="${x.toFixed(1)}" y="${(y + 11).toFixed(1)}" text-anchor="middle" font-size="6.8" fill="#0B1220">${name}</text>`)
  }).join('')
  const arc = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#9BB8C4" stroke-width="1.2" stroke-dasharray="3 4"/>`
  const spokes = PHASES.map((_, i) => {
    const a = (-90 + i * 45) * (Math.PI / 180)
    return `<path d="M${(cx + 34 * Math.cos(a)).toFixed(1)} ${(cy + 34 * Math.sin(a)).toFixed(1)}L${(cx + 57 * Math.cos(a)).toFixed(1)} ${(cy + 57 * Math.sin(a)).toFixed(1)}" stroke="#9BB8C4" stroke-width="1"/>`
  }).join('')
  const centre = link('requirements', 'Requirements Management', `<circle cx="${cx}" cy="${cy}" r="32" fill="#FFFFFF" stroke="#0E7490" stroke-width="1.3"/><text x="${cx}" y="${cy - 3}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#0B1220">Requirements</text> <text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#0B1220">management</text>`)
  const prelim = link('preliminary', 'Preliminary phase', `<rect x="${cx - 46}" y="2" width="92" height="18" rx="9" fill="#F6F8FB" stroke="#5F6B7D"/><text x="${cx}" y="15" text-anchor="middle" font-size="9" fill="#0B1220">Preliminary</text>`) + `<path d="M${cx} 20V${cy - r - 25}" stroke="#5F6B7D" stroke-width="1"/>`
  return `<svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" role="${opts.links ? 'group' : 'img'}" aria-label="The ADM cycle: Preliminary, then phases A to H in a loop around Requirements Management." font-family="inherit">${prelim}${arc}${spokes}${centre}${nodes}</svg>`
}

/* ---- ArchiMate 4 (from the shared notation catalogue, so the sheet and the converter list the same elements) ---- */


/** Definitions in our own words for the ArchiMate 4 generic elements, which have no 3.2 entry. */
const GENERIC_DEFS: Record<string, string> = {
  role: 'A responsibility that any person, team, system or device can be assigned to, in any domain.',
  collaboration: 'Two or more active structure elements working together, from any domain (people with systems, for example).',
  process: 'A sequence of behaviour that achieves a result. What used to be a business, application or technology process.',
  function: 'Behaviour grouped by skill, resource or purpose, with no set order. Replaces the per-layer functions.',
  event: 'Something that happens and can trigger or interrupt behaviour. Replaces the per-layer events, including Implementation Event.',
  service: 'Behaviour offered to others through a defined interface. Replaces business, application and technology services.',
}

const DOMAIN_FILL: Record<Domain, string> = {
  common: '#FFFFFF', strategy: LAYER_INFO.strategy.colour, business: LAYER_INFO.business.colour, application: LAYER_INFO.application.colour,
  technology: LAYER_INFO.technology.colour, physical: LAYER_INFO.physical.colour, motivation: LAYER_INFO.motivation.colour,
  implementation: LAYER_INFO.implementation.colour, other: '#FFFFFF',
}

/** Box form of an ArchiMate 4 element: domain colour, shape by aspect, corner icon from the shared glyphs. */
export function archi4Box(e: NotationElement): string {
  const fill = DOMAIN_FILL[e.domain['4'] ?? 'common']
  const stroke = '#6B6B6B'
  if (e.key === 'grouping') return `<svg viewBox="0 0 44 28" width="44" height="28" aria-hidden="true"><path d="M1 7V27H43V7H20V1H1Z" fill="none" stroke="${INK}" stroke-width="1" stroke-dasharray="4 3"/></svg>`
  const shape =
    e.aspect === 'behaviour' ? `<rect x="1" y="1" width="42" height="26" rx="7" fill="${fill}" stroke="${stroke}"/>`
    : e.aspect === 'motivation' ? `<path d="M6 1H38L43 6V22L38 27H6L1 22V6Z" fill="${fill}" stroke="${stroke}"/>`
    : `<rect x="1" y="1" width="42" height="26" fill="${fill}" stroke="${stroke}"/>`
  return `<svg viewBox="0 0 44 28" width="44" height="28" aria-hidden="true">${shape}${icon(e.glyph, 25, 3, fill)}</svg>`
}

/** ArchiMate 4 elements in one or more domains, as sheet symbols. */
export const archi4Items = (...domains: Domain[]) =>
  elementsFor('4')
    .filter((e) => domains.includes(e.domain['4']!))
    .map((e) => ({ label: e.label, svg: archi4Box(e), desc: GENERIC_DEFS[e.key] ?? ARCHI_ELEMENTS.find((x) => x.id === e.key)?.definition }))
