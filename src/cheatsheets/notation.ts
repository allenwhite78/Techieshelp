/**
 * Small notation drawings for cheat sheets, built from the shared notation modules so symbols never drift:
 * ArchiMate icons and relationship line ends from src/apps/Archi.svg.ts, C4 colours from the walkthrough renderer.
 */
import { icon, markerDefs, REL_STYLE } from '../apps/Archi.svg'
import { ARCHI_ELEMENTS, ARCHI_RELATIONSHIPS, LAYER_INFO, type ArchiLayer } from '../reference/archimate'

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
