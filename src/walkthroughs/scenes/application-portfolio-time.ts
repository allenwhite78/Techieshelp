import type { Action, Node, Scene } from '../types'

/**
 * No. 61 (handoff part 2 §3.2): application portfolio rationalisation with TIME (Tolerate, Invest, Migrate,
 * Eliminate), the quadrant model popularised by Gartner: business value against technical fit. ArchiMate Application
 * Components are scored and moved into their quadrant. The portfolio and scores are fictional.
 */
type App = { id: string; label: string; to: [number, number] }
const APPS: App[] = [
  { id: 'crm', label: 'CRM (SaaS)', to: [800, 90] },
  { id: 'dw', label: 'Data warehouse', to: [990, 200] },
  { id: 'orders', label: 'Order system (mainframe)', to: [360, 90] },
  { id: 'wms', label: 'Warehouse system', to: [540, 200] },
  { id: 'hr', label: 'HR self-service', to: [800, 430] },
  { id: 'intranet', label: 'Intranet', to: [990, 540] },
  { id: 'fax', label: 'Fax gateway', to: [360, 430] },
  { id: 'expenses', label: 'Old expenses app', to: [540, 540] },
]
const W = 180, H = 56
const nodes: Node[] = APPS.map((a, i) => ({ id: a.id, kind: 'archimate:application-component', label: a.label, x: 30, y: 50 + i * 78, w: W, h: H }))
const place = (ids: string[], at = 0): Action[] => ids.map((id, i) => {
  const a = APPS.find((x) => x.id === id)!
  return { do: 'move', target: id, to: { x: a.to[0], y: a.to[1] }, at: at + i * 250 }
})

export const applicationPortfolioTime: Scene = {
  slug: 'application-portfolio-time',
  title: 'Application portfolio rationalisation with TIME',
  summary: 'Sort an application portfolio with TIME: score each application on business value and technical fit, place it in Tolerate, Invest, Migrate or Eliminate, and turn the result into a plan you revisit every year.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 700 },
  groups: [
    { id: 'q-migrate', kind: 'zone', label: 'Migrate: high value, poor fit', x: 330, y: 40, w: 420, h: 300, hidden: true },
    { id: 'q-invest', kind: 'zone', label: 'Invest: high value, good fit', x: 770, y: 40, w: 410, h: 300, hidden: true },
    { id: 'q-eliminate', kind: 'zone', label: 'Eliminate: low value, poor fit', x: 330, y: 380, w: 420, h: 300, hidden: true },
    { id: 'q-tolerate', kind: 'zone', label: 'Tolerate: low value, good fit', x: 770, y: 380, w: 410, h: 300, hidden: true },
  ],
  nodes,
  edges: [],
  steps: [
    {
      id: 'inventory', title: 'Start with an inventory',
      caption: 'Most organisations run more applications than anyone can list from memory, many overlapping. Rationalisation starts with an inventory: every application, its owner, its users and its cost.',
      actions: [{ do: 'highlight', target: APPS.map((a) => a.id) }],
    },
    {
      id: 'value', title: 'Score business value',
      caption: 'First, how much does the business need it? Ask the people who use it: how critical are the processes it supports, how many people rely on it, and would anyone notice if it went?',
      actions: [
        { do: 'badge', target: 'crm', text: 'Value: high', tone: 'ok' }, { do: 'badge', target: 'orders', text: 'Value: high', tone: 'ok', at: 300 },
        { do: 'badge', target: 'fax', text: 'Value: low', tone: 'warn', at: 600 }, { do: 'badge', target: 'expenses', text: 'Value: low', tone: 'warn', at: 900 },
      ],
    },
    {
      id: 'fit', title: 'Score technical fit',
      caption: 'Second, how healthy is it technically? Consider supportability, security, integration, skills available and running cost. IT can usually score this; the business scores value.',
      actions: [{ do: 'highlight', target: ['orders', 'wms', 'fax', 'expenses'], colour: 'rose' }, { do: 'highlight', target: ['crm', 'dw', 'hr', 'intranet'], colour: 'lime', at: 600 }],
    },
    {
      id: 'quadrants', title: 'Four quadrants',
      caption: 'Plot value against fit and each application lands in one of four quadrants, each with its own action: Tolerate, Invest, Migrate or Eliminate. That gives TIME its name.',
      actions: [{ do: 'show', target: ['q-migrate', 'q-invest', 'q-eliminate', 'q-tolerate'] }],
    },
    {
      id: 'invest', title: 'Invest',
      caption: 'High value and a good fit: invest. Keep these current, extend them and use them for new needs. The SaaS CRM and the data warehouse land here.',
      actions: [...place(['crm', 'dw']), { do: 'highlight', target: 'q-invest', colour: 'lime', at: 900 }],
    },
    {
      id: 'migrate', title: 'Migrate',
      caption: 'High value but a poor fit: the business needs what it does, but not how it is built. Plan to move it to a better platform, as with the mainframe order system and the warehouse system.',
      actions: [...place(['orders', 'wms']), { do: 'highlight', target: 'q-migrate', colour: 'amber', at: 900 }],
    },
    {
      id: 'tolerate', title: 'Tolerate',
      caption: 'Low value but a good fit: it works and costs little, so leave it alone. Don’t spend on it beyond keeping it running and secure.',
      actions: [...place(['hr', 'intranet']), { do: 'highlight', target: 'q-tolerate', colour: 'cyan', at: 900 }],
    },
    {
      id: 'eliminate', title: 'Eliminate',
      caption: 'Low value and a poor fit: retire it, moving any users or data first. The fax gateway is barely used, and the old expenses app duplicates the HR suite. Each retirement saves licences, support and risk.',
      actions: [...place(['fax', 'expenses']), { do: 'highlight', target: 'q-eliminate', colour: 'rose', at: 900 }],
    },
    {
      id: 'plan', title: 'From quadrants to a plan',
      caption: 'The quadrants become work: migration and retirement projects, investment plans and a freeze on tolerated systems. Revisit the scores every year, because value and fit both change.',
      actions: [{ do: 'highlight', target: ['orders', 'wms', 'fax', 'expenses'], colour: 'amber', pulse: true }],
    },
  ],
  transcript: 'TIME (Tolerate, Invest, Migrate, Eliminate) is an application portfolio model popularised by Gartner. This walkthrough explains it in our own words; the applications and scores are fictional.',
  related: { tools: ['tech-debt-register', 'migration-wave-planner'], walkthroughs: ['capability-to-application-map', 'gap-analysis', 'strangler-fig-migration'] },
}
