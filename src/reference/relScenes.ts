/**
 * One tiny walkthrough per ArchiMate relationship, for the mini players on /reference/archimate. Each shows two
 * elements, draws the relationship, then (for dynamic ones) sends something along it. Uses the same engine,
 * notation and validator as every other walkthrough. Element choices follow the ArchiMate 3.2 relationship rules.
 */
import type { Action, Scene } from '../walkthroughs/types'
import { REL_EXAMPLES } from './archimate'

type Pair = { from: [string, string]; to: [string, string]; packet?: string; reverse?: boolean }
const PAIRS: Record<string, Pair> = {
  composition: { from: ['application-component', 'HR system'], to: ['application-component', 'Payroll module'] },
  aggregation: { from: ['application-collaboration', 'Shared services'], to: ['application-component', 'HR system'] },
  assignment: { from: ['business-actor', 'Service desk team'], to: ['business-process', 'Handle an incident'] },
  realization: { from: ['business-process', 'Book leave'], to: ['business-service', 'Request leave'] },
  serving: { from: ['application-service', 'Employee lookup'], to: ['business-process', 'Onboard employee'] },
  access: { from: ['business-process', 'Onboard employee'], to: ['business-object', 'Employee record'], packet: 'write' },
  influence: { from: ['driver', 'New regulation'], to: ['goal', 'Reduce data risk'] },
  association: { from: ['stakeholder', 'CISO'], to: ['driver', 'New regulation'] },
  triggering: { from: ['business-event', 'New starter confirmed'], to: ['business-process', 'Onboard employee'], packet: 'start' },
  flow: { from: ['application-component', 'HR system'], to: ['application-component', 'Payroll system'], packet: 'employee data' },
  specialization: { from: ['device', 'Laptop'], to: ['device', 'End-user device'] },
}

export const REL_SCENE_IDS = Object.keys(PAIRS)

export function relScene(id: string): Scene {
  const p = PAIRS[id]
  if (!p) throw new Error(`No mini scene for ${id}`)
  const caption = REL_EXAMPLES[id] ?? id
  const second: Action[] = p.packet ? [{ do: 'packet', edge: 'e', label: p.packet, reverse: p.reverse }] : [{ do: 'highlight', target: 'e', colour: 'cyan' }]
  return {
    slug: `rel-${id}`,
    title: `${id} relationship`,
    summary: caption,
    category: 'archimate',
    notation: 'archimate',
    canvas: { w: 430, h: 120 },
    nodes: [
      { id: 'a', kind: `archimate:${p.from[0]}`, label: p.from[1], x: 10, y: 24, w: 150, h: 72 },
      { id: 'b', kind: `archimate:${p.to[0]}`, label: p.to[1], x: 270, y: 24, w: 150, h: 72 },
    ],
    edges: [{ id: 'e', from: 'a', to: 'b', kind: `archimate:${id}`, fromSide: 'right', toSide: 'left', route: 'straight', hidden: true }],
    steps: [
      { id: 'draw', title: 'Draw', caption, actions: [{ do: 'draw', edge: 'e' }], duration: 1700 },
      { id: 'use', title: 'Use', caption, actions: second, duration: 2200 },
    ],
    related: {},
  }
}
