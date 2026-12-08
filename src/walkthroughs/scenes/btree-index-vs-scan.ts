import type { Action, Node, Scene } from '../types'

/**
 * No. 146 (handoff part 2 §3.9): one lookup done two ways: a full table scan reading every page, and a B-tree index
 * descending root → branch → leaf to one row; then range scans, the cost of indexes on writes, and why the planner
 * sometimes still scans. Numbers are illustrative orders of magnitude. ArchiMate Data Objects; the table is fictional.
 */
const PAGES = Array.from({ length: 8 }, (_, i) => i)
const nodes: Node[] = [
  { id: 'q', kind: 'archimate:application-component', label: "SELECT * FROM customers WHERE email = 'ana@example.com'", x: 20, y: 20, w: 1160, h: 60 },
  ...PAGES.map((i): Node => ({ id: `pg${i}`, kind: 'archimate:data-object', label: i === 7 ? 'Page … 50,000' : `Page ${i + 1}`, sublabel: i === 5 ? 'ana@example.com is here' : 'about 200 rows', x: 20 + i * 145, y: 470, w: 135, h: 80 })),
  { id: 'root', kind: 'archimate:data-object', label: 'Root: a–m | n–z', x: 450, y: 120, w: 300, h: 60, hidden: true },
  { id: 'b1', kind: 'archimate:data-object', label: 'Branch: a–c | d–g | …', x: 200, y: 220, w: 300, h: 60, hidden: true },
  { id: 'b2', kind: 'archimate:data-object', label: 'Branch: n–p | q–s | …', x: 700, y: 220, w: 300, h: 60, hidden: true },
  { id: 'leaf', kind: 'archimate:data-object', label: 'Leaf: alex@… ana@… → page 6, row 41', x: 120, y: 330, w: 380, h: 70, hidden: true },
  { id: 'leaf2', kind: 'archimate:data-object', label: 'Leaf: angus@… anya@…', x: 540, y: 330, w: 300, h: 70, hidden: true },
]
const scan: Action[] = PAGES.map((i) => ({ do: 'highlight', target: `pg${i}`, colour: 'amber', at: i * 350 }))

export const btreeIndexVsScan: Scene = {
  slug: 'btree-index-vs-scan',
  title: 'B-tree index lookup vs a full table scan',
  summary: 'Why an index makes a lookup fast: a full table scan reading every page compared with a B-tree index going from root to branch to leaf in a few reads, plus range queries, what indexes cost on writes, and when a scan still wins.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 580 },
  nodes,
  edges: [
    { id: 'rb', from: 'root', to: 'b1', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [-80, 0], hidden: true },
    { id: 'rb2', from: 'root', to: 'b2', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [80, 0], hidden: true },
    { id: 'bl', from: 'b1', to: 'leaf', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [-40, 0], hidden: true },
    { id: 'lp', from: 'leaf', to: 'pg5', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', hidden: true },
    { id: 'll', from: 'leaf', to: 'leaf2', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'next leaf', hidden: true },
  ],
  steps: [
    {
      id: 'table', title: 'A big table, stored in pages',
      caption: 'A customers table with ten million rows is stored in fixed-size pages, about 50,000 of them. The query wants one row: the customer whose email is ana@example.com.',
      actions: [{ do: 'highlight', target: 'q', colour: 'cyan' }],
    },
    {
      id: 'scan', title: 'Without an index: read everything',
      caption: 'With no index on email, the database has to read every page and check every row, because a matching row could be anywhere. That is a full table scan: tens of thousands of page reads for one row.',
      actions: [...scan, { do: 'badge', target: 'pg7', text: '50,000 reads', tone: 'fail', at: 3000 }],
      duration: 5000,
    },
    {
      id: 'index', title: 'A B-tree index on email',
      caption: 'CREATE INDEX on email builds a B-tree: a sorted, balanced tree of email values with pointers to rows. Each node is one page holding hundreds of keys, so even ten million entries need only three or four levels.',
      actions: [{ do: 'show', target: ['root', 'b1', 'b2', 'leaf', 'leaf2'] }, { do: 'draw', edge: 'rb', at: 400 }, { do: 'draw', edge: 'rb2', at: 400 }, { do: 'draw', edge: 'bl', at: 700 }],
    },
    {
      id: 'seek', title: 'Root, branch, leaf, row',
      caption: 'The lookup starts at the root: “ana” is in a–m, so go left. The branch says a–c, so down again to a leaf, which holds the entry and the row’s location. One more read fetches the row: about four reads instead of 50,000.',
      actions: [
        { do: 'highlight', target: 'root', colour: 'lime' }, { do: 'packet', edge: 'rb', label: 'a–m', at: 300 },
        { do: 'highlight', target: 'b1', colour: 'lime', at: 1200 }, { do: 'packet', edge: 'bl', label: 'a–c', at: 1400 },
        { do: 'highlight', target: 'leaf', colour: 'lime', at: 2300 }, { do: 'draw', edge: 'lp', at: 2500 }, { do: 'packet', edge: 'lp', label: 'page 6', at: 2700 },
        { do: 'highlight', target: 'pg5', colour: 'lime', at: 3600 }, { do: 'badge', target: 'pg5', text: '4 reads', tone: 'ok', at: 3800 },
      ],
      duration: 6000,
    },
    {
      id: 'range', title: 'Ranges come almost free',
      caption: 'Leaves are linked in order, so a range query such as emails starting with “an” finds the first match, then walks along the leaves. The same index helps ORDER BY email and prefix searches.',
      actions: [{ do: 'draw', edge: 'll' }, { do: 'packet', edge: 'll', label: 'an…', at: 400 }],
    },
    {
      id: 'cost', title: 'Indexes aren’t free',
      caption: 'Every insert, update or delete must also update each index on the table, and every index takes disk and memory. Index the columns your important queries filter and join on, not every column.',
      actions: [{ do: 'highlight', target: ['root', 'b1', 'b2', 'leaf', 'leaf2'], colour: 'amber' }],
    },
    {
      id: 'planner', title: 'Sometimes a scan still wins',
      caption: 'If a query matches a large share of the rows, jumping from the index to scattered pages costs more than reading the table in order, so the query planner chooses a scan. EXPLAIN shows which plan it picked.',
      actions: [...scan.map((a) => ({ ...a, colour: 'cyan' as const }))],
      duration: 4000,
    },
  ],
  transcript: 'Pages, full table scans, B-tree index structure and lookups, range scans, the write cost of indexes and query planning, as they work in common relational databases, explained in our own words. Row and page counts are illustrative; the table is fictional.',
  related: { tools: ['sql-formatter', 'database-storage-selector'], walkthroughs: ['star-schema-query', 'transaction-isolation-levels', 'sharding-consistent-hashing'] },
}
