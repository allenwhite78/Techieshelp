import type { Scene } from '../types'

/**
 * No. 175 (handoff part 2 §3.11, no. 166): active-passive and active-active multi-region. One global traffic
 * manager, two regions with an app and a database; a regional failure in each design. Names are fictional.
 */
const B = { w: 190, h: 80 }
export const activeActiveVsPassive: Scene = {
  slug: 'active-active-vs-passive',
  title: 'Active-active vs active-passive multi-region',
  summary: 'Two ways to run an app across regions: a warm standby that takes over after a failure, or both regions serving at once. See how each handles a regional outage, and what it costs in data loss, time and money.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'ga', kind: 'archimate:grouping', label: 'Region A: UK South', x: 60, y: 250, w: 440, h: 340 },
    { id: 'gb', kind: 'archimate:grouping', label: 'Region B: UK West', x: 700, y: 250, w: 440, h: 340 },
  ],
  nodes: [
    { id: 'users', kind: 'archimate:business-actor', label: 'Customers', x: 505, y: 20, ...B },
    { id: 'gtm', kind: 'archimate:technology-service', label: 'Global traffic manager', sublabel: 'DNS or global load balancer', x: 480, y: 140, w: 240, h: 80 },
    { id: 'appA', kind: 'archimate:node', label: 'App tier', sublabel: '6 instances', x: 185, y: 300, ...B },
    { id: 'dbA', kind: 'archimate:system-software', label: 'Database', sublabel: 'primary', x: 185, y: 470, ...B },
    { id: 'appB', kind: 'archimate:node', label: 'App tier', sublabel: '2 instances, warm', x: 825, y: 300, ...B },
    { id: 'dbB', kind: 'archimate:system-software', label: 'Database', sublabel: 'replica, read-only', x: 825, y: 470, ...B },
  ],
  edges: [
    { id: 'u-g', from: 'users', to: 'gtm', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'g-a', from: 'gtm', to: 'appA', kind: 'archimate:flow', fromSide: 'left', toSide: 'top', route: [[280, 180]] },
    { id: 'g-b', from: 'gtm', to: 'appB', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', route: [[920, 180]], hidden: true },
    { id: 'a-db', from: 'appA', to: 'dbA', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'b-db', from: 'appB', to: 'dbB', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'rep', from: 'dbA', to: 'dbB', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'async replication' },
  ],
  steps: [
    {
      id: 'ap', title: 'Active-passive',
      caption: 'All traffic goes to Region A. Region B is a warm standby: a small app tier and a database replica kept up to date by asynchronous replication, a few seconds behind.',
      actions: [{ do: 'packet', edge: 'u-g', label: 'requests' }, { do: 'packet', edge: 'g-a', at: 500 }, { do: 'packet', edge: 'rep', label: 'changes', at: 900 }, { do: 'badge', target: 'appB', text: 'Standby', tone: 'warn' }],
    },
    {
      id: 'fail', title: 'Region A fails',
      caption: 'A regional outage takes Region A down. Health probes from the traffic manager start failing. Nothing moves until failover is triggered, automatically or by a person following a runbook.',
      actions: [{ do: 'badge', target: 'appA', text: 'Down', tone: 'fail' }, { do: 'badge', target: 'dbA', text: 'Down', tone: 'fail', at: 300 }, { do: 'badge', target: 'gtm', text: 'Probes failing', tone: 'warn', at: 700 }],
    },
    {
      id: 'failover', title: 'Fail over',
      caption: 'The replica is promoted to primary, Region B scales out, and DNS or the load balancer moves traffic. Recovery time is minutes, and changes not yet replicated are lost: that lag is your RPO.',
      actions: [{ do: 'show', target: 'g-b' }, { do: 'morph', target: 'dbB', to: { sublabel: 'promoted to primary' } }, { do: 'morph', target: 'appB', to: { sublabel: 'scaled to 6' }, at: 400 }, { do: 'packet', edge: 'g-b', at: 900 }, { do: 'badge', target: 'dbB', text: 'RPO: seconds of data', tone: 'warn', at: 1200 }],
    },
    {
      id: 'aa', title: 'Active-active',
      caption: 'In active-active both regions serve customers all the time, each sized to carry the full load alone. The traffic manager spreads users by latency or weight.',
      actions: [{ do: 'morph', target: 'appA', to: { sublabel: '6 instances' } }, { do: 'morph', target: 'appB', to: { sublabel: '6 instances' } }, { do: 'morph', target: 'dbA', to: { sublabel: 'writable' } }, { do: 'morph', target: 'dbB', to: { sublabel: 'writable' } }, { do: 'packet', edge: 'g-a', at: 500 }, { do: 'packet', edge: 'g-b', at: 500 }],
    },
    {
      id: 'data', title: 'The hard part is data',
      caption: 'Both regions accept writes, so the database must replicate both ways and resolve conflicts, or partition data so each record has one home region. This is where active-active gets complex.',
      actions: [{ do: 'packet', edge: 'rep', label: 'changes' }, { do: 'packet', edge: 'rep', label: 'changes', reverse: true, at: 600 }, { do: 'badge', target: 'dbB', text: 'Conflicts to resolve', tone: 'warn', at: 1000 }],
    },
    {
      id: 'aafail', title: 'A region fails, users barely notice',
      caption: 'When Region A fails, the traffic manager simply stops sending users there. Region B already has the capacity, so recovery takes as long as the health probes, and only in-flight requests are lost.',
      actions: [{ do: 'badge', target: 'appA', text: 'Down', tone: 'fail' }, { do: 'packet', edge: 'g-b', count: 3, at: 400 }, { do: 'badge', target: 'appB', text: 'Serving everyone', tone: 'ok', at: 900 }],
    },
    {
      id: 'choose', title: 'Choosing',
      caption: 'Active-passive is cheaper and simpler, with minutes of downtime and some data loss. Active-active roughly doubles running cost and design effort to get near-zero downtime. Let the RTO and RPO decide.',
      actions: [{ do: 'highlight', target: ['gtm', 'dbA', 'dbB'], colour: 'cyan' }],
    },
  ],
  transcript: 'Multi-region patterns as described in the AWS whitepaper “Disaster Recovery of Workloads on AWS” (backup and restore, pilot light, warm standby, multi-site active-active) and Microsoft’s Azure Well-Architected guidance on multi-region design, explained in our own words. Region names and instance counts are illustrative.',
  related: { tools: ['ha-dr-planner', 'sla-downtime-calculator', 'load-balancer-health-check-planner'], articles: ['rpo-rto-disaster-recovery-strategy', 'sla-uptime-downtime-composite-sla'], walkthroughs: ['dr-failover-failback', 'database-replication-failover', 'aws-route53-routing-policies'] },
}
