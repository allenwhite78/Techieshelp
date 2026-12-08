import type { Scene } from '../types'

/**
 * No. 145 (handoff part 2 §3.9): database replication and failover: a primary streaming its write-ahead log to a
 * synchronous and an asynchronous replica, read scaling, a primary failure, promotion, fencing the old primary, and
 * clients following the new primary. RPO and RTO explained. ArchiMate Nodes and System Software; fictional.
 */
const N = { w: 250, h: 80 }
export const databaseReplicationFailover: Scene = {
  slug: 'database-replication-failover',
  title: 'Database replication and failover',
  summary: 'How a primary database keeps replicas up to date, what synchronous and asynchronous replication cost and protect, and what happens step by step when the primary fails: detection, promotion, fencing and reconnection.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'app', kind: 'archimate:application-component', label: 'Order app', x: 20, y: 250, w: 220, h: 80 },
    { id: 'ep', kind: 'archimate:technology-interface', label: 'Write endpoint (DNS or proxy)', x: 320, y: 250, w: 240, h: 80 },
    { id: 'p', kind: 'archimate:system-software', label: 'Primary', sublabel: 'zone A', x: 650, y: 250, ...N },
    { id: 'r1', kind: 'archimate:system-software', label: 'Replica 1 (synchronous)', sublabel: 'zone B', x: 930, y: 90, ...N, hidden: true },
    { id: 'r2', kind: 'archimate:system-software', label: 'Replica 2 (asynchronous)', sublabel: 'another region', x: 930, y: 420, ...N, hidden: true },
    { id: 'mon', kind: 'archimate:application-component', label: 'Failover manager', x: 650, y: 470, w: 250, h: 70, hidden: true },
  ],
  edges: [
    { id: 'a-ep', from: 'app', to: 'ep', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'ep-p', from: 'ep', to: 'p', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'wal1', from: 'p', to: 'r1', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', text: 'WAL (wait for ack)', hidden: true },
    { id: 'wal2', from: 'p', to: 'r2', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', offset: [60, 0], text: 'WAL (no wait)', hidden: true },
    { id: 'ep-r1', from: 'ep', to: 'r1', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', offset: [0, -20], hidden: true },
    { id: 'mon-p', from: 'mon', to: 'p', kind: 'archimate:association', fromSide: 'top', toSide: 'bottom', offset: [-40, -40], route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'single', title: 'One database, one risk',
      caption: 'The order app writes to a single primary database. If that server, its disk or its zone fails, orders stop until it is repaired or restored from backup, which can take hours.',
      actions: [{ do: 'packet', edge: 'a-ep', label: 'INSERT order' }, { do: 'packet', edge: 'ep-p', at: 900 }],
    },
    {
      id: 'replicate', title: 'Replicas follow the log',
      caption: 'The primary records every change in its write-ahead log and streams it to replicas, which replay it to stay in step. Each replica is a full copy, ideally in a different zone or region.',
      actions: [{ do: 'show', target: ['r1', 'r2'] }, { do: 'draw', edge: 'wal1', at: 300 }, { do: 'draw', edge: 'wal2', at: 300 }, { do: 'packet', edge: 'wal1', label: 'changes', at: 800 }, { do: 'packet', edge: 'wal2', label: 'changes', at: 800 }],
    },
    {
      id: 'sync', title: 'Synchronous or asynchronous',
      caption: 'With synchronous replication the primary waits for replica 1 to confirm each write: no committed data is lost if the primary dies, but every write is a little slower. Asynchronous replication doesn’t wait, so the distant replica can lag.',
      actions: [{ do: 'badge', target: 'r1', text: 'Lag: 0', tone: 'ok', sticky: true }, { do: 'badge', target: 'r2', text: 'Lag: 2 s', tone: 'warn', sticky: true, at: 400 }],
    },
    {
      id: 'reads', title: 'Replicas can serve reads',
      caption: 'Reports and read-heavy pages can query a replica, taking load off the primary. Reads from an asynchronous replica may be slightly stale, so send reads that must see the latest write to the primary.',
      actions: [{ do: 'draw', edge: 'ep-r1' }, { do: 'packet', edge: 'ep-r1', label: 'report query', colour: 'violet', at: 400 }],
    },
    {
      id: 'fail', title: 'The primary fails',
      caption: 'Zone A loses power. A failover manager, or the managed database service, notices the primary has stopped answering health checks and waits long enough to be sure it isn’t a brief glitch.',
      actions: [{ do: 'show', target: 'mon' }, { do: 'draw', edge: 'mon-p', at: 300 }, { do: 'highlight', target: 'p', colour: 'rose', pulse: true, at: 600 }, { do: 'badge', target: 'p', text: 'Down', tone: 'fail', sticky: true, at: 800 }],
    },
    {
      id: 'promote', title: 'Promote, then fence',
      caption: 'It promotes the most up-to-date replica, the synchronous one, to primary. It also fences the old primary, blocking it from taking writes if it comes back, so two primaries never accept writes at once: split brain.',
      actions: [{ do: 'morph', target: 'r1', to: { label: 'New primary' } }, { do: 'highlight', target: 'r1', colour: 'lime', pulse: true, at: 300 }, { do: 'badge', target: 'p', text: 'Fenced', tone: 'fail', at: 900 }],
    },
    {
      id: 'reconnect', title: 'Clients follow',
      caption: 'The write endpoint is updated, by DNS or a proxy, to point at the new primary. The app sees a few failed connections, retries and carries on. Apps should use the endpoint, never a server’s own address.',
      actions: [{ do: 'hide', target: ['ep-p'] }, { do: 'packet', edge: 'ep-r1', label: 'INSERT order', colour: 'lime', at: 300 }],
    },
    {
      id: 'rpo-rto', title: 'RPO and RTO',
      caption: 'Two numbers describe the result. Recovery point objective: how much data you may lose, here none, thanks to synchronous replication. Recovery time objective: how long writes are down, here the detection and promotion time.',
      actions: [{ do: 'badge', target: 'r1', text: 'RPO 0 · RTO ~30 s', tone: 'ok' }],
    },
  ],
  transcript: 'Write-ahead log streaming, synchronous and asynchronous replication, read replicas, failover, fencing and split brain, and RPO and RTO, as found in PostgreSQL, MySQL and managed cloud databases, explained in our own words. Timings are illustrative; the system is fictional.',
  related: { tools: ['database-storage-selector', 'backup-retention-calculator'], walkthroughs: ['dr-failover-failback', 'cap-theorem-partition', 'transaction-isolation-levels'] },
}
