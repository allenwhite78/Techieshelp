import type { Scene } from '../types'

/**
 * No. 107 (handoff part 2 §3.6): Oracle Autonomous Database (Serverless): provisioning by workload type with ECPUs
 * and storage, private endpoint access, compute auto scaling, automatic patching and backups, Autonomous Data Guard
 * with a local standby that takes over automatically and a cross-region standby that an admin switches to. ArchiMate
 * (no vendor icons); names are fictional.
 */
export const ociAutonomousDatabase: Scene = {
  slug: 'oci-autonomous-database',
  title: 'Autonomous Database: provisioning, scaling and Data Guard',
  summary: 'How Oracle Autonomous Database runs itself: choosing a workload type and size, private access, compute auto scaling under load, automatic patching and backups, and Autonomous Data Guard standbys in another availability domain and region.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 660 },
  groups: [
    { id: 'r1', kind: 'archimate:grouping', label: 'uk-london-1', x: 300, y: 20, w: 560, h: 620 },
    { id: 'r2', kind: 'archimate:grouping', label: 'uk-cardiff-1', x: 900, y: 20, w: 280, h: 620, hidden: true },
  ],
  nodes: [
    { id: 'app', kind: 'archimate:application-component', label: 'Payroll app', x: 20, y: 270, w: 220, h: 90 },
    { id: 'adb', kind: 'archimate:system-software', label: 'Autonomous Database: payroll', sublabel: 'Transaction Processing, 4 ECPUs', x: 340, y: 260, w: 260, h: 110 },
    { id: 'pe', kind: 'archimate:technology-interface', label: 'Private endpoint in the app VCN', x: 340, y: 80, w: 260, h: 80, hidden: true },
    { id: 'ops', kind: 'archimate:technology-service', label: 'Oracle-run patching and backups', x: 340, y: 470, w: 260, h: 90, hidden: true },
    { id: 'sb1', kind: 'archimate:system-software', label: 'Local standby', sublabel: 'another availability domain', x: 640, y: 260, w: 200, h: 110, hidden: true },
    { id: 'sb2', kind: 'archimate:system-software', label: 'Cross-region standby', x: 940, y: 260, w: 210, h: 110, hidden: true },
  ],
  edges: [
    { id: 'a-pe', from: 'app', to: 'pe', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', hidden: true },
    { id: 'pe-db', from: 'pe', to: 'adb', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'a-db', from: 'app', to: 'adb', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'SQL over TLS' },
    { id: 'ops-db', from: 'ops', to: 'adb', kind: 'archimate:serving', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'db-s1', from: 'adb', to: 'sb1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'redo', hidden: true },
    { id: 'db-s2', from: 'adb', to: 'sb2', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'bottom', route: [[470, 610], [1045, 610]], text: 'redo, cross-region', hidden: true },
  ],
  steps: [
    {
      id: 'provision', title: 'Pick a workload, not a server',
      caption: 'You create an Autonomous Database by choosing a workload type, such as Transaction Processing or Data Warehouse, plus compute in ECPUs and storage. Oracle builds and tunes the database for that workload.',
      actions: [{ do: 'highlight', target: 'adb', colour: 'violet', pulse: true }],
    },
    {
      id: 'private', title: 'Private access',
      caption: 'Instead of a public endpoint, the database can have a private endpoint in a VCN subnet, with network security groups controlling which apps can connect. Connections are always encrypted.',
      actions: [{ do: 'show', target: 'pe' }, { do: 'draw', edge: 'a-pe', at: 300 }, { do: 'draw', edge: 'pe-db', at: 500 }, { do: 'packet', edge: 'a-pe', label: 'connect', at: 700 }, { do: 'packet', edge: 'pe-db', at: 1300 }],
    },
    {
      id: 'scale', title: 'Auto scaling under load',
      caption: 'Month-end payroll runs hit the database hard. With compute auto scaling on, it can use up to three times its base ECPUs while demand lasts, billed for what it uses, then drops back.',
      actions: [{ do: 'packet', edge: 'a-db', label: 'heavy queries', count: 3 }, { do: 'morph', target: 'adb', to: { sublabel: 'scaling up to 12 ECPUs' }, at: 900 }],
    },
    {
      id: 'ops', title: 'Patching and backups run themselves',
      caption: 'Oracle applies patches on a schedule and takes automatic backups kept for a retention period you set, without DBA effort. You still own the data model, the SQL and access control.',
      actions: [{ do: 'show', target: 'ops' }, { do: 'draw', edge: 'ops-db', at: 300 }, { do: 'packet', edge: 'ops-db', label: 'patch, back up', colour: 'violet', at: 600 }],
    },
    {
      id: 'local', title: 'A local standby',
      caption: 'Autonomous Data Guard adds a standby database that receives the primary’s changes. A local standby, in another availability domain or fault domain, takes over automatically if the primary fails.',
      actions: [{ do: 'show', target: 'sb1' }, { do: 'draw', edge: 'db-s1', at: 300 }, { do: 'packet', edge: 'db-s1', label: 'changes', colour: 'violet', at: 600 }],
    },
    {
      id: 'failover', title: 'Automatic failover',
      caption: 'When the primary becomes unavailable, the local standby becomes the primary. The connection details stay the same, so apps reconnect without configuration changes.',
      actions: [{ do: 'badge', target: 'adb', text: 'Unavailable', tone: 'fail' }, { do: 'morph', target: 'sb1', to: { label: 'New primary' }, at: 800 }, { do: 'badge', target: 'sb1', text: 'Took over', tone: 'ok', at: 1300 }],
    },
    {
      id: 'region', title: 'A standby in another region',
      caption: 'A cross-region standby protects against losing the whole region. An administrator switches over to it, for a planned move, or fails over to it if the primary region is lost.',
      actions: [{ do: 'show', target: ['r2', 'sb2'] }, { do: 'draw', edge: 'db-s2', at: 300 }, { do: 'packet', edge: 'db-s2', label: 'changes', colour: 'violet', at: 600 }],
    },
  ],
  transcript: 'Oracle Autonomous Database Serverless as documented by Oracle: workload types, ECPU compute and storage, private endpoints with network security groups, compute auto scaling up to three times the base ECPU count, automatic patching and backups, and Autonomous Data Guard with an automatic-failover local standby and an administrator-initiated cross-region standby. Drawn in ArchiMate rather than vendor icons; the payroll database is fictional.',
  related: { tools: ['database-storage-selector', 'ha-dr-planner'], articles: ['rpo-rto-disaster-recovery-strategy', 'choosing-database-sql-nosql-time-series'], walkthroughs: ['database-replication-failover', 'aws-rds-multi-az-failover', 'oci-vcn-packet-path'] },
}
