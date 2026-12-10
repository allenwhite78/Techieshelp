import type { Sheet } from '../types'

/** A two-circle diagram for a join: A on the left, B on the right, shaded parts are returned. */
function venn(id: string, a: boolean, both: boolean, b: boolean): string {
  const fill = '#1168BD'
  const ca = '<circle cx="17" cy="16" r="12"/>'
  const cb = '<circle cx="31" cy="16" r="12"/>'
  const parts: string[] = []
  // A only: A minus B; B only: B minus A; both: the overlap.
  if (a) parts.push(`<path d="M0 0h48v32H0z" fill="${fill}" clip-path="url(#${id}-a)" mask="url(#${id}-nb)"/>`)
  if (b) parts.push(`<path d="M0 0h48v32H0z" fill="${fill}" clip-path="url(#${id}-b)" mask="url(#${id}-na)"/>`)
  if (both) parts.push(`<path d="M0 0h48v32H0z" fill="${fill}" clip-path="url(#${id}-a)" mask="url(#${id}-ib)"/>`)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 32" width="44" height="30"><defs><clipPath id="${id}-a">${ca}</clipPath><clipPath id="${id}-b">${cb}</clipPath><mask id="${id}-nb"><rect width="48" height="32" fill="#fff"/><circle cx="31" cy="16" r="12" fill="#000"/></mask><mask id="${id}-na"><rect width="48" height="32" fill="#fff"/><circle cx="17" cy="16" r="12" fill="#000"/></mask><mask id="${id}-ib"><rect width="48" height="32" fill="#000"/><circle cx="31" cy="16" r="12" fill="#fff"/></mask></defs>${parts.join('')}<g fill="none" stroke="#2B2B2B" stroke-width="1.2">${ca}${cb}</g></svg>`
}

export const sheet: Sheet = {
  slug: 'sql-joins',
  title: 'SQL joins cheat sheet',
  area: 'data',
  summary: 'Every SQL join type with a picture and an example: inner, left, right, full outer, cross and self joins, anti and semi joins, and the mistakes that duplicate or lose rows.',
  description: 'SQL joins on one page: inner, left, right, full outer, cross and self joins with diagrams and examples, anti and semi joins, and filters in ON versus WHERE.',
  inShort:
    'A join matches rows from two tables on a condition. INNER JOIN keeps only rows that match in both; LEFT JOIN keeps every row from the left table and fills NULLs where nothing matches; RIGHT does the opposite and FULL OUTER keeps both sides. Find rows with no match using NOT EXISTS or LEFT JOIN … WHERE key IS NULL. One-to-many joins multiply rows, and a WHERE on the right table turns a LEFT JOIN into an inner one.',
  version: '1.0',
  checked: '2026-12-10',
  pages: 1,
  tools: ['sql-formatter', 'query-cost-estimator', 'schema-converter'],
  walkthroughs: ['star-schema-query', 'btree-index-vs-scan', 'transaction-isolation-levels'],
  sheets: ['kql', 'regular-expressions'],
  articles: ['sql-query-formatting-performance-pitfalls', 'choosing-database-sql-nosql-time-series'],
  sources: [
    { title: 'PostgreSQL documentation: joins between tables', url: 'https://www.postgresql.org/docs/current/tutorial-join.html' },
    { title: 'PostgreSQL documentation: table expressions (joined tables)', url: 'https://www.postgresql.org/docs/current/queries-table-expressions.html' },
    { title: 'Microsoft Learn: Joins (SQL Server)', url: 'https://learn.microsoft.com/sql/relational-databases/performance/joins' },
  ],
  faqs: [
    { question: 'What is the difference between INNER JOIN and LEFT JOIN?', answer: 'INNER JOIN returns only rows with a match in both tables. LEFT JOIN returns every row from the left table, with NULLs in the right table’s columns where there is no match.' },
    { question: 'How do I find rows in one table with no match in another?', answer: 'Use an anti-join: LEFT JOIN the other table and keep rows WHERE other.key IS NULL, or use WHERE NOT EXISTS (SELECT 1 FROM other WHERE …).' },
    { question: 'Why does my join return more rows than expected?', answer: 'The join key is not unique on one side, so each row matches several. Check for duplicates in the key or aggregate the many side before joining.' },
    { question: 'Does it matter whether a filter goes in ON or WHERE?', answer: 'For inner joins, no. For outer joins, yes: a condition on the right table in WHERE removes the NULL rows and turns it into an inner join; put it in ON to keep them.' },
  ],
  blocks: [
    {
      kind: 'symbols',
      title: 'Join types at a glance',
      wide: true,
      items: [
        { label: 'INNER JOIN', svg: venn('ij', false, true, false), desc: 'Rows that match in both' },
        { label: 'LEFT JOIN', svg: venn('lj', true, true, false), desc: 'All of A, matches from B or NULL' },
        { label: 'RIGHT JOIN', svg: venn('rj', false, true, true), desc: 'All of B, matches from A or NULL' },
        { label: 'FULL OUTER JOIN', svg: venn('fj', true, true, true), desc: 'Everything from both' },
        { label: 'Left anti-join', svg: venn('la', true, false, false), desc: 'A with no match in B' },
        { label: 'Full anti-join', svg: venn('fa', true, false, true), desc: 'Rows on either side with no match' },
      ],
      note: 'Circles stand for rows that match or don’t; they are a memory aid, not a set operation.',
    },
    {
      kind: 'table',
      title: 'Example tables',
      columns: ['customers (A)', 'orders (B)'],
      mono: [0, 1],
      rows: [
        ['1 Contoso', '101 → customer 1'],
        ['2 Fabrikam', '102 → customer 1'],
        ['3 Northwind', '103 → customer 4 (no such customer)'],
      ],
      note: 'Inner: Contoso twice. Left: Contoso twice, Fabrikam and Northwind with NULL orders. Full: also order 103 with NULL customer.',
    },
    {
      kind: 'commands',
      title: 'Syntax',
      lang: 'sql',
      items: [
        { cmd: 'SELECT c.name, o.id\nFROM customers c\nJOIN orders o ON o.customer_id = c.id;', desc: 'INNER JOIN (JOIN alone means inner)' },
        { cmd: 'SELECT c.name, o.id\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id;', desc: 'LEFT JOIN: every customer' },
        { cmd: 'SELECT c.name\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.id IS NULL;', desc: 'Anti-join: customers with no orders' },
        { cmd: 'SELECT c.name\nFROM customers c\nWHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);', desc: 'Semi-join: customers with at least one order, no duplicates' },
        { cmd: 'SELECT *\nFROM customers c\nFULL OUTER JOIN orders o ON o.customer_id = c.id;', desc: 'Both sides (not in MySQL: use UNION of LEFT and RIGHT)' },
        { cmd: 'SELECT s.name, d.day\nFROM sizes s CROSS JOIN days d;', desc: 'Every combination' },
        { cmd: 'SELECT e.name, m.name AS manager\nFROM employees e\nLEFT JOIN employees m ON m.id = e.manager_id;', desc: 'Self join: a table joined to itself' },
      ],
    },
    {
      kind: 'gotchas',
      title: 'Traps',
      items: [
        'WHERE o.status = \'paid\' after a LEFT JOIN drops customers with no orders: move it into ON.',
        'NULL never equals NULL: rows with NULL keys don’t match in a join.',
        'Joining two one-to-many tables to the same parent multiplies rows; aggregate first.',
        'NOT IN with a subquery returns nothing if the subquery has a NULL; use NOT EXISTS.',
        'Index the join columns on the larger table.',
      ],
    },
  ],
}
