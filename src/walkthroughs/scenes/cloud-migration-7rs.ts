import type { Action, Scene } from '../types'

/**
 * No. 70 (handoff part 2 §3.2): the 7 Rs of cloud migration as AWS names them (retire, retain, rehost, relocate,
 * repurchase, replatform, refactor), each applied to the same on-premises application so the differences are easy
 * to compare. ArchiMate Nodes, System Software and Application Components; the application is fictional.
 */
const reset: Action[] = [{ do: 'hide', target: ['tgt-app', 'tgt-db', 'e-app', 'e-db'] }]
const to = (app: string, db: string | null, at = 300): Action[] => [
  { do: 'morph', target: 'tgt-app', to: { label: app }, at: at - 200 },
  ...(db ? [{ do: 'morph' as const, target: 'tgt-db', to: { label: db }, at: at - 200 }] : []),
  { do: 'show', target: db ? ['tgt-app', 'tgt-db'] : ['tgt-app'], at },
  { do: 'draw', edge: 'e-app', at: at + 200 },
  ...(db ? [{ do: 'draw' as const, edge: 'e-db', at: at + 200 }] : []),
  { do: 'packet', edge: 'e-app', label: 'migrate', at: at + 800 },
]
export const cloudMigration7rs: Scene = {
  slug: 'cloud-migration-7rs',
  title: 'Cloud migration strategies: the 7 Rs',
  summary: 'The seven ways to move an application to the cloud, as AWS names them: retire, retain, rehost, relocate, repurchase, replatform and refactor, each applied to the same on-premises order system, with the effort and benefit of each.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 560 },
  groups: [
    { id: 'g-dc', kind: 'zone', label: 'On-premises data centre', x: 20, y: 30, w: 420, h: 480 },
    { id: 'g-cloud', kind: 'zone', label: 'Cloud', x: 700, y: 30, w: 480, h: 480 },
  ],
  nodes: [
    { id: 'src-app', kind: 'archimate:node', label: 'Order system on a VMware VM', x: 60, y: 150, w: 340, h: 80 },
    { id: 'src-db', kind: 'archimate:system-software', label: 'SQL Server on a VM', x: 60, y: 330, w: 340, h: 80 },
    { id: 'tgt-app', kind: 'archimate:node', label: 'Target', x: 760, y: 150, w: 360, h: 80, hidden: true },
    { id: 'tgt-db', kind: 'archimate:system-software', label: 'Target database', x: 760, y: 330, w: 360, h: 80, hidden: true },
  ],
  edges: [
    { id: 'e-app', from: 'src-app', to: 'tgt-app', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-db', from: 'src-db', to: 'tgt-db', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'intro', title: 'Seven ways to move',
      caption: 'Every application in a migration gets one of seven treatments, which AWS calls the 7 Rs. Watch each one applied to the same order system: an application on a VMware virtual machine with a SQL Server database.',
      actions: [{ do: 'highlight', target: ['src-app', 'src-db'] }],
    },
    {
      id: 'retire', title: '1. Retire',
      caption: 'Retire: switch it off. Portfolio reviews often find applications nobody needs any more. If the order system had been replaced already, the cheapest migration would be none at all.',
      actions: [...reset, { do: 'badge', target: 'src-app', text: 'Switched off', tone: 'fail' }, { do: 'highlight', target: ['src-app', 'src-db'], colour: 'rose' }],
    },
    {
      id: 'retain', title: '2. Retain',
      caption: 'Retain: keep it where it is for now, perhaps because it was upgraded recently, has a hard dependency or isn’t worth moving yet. Revisit it later.',
      actions: [...reset, { do: 'badge', target: 'src-app', text: 'Stays for now', tone: 'warn' }, { do: 'highlight', target: 'g-dc', colour: 'amber' }],
    },
    {
      id: 'rehost', title: '3. Rehost',
      caption: 'Rehost, or lift and shift: copy the VM to a cloud VM, such as Amazon EC2 or Azure Virtual Machines, with no changes. Quick and low risk, but you keep the same patching and licences and gain little cloud benefit.',
      actions: [...reset, ...to('Order system on a cloud VM', 'SQL Server on a cloud VM')],
    },
    {
      id: 'relocate', title: '4. Relocate',
      caption: 'Relocate: move whole VMware environments to a VMware service in the cloud, such as VMware Cloud on AWS or Azure VMware Solution, without converting the VMs. Fast for large VMware estates.',
      actions: [...reset, ...to('Order system VM on a cloud VMware service', 'SQL Server VM, unchanged')],
    },
    {
      id: 'replatform', title: '5. Replatform',
      caption: 'Replatform, or lift, tinker and shift: make a few changes to gain a real benefit, such as moving the database to a managed service like Amazon RDS or Azure SQL Managed Instance. No more database patching or backups to run.',
      actions: [...reset, ...to('Order system on a cloud VM', 'Managed SQL Server service')],
    },
    {
      id: 'repurchase', title: '6. Repurchase',
      caption: 'Repurchase, or drop and shop: replace the application with a software-as-a-service product and migrate the data into it. The vendor runs it; you adapt your processes to the product.',
      actions: [...reset, ...to('SaaS order management product', null), { do: 'packet', edge: 'e-app', label: 'data', colour: 'violet', at: 2200 }],
    },
    {
      id: 'refactor', title: '7. Refactor',
      caption: 'Refactor, or re-architect: rebuild it for the cloud, for example as containers or serverless functions with a managed database. The most effort and risk, but the most gain in scaling, speed of change and cost.',
      actions: [...reset, ...to('Order services on containers and functions', 'Managed cloud database')],
    },
    {
      id: 'choose', title: 'One R per application',
      caption: 'Large migrations use all seven: rehost many applications to exit a data centre quickly, replatform or refactor the ones that matter most, repurchase where a good product exists, and retire the rest. Decide per application.',
      actions: [{ do: 'highlight', target: ['g-dc', 'g-cloud'], colour: 'cyan' }],
    },
  ],
  transcript: 'The 7 Rs (retire, retain, rehost, relocate, repurchase, replatform and refactor) are the migration strategies described in AWS Prescriptive Guidance, building on Gartner’s earlier 5 Rs. Product names are examples of each approach, not recommendations. The order system is fictional.',
  related: { tools: ['migration-wave-planner', 'vmware-exit-calculator', 'vm-size-converter'], walkthroughs: ['application-portfolio-time', 'strangler-fig-migration', 'cloud-landing-zones-compared'] },
}
