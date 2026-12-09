import type { Scene } from '../types'

/**
 * No. 81 (handoff part 2 §3.3): Amazon RDS Multi-AZ failover, then Amazon Aurora and Aurora Global Database. A
 * synchronous standby in a second Availability Zone, the endpoint's DNS moving on failover (typically 60–120 seconds
 * for RDS), readable standbys in Multi-AZ DB clusters, Aurora's shared storage, and a secondary Region with
 * storage-level replication. Official AWS Architecture Icons; names are fictional.
 */
const N = { w: 160, h: 110 }
export const awsRdsMultiAzFailover: Scene = {
  slug: 'aws-rds-multi-az-failover',
  title: 'RDS Multi-AZ failover and Aurora Global Database',
  summary: 'What happens when a database’s Availability Zone fails: Amazon RDS Multi-AZ’s synchronous standby and automatic failover, why apps must reconnect, how Aurora differs, and Aurora Global Database for a second Region.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1200, h: 700 },
  groups: [
    { id: 'r1', kind: 'aws:grp-region', label: 'eu-west-2 (primary Region)', x: 20, y: 20, w: 720, h: 660 },
    { id: 'aza', kind: 'aws:az', label: 'Availability Zone a', x: 50, y: 230, w: 320, h: 300 },
    { id: 'azb', kind: 'aws:az', label: 'Availability Zone b', x: 400, y: 230, w: 320, h: 300 },
    { id: 'r2', kind: 'aws:grp-region', label: 'eu-central-1 (secondary Region)', x: 800, y: 20, w: 380, h: 660, hidden: true },
  ],
  nodes: [
    { id: 'app', kind: 'aws:ec2', label: 'Orders app', sublabel: 'connects to the endpoint name', x: 290, y: 60, w: 180, h: 110 },
    { id: 'p', kind: 'aws:rds', label: 'Primary', x: 130, y: 320, ...N },
    { id: 's', kind: 'aws:rds', label: 'Standby', sublabel: 'not readable', x: 480, y: 320, ...N },
    { id: 'ap', kind: 'aws:aurora', label: 'Aurora writer', x: 130, y: 320, ...N, hidden: true },
    { id: 'as', kind: 'aws:aurora', label: 'Aurora replica', sublabel: 'readable', x: 480, y: 320, ...N, hidden: true },
    { id: 'g', kind: 'aws:aurora', label: 'Secondary cluster', sublabel: 'read-only', x: 910, y: 320, ...N, hidden: true },
  ],
  edges: [
    { id: 'a-p', from: 'app', to: 'p', kind: 'net:flow', fromSide: 'left', toSide: 'top' },
    { id: 'p-s', from: 'p', to: 's', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'synchronous' },
    { id: 'a-s', from: 'app', to: 's', kind: 'net:flow', fromSide: 'right', toSide: 'top', hidden: true },
    { id: 'a-ap', from: 'app', to: 'ap', kind: 'net:flow', fromSide: 'left', toSide: 'top', hidden: true },
    { id: 'ap-as', from: 'ap', to: 'as', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight', text: 'shared storage', hidden: true },
    { id: 'ap-g', from: 'ap', to: 'g', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[210, 610], [990, 610]], text: 'storage-level replication', hidden: true },
  ],
  steps: [
    {
      id: 'multi-az', title: 'A standby in another zone',
      caption: 'An RDS Multi-AZ instance keeps a standby copy in a second Availability Zone. Every write is copied synchronously, so a transaction only commits once it is stored in both zones.',
      actions: [{ do: 'packet', edge: 'a-p', label: 'INSERT order' }, { do: 'packet', edge: 'p-s', label: 'same write', colour: 'violet', at: 900 }, { do: 'packet', edge: 'a-p', label: 'committed', reverse: true, colour: 'lime', at: 1800 }],
    },
    {
      id: 'endpoint', title: 'Apps use the endpoint name',
      caption: 'The app connects to the instance’s endpoint, a DNS name, never to an IP address. The name points at whichever copy is currently the primary.',
      actions: [{ do: 'badge', target: 'app', text: 'orders.…rds.amazonaws.com' }],
    },
    {
      id: 'outage', title: 'Zone a goes down',
      caption: 'A power failure takes out Availability Zone a. The primary stops responding, and the app’s queries start to time out.',
      actions: [{ do: 'highlight', target: 'aza', colour: 'rose' }, { do: 'badge', target: 'p', text: 'Unreachable', tone: 'fail', at: 500 }, { do: 'packet', edge: 'a-p', label: 'timeout', colour: 'rose', at: 900 }],
    },
    {
      id: 'failover', title: 'Automatic failover',
      caption: 'RDS detects the failure, promotes the standby and points the endpoint’s DNS at it. AWS says this typically takes 60–120 seconds. Apps must reconnect and not cache the old address.',
      actions: [{ do: 'morph', target: 's', to: { label: 'New primary', sublabel: 'promoted' } }, { do: 'hide', target: 'a-p', at: 300 }, { do: 'draw', edge: 'a-s', at: 600 }, { do: 'packet', edge: 'a-s', label: 'reconnect', colour: 'lime', at: 900 }],
    },
    {
      id: 'readable', title: 'Standbys that can be read',
      caption: 'In this Multi-AZ instance setup the standby can’t serve reads. A Multi-AZ DB cluster has two readable standbys instead, and read replicas add read capacity in any setup.',
      actions: [{ do: 'badge', target: 's', text: 'Writes and reads now', tone: 'ok' }],
    },
    {
      id: 'aurora', title: 'Aurora shares one storage volume',
      caption: 'Amazon Aurora separates compute from storage: one cluster volume keeps six copies of the data across three Availability Zones. Replicas read the same volume, and failover promotes one of them to writer.',
      actions: [{ do: 'hide', target: ['p', 's', 'p-s', 'a-s'] }, { do: 'show', target: ['ap', 'as'], at: 300 }, { do: 'draw', edge: 'a-ap', at: 600 }, { do: 'draw', edge: 'ap-as', at: 600 }, { do: 'highlight', target: ['aza', 'azb'], colour: 'cyan', at: 900 }],
    },
    {
      id: 'global', title: 'Aurora Global Database',
      caption: 'Aurora Global Database adds clusters in other Regions. The storage layer replicates changes, typically with under a second of lag, and the secondary cluster serves local reads.',
      actions: [{ do: 'show', target: ['r2', 'g'] }, { do: 'draw', edge: 'ap-g', at: 400 }, { do: 'packet', edge: 'ap-g', label: 'changes', colour: 'violet', at: 700 }],
    },
    {
      id: 'region', title: 'If the whole Region fails',
      caption: 'If eu-west-2 is lost, the secondary cluster can be promoted to take writes, losing at most the last moments of changes. Planned switchovers move the writer with no data loss.',
      actions: [{ do: 'highlight', target: 'r1', colour: 'rose' }, { do: 'morph', target: 'g', to: { label: 'Promoted writer', sublabel: 'read-write' }, at: 600 }, { do: 'badge', target: 'g', text: 'Now the primary', tone: 'ok', at: 1100 }],
    },
  ],
  transcript: 'Amazon RDS Multi-AZ deployments (synchronous standby, automatic failover typically completing in 60–120 seconds, DNS endpoint update), Multi-AZ DB clusters with readable standbys, Amazon Aurora’s cluster volume (six copies across three Availability Zones) and Aurora Global Database (storage-based cross-Region replication, typically under a second, with switchover and failover), as documented by AWS. Explained in our own words with official AWS Architecture Icons; names are fictional.',
  related: { tools: ['ha-dr-planner', 'database-storage-selector', 'sla-downtime-calculator'], articles: ['rpo-rto-disaster-recovery-strategy', 'choosing-database-sql-nosql-time-series'], walkthroughs: ['database-replication-failover', 'cap-theorem-partition', 'active-active-vs-passive'] },
}
