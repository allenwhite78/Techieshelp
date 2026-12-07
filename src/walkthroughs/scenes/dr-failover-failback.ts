import type { Scene } from '../types'

/**
 * Warm-standby disaster recovery across two regions: asynchronous database replication (RPO = replication lag),
 * health-checked global traffic manager or DNS failover (TTL affects switchover time), promotion of the replica,
 * scale-up of the standby tier, then reverse replication before a planned failback. Region names illustrative.
 */
export const drFailoverFailback: Scene = {
  slug: 'dr-failover-failback',
  title: 'Disaster recovery failover and failback',
  summary: 'How a service keeps running when a whole region fails: replication to a standby region, failing over traffic and data, and the careful way back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1200, h: 680 },
  groups: [
    { id: 'primary', kind: 'zone', label: 'Primary region', x: 620, y: 20, w: 560, h: 290 },
    { id: 'secondary', kind: 'zone', label: 'Secondary region', x: 620, y: 370, w: 560, h: 290 },
  ],
  nodes: [
    { id: 'users', kind: 'net:user', label: 'Users', x: 40, y: 288, w: 150, h: 104 },
    { id: 'gtm', kind: 'net:dns', label: 'Global traffic manager', sublabel: 'health-checked DNS', x: 310, y: 288, w: 200, h: 104 },
    { id: 'app1', kind: 'net:server', label: 'App tier', sublabel: '4 servers', x: 670, y: 110, w: 180, h: 104 },
    { id: 'db1', kind: 'net:database', label: 'Database', sublabel: 'primary (read/write)', x: 950, y: 110, w: 190, h: 104 },
    { id: 'app2', kind: 'net:server', label: 'App tier', sublabel: '1 server (warm)', x: 670, y: 466, w: 180, h: 104 },
    { id: 'db2', kind: 'net:database', label: 'Database', sublabel: 'replica (read-only)', x: 950, y: 466, w: 190, h: 104 },
  ],
  edges: [
    { id: 'u-g', from: 'users', to: 'gtm', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'g-1', from: 'gtm', to: 'app1', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [-20, 0], route: [[580, 320], [580, 162]] },
    { id: 'g-2', from: 'gtm', to: 'app2', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [20, 0], route: [[580, 360], [580, 518]] },
    { id: 'a1-d1', from: 'app1', to: 'db1', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'a2-d2', from: 'app2', to: 'db2', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'repl', from: 'db1', to: 'db2', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', offset: -30, route: 'straight', text: 'async replication' },
    { id: 'repl-back', from: 'db2', to: 'db1', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', offset: 30, route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'normal', title: 'Normal running',
      caption: 'All users are sent to the primary region. A smaller warm standby runs in a second region with a copy of the data. The business has agreed targets: lose at most a few minutes of data (RPO) and be back within an hour (RTO).',
      actions: [{ do: 'packet', edge: 'u-g', count: 3 }, { do: 'packet', edge: 'g-1', count: 3, at: 1100 }, { do: 'packet', edge: 'a1-d1', at: 2200 }],
    },
    {
      id: 'replicate', title: 'Data is copied continuously',
      caption: 'Every committed change on the primary database is shipped to the replica. It is asynchronous, so users don’t wait for the far region, but the replica is always slightly behind. That lag is your real RPO.',
      actions: [{ do: 'packet', edge: 'repl', label: 'changes', colour: 'violet', count: 3 }, { do: 'badge', target: 'db2', text: 'Lag 4 s', tone: 'ok', sticky: true, at: 1800 }],
    },
    {
      id: 'outage', title: 'The primary region fails',
      caption: 'A major outage takes down the primary region. The traffic manager’s health checks start failing, and replication stops. Any changes not yet shipped are stranded in the primary.',
      actions: [
        { do: 'badge', target: 'app1', text: 'Down', tone: 'fail', sticky: true }, { do: 'badge', target: 'db1', text: 'Down', tone: 'fail', sticky: true },
        { do: 'dim', except: ['users', 'gtm', 'app2', 'db2', 'u-g', 'g-2', 'a2-d2'], at: 400 },
        { do: 'packet', edge: 'g-1', label: 'health check', colour: 'rose', at: 600 },
      ],
    },
    {
      id: 'promote', title: 'Promote the replica',
      caption: 'Someone, or an automated runbook, declares a disaster and promotes the replica to a read/write primary. Failing over is a deliberate decision, because a brief glitch shouldn’t trigger a move that loses data.',
      actions: [{ do: 'highlight', target: 'db2', pulse: true }, { do: 'badge', target: 'db2', text: 'Promoted: read/write', tone: 'ok', sticky: true, at: 600 }],
    },
    {
      id: 'scale', title: 'Scale up the standby',
      caption: 'The warm standby has only one app server, enough to stay current but not for full load. It scales out to production size while the database is promoted.',
      actions: [{ do: 'badge', target: 'app2', text: '1 → 4 servers', tone: 'ok', sticky: true }, { do: 'highlight', target: 'app2', pulse: true }],
    },
    {
      id: 'redirect', title: 'Send users to the secondary',
      caption: 'The traffic manager now answers with the secondary region’s address. Clients follow as their cached DNS answers expire, which is why failover DNS records use short TTLs.',
      actions: [
        { do: 'badge', target: 'gtm', text: '→ secondary', tone: 'ok', sticky: true },
        { do: 'packet', edge: 'u-g', count: 3, at: 300 }, { do: 'packet', edge: 'g-2', count: 3, colour: 'lime', at: 1400 }, { do: 'packet', edge: 'a2-d2', colour: 'lime', at: 2500 },
      ],
    },
    {
      id: 'resync', title: 'Failback starts with reverse replication',
      caption: 'When the primary region returns, its database is out of date and may hold a few changes that never reached the replica. Rebuild it as a replica of the new primary and let it catch up before planning the move back.',
      actions: [
        { do: 'badge', target: 'app1', text: 'Back', tone: 'ok', sticky: true }, { do: 'badge', target: 'db1', text: 'Rebuilt as replica', tone: 'warn', sticky: true },
        { do: 'draw', edge: 'repl-back', at: 400 }, { do: 'packet', edge: 'repl-back', label: 'catch up', colour: 'violet', count: 3, at: 700 },
      ],
    },
    {
      id: 'failback', title: 'A planned failback, and practice',
      caption: 'In a quiet window, stop writes, let replication finish, promote the original primary and switch traffic back. Rehearse the whole failover and failback regularly: an untested DR plan usually fails on the day.',
      actions: [
        { do: 'badge', target: 'db1', text: 'Primary again', tone: 'ok', sticky: true }, { do: 'badge', target: 'db2', text: 'Replica', tone: 'ok', sticky: true },
        { do: 'badge', target: 'gtm', text: '→ primary', tone: 'ok', sticky: true }, { do: 'packet', edge: 'g-1', count: 3, colour: 'lime', at: 600 },
      ],
    },
  ],
  related: { tools: ['backup-retention-calculator'], articles: ['backup-storage-retention-gfs-3-2-1'], walkthroughs: ['backup-3-2-1-restore', 'autoscaling-under-load'] },
}
