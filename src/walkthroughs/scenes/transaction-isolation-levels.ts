import type { Action, Node, Scene } from '../types'

/**
 * No. 148 (handoff part 2 §3.9): transaction isolation levels through the anomalies each one prevents: dirty read,
 * non-repeatable read, phantom and lost update, with two concurrent transactions on one bank account; then locking
 * versus MVCC and common defaults. SQL-standard levels; database behaviour varies. ArchiMate elements; fictional.
 */
const LV: [string, string][] = [['ru', 'Read uncommitted'], ['rc', 'Read committed'], ['rr', 'Repeatable read'], ['sz', 'Serializable']]
const nodes: Node[] = [
  { id: 't1', kind: 'archimate:application-component', label: 'Transaction 1: transfer', x: 40, y: 200, w: 260, h: 80 },
  { id: 't2', kind: 'archimate:application-component', label: 'Transaction 2: report', x: 900, y: 200, w: 260, h: 80 },
  { id: 'row', kind: 'archimate:data-object', label: 'Account 7', sublabel: 'balance £100', x: 470, y: 190, w: 260, h: 100 },
  ...LV.map(([id, label], i): Node => ({ id, kind: 'archimate:assessment', label, x: 40 + i * 290, y: 440, w: 250, h: 64 })),
]
const pk = (edge: 'w' | 'r', label: string, at: number, colour: 'cyan' | 'amber' | 'rose' | 'lime' = 'cyan', reverse = false): Action => ({ do: 'packet', edge, label, at, colour, reverse })
const prevents = (ids: string[], at = 2400): Action[] => [{ do: 'highlight', target: ids, colour: 'lime', at }]

export const transactionIsolationLevels: Scene = {
  slug: 'transaction-isolation-levels',
  title: 'Transaction isolation levels and locking',
  summary: 'What isolation levels protect against, shown with two transactions on one bank account: dirty reads, non-repeatable reads, phantoms and lost updates, which level stops each, and how databases do it with locks or snapshots.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 560 },
  nodes,
  edges: [
    { id: 'w', from: 't1', to: 'row', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'writes' },
    { id: 'r', from: 'row', to: 't2', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'reads' },
  ],
  steps: [
    {
      id: 'setup', title: 'Two transactions, one row',
      caption: 'Transaction 1 moves money out of account 7 while transaction 2 runs a report on it. Each should behave as if it were alone. Isolation levels say how close to that the database gets, trading safety for speed.',
      actions: [{ do: 'highlight', target: 'row' }],
    },
    {
      id: 'dirty', title: 'Dirty read',
      caption: 'Transaction 1 sets the balance to £50 but hasn’t committed. At read uncommitted, the report reads £50. Then transaction 1 rolls back, so the report used a value that never officially existed. Read committed and above prevent this.',
      actions: [pk('w', '£50, not committed', 0, 'amber'), pk('r', 'reads £50', 1000, 'rose'), { do: 'badge', target: 't1', text: 'ROLLBACK', tone: 'fail', at: 1800 }, ...prevents(['rc', 'rr', 'sz'])],
    },
    {
      id: 'nonrepeat', title: 'Non-repeatable read',
      caption: 'The report reads £100. Transaction 1 then commits £50, and when the report reads the same row again it gets £50: one transaction, two answers. Repeatable read and serializable prevent this.',
      actions: [pk('r', 'reads £100', 0), pk('w', '£50, committed', 900, 'amber'), pk('r', 'reads £50', 1800, 'rose'), ...prevents(['rr', 'sz'], 2600)],
    },
    {
      id: 'phantom', title: 'Phantom rows',
      caption: 'The report counts accounts over £40 and gets 3. Transaction 1 inserts a new account and commits; the same count now returns 4. Serializable prevents phantoms in every database; some, such as PostgreSQL, also prevent them at repeatable read.',
      actions: [pk('r', 'COUNT = 3', 0), pk('w', 'INSERT account 9', 900, 'amber'), pk('r', 'COUNT = 4', 1800, 'rose'), ...prevents(['sz'], 2600)],
    },
    {
      id: 'lost', title: 'Lost update',
      caption: 'Two transfers both read £100, each subtracts its amount in the application, and each writes back. The second write overwrites the first, so one transfer vanishes. Fix it with an atomic UPDATE, SELECT … FOR UPDATE, or a higher level.',
      actions: [pk('w', 'read £100, write £70', 0, 'amber'), pk('w', 'read £100, write £50', 600, 'amber'), { do: 'badge', target: 'row', text: '£50: £30 transfer lost', tone: 'fail', at: 1700 }],
    },
    {
      id: 'how', title: 'Locks or snapshots',
      caption: 'Databases enforce isolation with locks, making one transaction wait for another, or with multi-version concurrency control (MVCC), giving each transaction a consistent snapshot so readers don’t block writers.',
      actions: [{ do: 'badge', target: 'row', text: 'v1 £100 · v2 £50', tone: 'ok' }, { do: 'highlight', target: ['t1', 't2'], colour: 'cyan', at: 400 }],
    },
    {
      id: 'choose', title: 'Defaults and choices',
      caption: 'PostgreSQL and SQL Server default to read committed; MySQL’s InnoDB defaults to repeatable read. Serializable is safest but can make transactions fail with serialization errors, so applications must be ready to retry them.',
      actions: [{ do: 'highlight', target: 'rc', colour: 'violet', pulse: true }, { do: 'highlight', target: 'sz', colour: 'amber', at: 600 }],
    },
  ],
  transcript: 'Isolation levels and anomalies as defined in the SQL standard, with notes on PostgreSQL, SQL Server and MySQL InnoDB defaults and behaviour, explained in our own words. Exact behaviour varies by database and version; check its documentation. The accounts are fictional.',
  related: { tools: ['sql-formatter'], walkthroughs: ['btree-index-vs-scan', 'database-replication-failover', 'saga-pattern'] },
}
