import type { Action, Edge, Node, Scene } from '../types'

/**
 * No. 69 (handoff part 2 §3.2): SaaS multi-tenancy models (silo, pool and bridge, terms used in the AWS SaaS Lens of
 * the Well-Architected Framework): the same three tenants served by dedicated stacks, fully shared resources, and a
 * mix. ArchiMate Business Actors, Application Components and System Software. Tenants are fictional.
 */
const T: [string, string][] = [['a', 'Contoso'], ['b', 'Fabrikam'], ['c', 'Tailspin']]
const COL = { silo: 20, pool: 415, bridge: 810 }
const small = (x0: number, i: number) => x0 + 15 + i * 120
const nodes: Node[] = []
const edges: Edge[] = []
for (const [col, x0] of Object.entries(COL)) {
  const hide = col !== 'silo'
  T.forEach(([t, name], i) => nodes.push({ id: `${col}-t${t}`, kind: 'archimate:business-actor', label: name, x: small(x0, i), y: 70, w: 110, h: 54, hidden: hide }))
  if (col === 'silo') T.forEach(([t], i) => nodes.push({ id: `silo-app${t}`, kind: 'archimate:application-component', label: 'App', x: small(x0, i), y: 220, w: 110, h: 60 }))
  else nodes.push({ id: `${col}-app`, kind: 'archimate:application-component', label: 'Shared app', x: x0 + 15, y: 220, w: 350, h: 60, hidden: true })
  if (col === 'pool') nodes.push({ id: 'pool-db', kind: 'archimate:system-software', label: 'Shared database', x: x0 + 15, y: 380, w: 350, h: 70, hidden: true })
  else T.forEach(([t], i) => nodes.push({ id: `${col}-db${t}`, kind: 'archimate:system-software', label: 'DB', x: small(x0, i), y: 380, w: 110, h: 70, hidden: hide }))
  T.forEach(([t], i) => {
    const app = col === 'silo' ? `silo-app${t}` : `${col}-app`
    edges.push({ id: `${col}-u${t}`, from: `${col}-t${t}`, to: app, kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: col === 'silo' ? 0 : [0, (i - 1) * 120], route: 'straight', hidden: hide })
    const db = col === 'pool' ? 'pool-db' : `${col}-db${t}`
    const fromApp = col === 'silo' ? `silo-app${t}` : `${col}-app`
    edges.push({ id: `${col}-x${t}`, from: fromApp, to: db, kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: col === 'bridge' ? [(i - 1) * 120, 0] : col === 'pool' ? [(i - 1) * 120, (i - 1) * 120] : 0, route: 'straight', hidden: hide })
  })
}
const showCol = (col: 'pool' | 'bridge'): Action[] => [
  { do: 'show', target: [`${col}-zone`, ...nodes.filter((n) => n.id.startsWith(`${col}-`)).map((n) => n.id)] },
  ...edges.filter((e) => e.id.startsWith(`${col}-`)).map((e, i): Action => ({ do: 'draw', edge: e.id, at: 400 + i * 80 })),
]

export const multiTenancyModels: Scene = {
  slug: 'multi-tenancy-models',
  title: 'Multi-tenancy models: silo, pool, bridge',
  summary: 'How a SaaS product can serve many customers: a dedicated stack per tenant (silo), everything shared (pool), or a mix (bridge), with the trade-offs in isolation, cost, noisy neighbours and operations, and why many products offer more than one.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'silo-zone', kind: 'zone', label: 'Silo: a stack per tenant', x: COL.silo, y: 20, w: 370, h: 470 },
    { id: 'pool-zone', kind: 'zone', label: 'Pool: everything shared', x: COL.pool, y: 20, w: 370, h: 470, hidden: true },
    { id: 'bridge-zone', kind: 'zone', label: 'Bridge: a mix', x: COL.bridge, y: 20, w: 370, h: 470, hidden: true },
  ],
  nodes,
  edges,
  steps: [
    {
      id: 'question', title: 'Many customers, one product',
      caption: 'A software-as-a-service product serves many customer organisations, called tenants. The big design question is how much of the infrastructure tenants share, because it drives isolation, cost and how you operate.',
      actions: [{ do: 'highlight', target: T.map(([t]) => `silo-t${t}`) }],
    },
    {
      id: 'silo', title: 'Silo: a dedicated stack each',
      caption: 'In the silo model each tenant gets its own application and database. Isolation is strongest, cost per tenant is easy to see, and one tenant’s load can’t affect another. But every tenant is another stack to deploy, patch and pay for.',
      actions: [{ do: 'highlight', target: T.flatMap(([t]) => [`silo-app${t}`, `silo-db${t}`]), colour: 'lime' }, ...T.map(([t], i): Action => ({ do: 'packet', edge: `silo-u${t}`, at: 600 + i * 200 }))],
    },
    {
      id: 'pool', title: 'Pool: everything shared',
      caption: 'In the pool model all tenants share the same application and database, with a tenant ID on every row. It is the cheapest to run and the easiest to update, but isolation now depends on your code, such as row-level security.',
      actions: [...showCol('pool'), { do: 'badge', target: 'pool-db', text: 'tenant_id on every row', tone: 'warn', sticky: true, at: 1200 }],
    },
    {
      id: 'noisy', title: 'The noisy neighbour',
      caption: 'Shared resources bring the noisy neighbour problem: Fabrikam runs a huge report and everyone slows down. Pooled systems need per-tenant limits, throttling and monitoring to keep it fair.',
      actions: [{ do: 'packet', edge: 'pool-ub', label: 'heavy', colour: 'rose', count: 5 }, { do: 'highlight', target: ['pool-app', 'pool-db'], colour: 'rose', pulse: true, at: 800 }, { do: 'badge', target: 'pool-ta', text: 'Slow!', tone: 'fail', at: 1600 }],
    },
    {
      id: 'bridge', title: 'Bridge: share some layers',
      caption: 'The bridge model mixes the two: here a shared application with a separate database per tenant. Data isolation is strong and backups per tenant are easy, while the application is still deployed once.',
      actions: showCol('bridge'),
    },
    {
      id: 'tiers', title: 'Different tenants, different models',
      caption: 'Many SaaS products use more than one model: pooled for standard customers, silo for premium or regulated ones who pay for dedicated resources. The tenant’s tier decides where it is placed when it signs up.',
      actions: [{ do: 'highlight', target: ['pool-zone'], colour: 'cyan' }, { do: 'highlight', target: ['silo-zone'], colour: 'violet', at: 500 }],
    },
    {
      id: 'decide', title: 'What to decide',
      caption: 'Choose per layer: compute, data, networking and identity can each be shared or not. Weigh compliance and isolation needs, cost per tenant, noisy neighbour risk, and whether onboarding, updates and metrics are automated per tenant.',
      actions: [{ do: 'highlight', target: ['silo-zone', 'pool-zone', 'bridge-zone'], colour: 'amber' }],
    },
  ],
  transcript: 'The silo, pool and bridge models are described in the AWS SaaS Lens of the AWS Well-Architected Framework and in Microsoft’s guidance on multitenant architectures. This walkthrough explains them in our own words; the tenants are fictional.',
  related: { tools: ['well-architected-checklist'], walkthroughs: ['well-architected-tradeoffs', 'cloud-resource-hierarchy', 'monolith-to-microservices'] },
}
