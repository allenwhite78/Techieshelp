/** SQL tokenizer, formatter, explainer and checks for T-SQL, PostgreSQL and MySQL. Pure functions, no dependencies. */

export type Dialect = 'tsql' | 'postgres' | 'mysql'
export type Tok = { t: 'ws' | 'comment' | 'string' | 'qident' | 'num' | 'word' | 'op' | 'punct' | 'var'; v: string; line: number }

export const DIALECT_LABEL: Record<Dialect, string> = { tsql: 'SQL Server (T-SQL)', postgres: 'PostgreSQL', mysql: 'MySQL / MariaDB' }

const KEYWORDS = new Set(`ADD ALL ALTER AND ANY APPLY AS ASC BEGIN BETWEEN BY CASCADE CASE CAST CHECK COLLATE COLUMN COMMIT CONFLICT CONSTRAINT CREATE CROSS CURRENT CURRENT_DATE CURRENT_TIMESTAMP DATABASE DECLARE DEFAULT DELETE DESC DISTINCT DO DROP ELSE END ESCAPE EXCEPT EXEC EXECUTE EXISTS FETCH FILTER FIRST FOLLOWING FOR FOREIGN FROM FULL FUNCTION GO GRANT GROUP HAVING IF ILIKE IN INDEX INNER INSERT INTERSECT INTERVAL INTO IS JOIN KEY LAST LATERAL LEFT LIKE LIMIT MATCHED MERGE NATURAL NEXT NOCOUNT NOLOCK NOT NOTHING NULL NULLS OF OFFSET ON ONLY OR ORDER OUTER OVER PARTITION PERCENT PRECEDING PRIMARY PROCEDURE RANGE RECURSIVE REFERENCES REPLACE RETURNING RETURNS RIGHT ROLLBACK ROW ROWS SELECT SET SOME TABLE TEMP TEMPORARY THEN TIES TO TOP TRANSACTION TRIGGER TRUNCATE UNBOUNDED UNION UNIQUE UPDATE USING VALUES VIEW WHEN WHERE WINDOW WITH WITHIN`.split(/\s+/))
const FUNCS = new Set('ABS AVG CEILING CHARINDEX COALESCE CONCAT CONVERT COUNT DATE DATEADD DATEDIFF DATEPART DATE_FORMAT DATE_TRUNC DAY DENSE_RANK EXTRACT FLOOR FORMAT GETDATE GETUTCDATE GREATEST IFNULL IIF ISNULL JSON_VALUE LAG LEAD LEAST LEFT LEN LENGTH LOWER LTRIM MAX MIN MONTH NEWID NOW NTILE NULLIF NVL RAND RANDOM RANK REPLACE RIGHT ROUND ROW_NUMBER RTRIM STRING_AGG SUBSTRING SUM SYSDATETIME TO_CHAR TO_DATE TRIM TRY_CAST TRY_CONVERT UPPER YEAR GROUP_CONCAT ARRAY_AGG JSON_AGG EXTRACT CAST'.split(' '))
const CLAUSE = new Set(['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET', 'FETCH', 'WINDOW', 'UNION', 'UNION ALL', 'INTERSECT', 'EXCEPT', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'DELETE', 'WITH', 'RETURNING', 'ON CONFLICT', 'MERGE INTO', 'MERGE', 'WHEN MATCHED', 'WHEN NOT MATCHED', 'OUTPUT'])
const SPACE_BEFORE_PAREN = new Set(['IN', 'EXISTS', 'VALUES', 'OVER', 'FILTER', 'USING', 'AS', 'ON', 'ANY', 'ALL', 'SOME', 'AND', 'OR', 'NOT', 'WHEN', 'THEN', 'ELSE', 'FROM', 'JOIN', 'WITHIN', 'TABLE', 'INTO', 'RETURNS'])
const JOINS = ['LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'FULL OUTER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL JOIN', 'INNER JOIN', 'CROSS JOIN', 'NATURAL JOIN', 'JOIN', 'CROSS APPLY', 'OUTER APPLY', 'LEFT JOIN LATERAL', 'JOIN LATERAL']
const LIST_CLAUSES = new Set(['SELECT', 'SET', 'RETURNING', 'OUTPUT'])

export function tokenize(sql: string, dialect: Dialect): Tok[] {
  const out: Tok[] = []
  let i = 0
  let line = 1
  const push = (t: Tok['t'], v: string) => { out.push({ t, v, line }); line += (v.match(/\n/g) ?? []).length }
  while (i < sql.length) {
    const c = sql[i]
    const rest = sql.slice(i)
    let m: RegExpMatchArray | null
    if ((m = rest.match(/^\s+/))) { push('ws', m[0]); i += m[0].length; continue }
    if (rest.startsWith('--') || (dialect === 'mysql' && c === '#')) { m = rest.match(/^(--|#)[^\n]*/)!; push('comment', m[0]); i += m[0].length; continue }
    if (rest.startsWith('/*')) { const end = sql.indexOf('*/', i + 2); const v = end < 0 ? rest : sql.slice(i, end + 2); push('comment', v); i += v.length; continue }
    if (dialect === 'postgres' && (m = rest.match(/^\$([A-Za-z_]\w*)?\$/))) { const tag = m[0]; const end = sql.indexOf(tag, i + tag.length); const v = end < 0 ? rest : sql.slice(i, end + tag.length); push('string', v); i += v.length; continue }
    if ((m = rest.match(/^(?:[NnEeBbXx])?'(?:[^'\\]|''|\\.)*'?/)) && (c === "'" || rest[1] === "'")) {
      // MySQL and PostgreSQL E'' strings allow backslash escapes; T-SQL doesn't, but '' works everywhere.
      const v = dialect === 'tsql' ? rest.match(/^(?:[Nn])?'(?:[^']|'')*'?/)![0] : m[0]
      push('string', v); i += v.length; continue
    }
    if (c === '"' || (c === '[' && dialect === 'tsql') || (c === '`' && dialect !== 'tsql')) {
      const close = c === '[' ? ']' : c
      let j = i + 1
      while (j < sql.length && !(sql[j] === close && sql[j + 1] !== close)) j += sql[j] === close ? 2 : 1
      push('qident', sql.slice(i, j + 1)); i = j + 1; continue
    }
    if ((m = rest.match(/^(?:0x[0-9a-f]+|\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?)/i))) { push('num', m[0]); i += m[0].length; continue }
    if ((m = rest.match(/^(?:@@?[A-Za-z_]\w*|:[A-Za-z_]\w*|\$\d+|\?)/))) { push('var', m[0]); i += m[0].length; continue }
    if ((m = rest.match(/^[A-Za-z_#][\w$#]*/))) { push('word', m[0]); i += m[0].length; continue }
    if ((m = rest.match(/^(?:::|<=>|<>|!=|<=|>=|\|\||->>|->|#>>|#>|@>|<@|&&|[-+*/%=<>!~^&|])/))) { push('op', m[0]); i += m[0].length; continue }
    push('punct', c); i++
  }
  return out
}

export type Options = { dialect: Dialect; keywordCase: 'upper' | 'lower' | 'keep'; indent: number; leadingCommas: boolean }
const isKw = (t: Tok) => t.t === 'word' && KEYWORDS.has(t.v.toUpperCase())
const kw = (t: Tok, o: Options) => (o.keywordCase === 'upper' ? t.v.toUpperCase() : o.keywordCase === 'lower' ? t.v.toLowerCase() : t.v)

/** Match multi-word keywords (GROUP BY, LEFT OUTER JOIN…) starting at token i of a whitespace-free list. */
function phraseAt(toks: Tok[], i: number, phrases: Iterable<string>): string | null {
  let best: string | null = null
  for (const p of phrases) {
    const words = p.split(' ')
    if (words.every((w, k) => toks[i + k]?.t === 'word' && toks[i + k].v.toUpperCase() === w) && (!best || words.length > best.split(' ').length)) best = p
  }
  return best
}

export function format(sql: string, o: Options): string {
  const toks = tokenize(sql, o.dialect).filter((t) => t.t !== 'ws')
  const pad = (n: number) => ' '.repeat(Math.max(0, n) * o.indent)
  const lines: string[] = []
  let cur = ''
  let curIndent = 0
  const newline = (indent: number) => { if (cur.trim()) lines.push(pad(curIndent) + cur.trim()); cur = ''; curIndent = indent }
  let glue = false
  const write = (s: string, space = true) => { cur += (space && !glue && cur && !/[\s(.]$/.test(cur) ? ' ' : '') + s; glue = false }
  type Ctx = { kind: 'query' | 'expr' | 'case'; base: number; clause: string }
  const stack: Ctx[] = [{ kind: 'query', base: 0, clause: '' }]
  const top = () => stack[stack.length - 1]
  const query = () => [...stack].reverse().find((c) => c.kind === 'query')!
  let between = false
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]
    const prev = toks[i - 1]
    const ctx = top()
    if (t.t === 'comment') {
      if (t.v.startsWith('--') || t.v.startsWith('#')) { write(t.v); newline(curIndent) } else write(t.v)
      continue
    }
    if (t.t === 'punct' && t.v === ';') { cur += ';'; newline(0); lines.push(''); stack.splice(1); stack[0].clause = ''; continue }
    if (t.t === 'punct' && t.v === '(') {
      const next = toks[i + 1]
      const sub = next && next.t === 'word' && /^(SELECT|WITH)$/i.test(next.v)
      // Function calls and table names keep the bracket attached: COUNT(*), dbo.fn(x), t (a, b) for INSERT is the exception.
      const fn = prev && (prev.t === 'qident' || (prev.t === 'word' && (!SPACE_BEFORE_PAREN.has(prev.v.toUpperCase()) && (!isKw(prev) || FUNCS.has(prev.v.toUpperCase())))))
      const insertCols = query().clause === 'INSERT INTO'
      write('(', (!fn || insertCols) && !(prev?.t === 'punct' && prev.v === '('))
      if (sub) { const base = curIndent + 1; stack.push({ kind: 'query', base, clause: '' }); newline(base) } else stack.push({ kind: 'expr', base: curIndent, clause: '' })
      continue
    }
    if (t.t === 'punct' && t.v === ')') {
      while (top().kind === 'case' && stack.length > 1) stack.pop()
      const c = stack.length > 1 ? stack.pop()! : ctx
      if (c.kind === 'query') { newline(c.base - 1); cur = ')' } else write(')', false)
      continue
    }
    if (t.t === 'punct' && t.v === ',') {
      if (ctx.kind === 'query' && ctx.clause === 'WITH') { cur += ','; newline(ctx.base); continue }
      if (ctx.kind === 'query' && LIST_CLAUSES.has(ctx.clause)) {
        if (o.leadingCommas) { newline(ctx.base + 1); cur = ', ' } else { cur += ','; newline(ctx.base + 1) }
      } else cur += ','
      continue
    }
    if (t.t === 'punct' && t.v === '.') { cur += '.'; continue }
    if (t.t === 'op' && t.v === '::') { cur += '::'; glue = true; continue }
    if (t.t === 'op' && (t.v === '-' || t.v === '+') && (!prev || prev.v === '(' || prev.v === ',' || prev.t === 'op' || (prev.t === 'word' && isKw(prev)))) { write(t.v); glue = true; continue }
    if (t.t === 'word') {
      const up = t.v.toUpperCase()
      const q = query()
      if (ctx.kind === 'query' || ctx.kind === 'case') {
        const join = ctx.kind === 'query' ? phraseAt(toks, i, JOINS) : null
        const clause = ctx.kind === 'query' && !join ? phraseAt(toks, i, CLAUSE) : null
        if (join) {
          newline(q.base); write(join.split(' ').map((w) => kw({ ...t, v: w }, o)).join(' '))
          i += join.split(' ').length - 1; q.clause = 'JOIN'; continue
        }
        if (clause) {
          // INSERT … SELECT, UNION and friends start new lines at the query's indent.
          if (clause === 'WITH' && q.clause) { /* WITH inside a query (table hint) */ } else {
            const n = clause.split(' ').length
            newline(q.base)
            write(clause.split(' ').map((w) => kw({ ...t, v: w }, o)).join(' '))
            i += n - 1
            q.clause = clause
            if (/^UNION|^INTERSECT|^EXCEPT/.test(clause)) { newline(q.base); q.clause = '' }
            if (LIST_CLAUSES.has(clause)) {
              // Keep DISTINCT / TOP n on the SELECT line, then list columns below.
              while (toks[i + 1]?.t === 'word' && /^(DISTINCT|ALL|TOP)$/i.test(toks[i + 1].v)) {
                i++; write(kw(toks[i], o))
                if (/^TOP$/i.test(toks[i].v)) {
                  if (toks[i + 1]?.v === '(') { i++; let d = 1; let s = '('; while (d && ++i < toks.length) { s += toks[i].v; if (toks[i].v === '(') d++; if (toks[i].v === ')') d-- } write(s) } else if (toks[i + 1]) { i++; write(toks[i].v) }
                  if (toks[i + 1]?.t === 'word' && /^PERCENT$/i.test(toks[i + 1].v)) { i++; write(kw(toks[i], o)) }
                }
              }
              newline(q.base + 1)
            }
            continue
          }
        }
        if (up === 'BETWEEN') between = true
        if (ctx.kind === 'query' && up === 'AND' && between) { between = false; write(kw(t, o)); continue }
        if (ctx.kind === 'query' && (up === 'AND' || up === 'OR') && /^(WHERE|HAVING|ON)$/.test(q.clause)) { newline(q.base + 1); write(kw(t, o)); continue }
        if (ctx.kind === 'query' && (up === 'ON' || up === 'USING') && q.clause === 'JOIN') { newline(q.base + 1); write(kw(t, o)); q.clause = 'ON'; continue }
      }
      if (up === 'CASE') { write(kw(t, o)); stack.push({ kind: 'case', base: curIndent, clause: '' }); continue }
      if (ctx.kind === 'case' && (up === 'WHEN' || up === 'ELSE')) { newline(ctx.base + 1); write(kw(t, o)); continue }
      if (ctx.kind === 'case' && up === 'END') { newline(ctx.base); write(kw(t, o)); stack.pop(); continue }
      write(isKw(t) || FUNCS.has(up) && toks[i + 1]?.v === '(' ? kw(t, o) : t.v)
      continue
    }
    write(t.v)
  }
  newline(0)
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop()
  return lines.join('\n') + '\n'
}

/** One line, comments removed. */
export function minify(sql: string, dialect: Dialect): string {
  const toks = tokenize(sql, dialect).filter((t) => t.t !== 'comment')
  let out = ''
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]
    if (t.t === 'ws') { if (out && !/[\s(,.]$/.test(out) && toks[i + 1] && !/^[),.;]$/.test(toks[i + 1].v)) out += ' '; continue }
    out += t.v
  }
  return out.trim() + '\n'
}

// ── Explaining ───────────────────────────────────────────────────────────────

export type Statement = { toks: Tok[]; text: string; line: number }
export function statements(sql: string, dialect: Dialect): Statement[] {
  const all = tokenize(sql, dialect)
  const out: Statement[] = []
  let cur: Tok[] = []
  const flush = () => { const sig = cur.filter((t) => t.t !== 'ws' && t.t !== 'comment'); if (sig.length) out.push({ toks: sig, text: cur.map((t) => t.v).join('').trim(), line: sig[0].line }); cur = [] }
  for (const t of all) { if ((t.t === 'punct' && t.v === ';') || (t.t === 'word' && /^GO$/i.test(t.v) && dialect === 'tsql')) flush(); else cur.push(t) }
  flush()
  return out
}

const U = (t?: Tok) => (t && t.t === 'word' ? t.v.toUpperCase() : t?.v ?? '')
const name = (t: Tok) => (t.t === 'qident' ? t.v.slice(1, -1) : t.v)

export type TableRef = { name: string; alias: string; join: string; on: string }
export type Explanation = {
  kind: string
  ctes: string[]
  tables: TableRef[]
  columns: string[]
  where: string[]
  groupBy: string
  having: string
  orderBy: string
  limit: string
  distinct: boolean
  aggregates: string[]
  windows: number
  subqueries: number
  setOps: string[]
}

/** Text of tokens from i up to the next top-level clause keyword. */
function clauseText(toks: Tok[], start: number, depth0: number, stops: Set<string>): { text: string; end: number } {
  let d = depth0
  let s = ''
  let i = start
  for (; i < toks.length; i++) {
    const t = toks[i]
    if (t.v === '(') d++
    if (t.v === ')') { if (d === depth0) break; d-- }
    if (d === depth0 && t.t === 'word' && (stops.has(U(t)) || phraseAt(toks, i, ['GROUP BY', 'ORDER BY', 'UNION', 'UNION ALL']) || phraseAt(toks, i, JOINS))) break
    const p = toks[i - 1]
    const attach = /^[),.]$/.test(t.v) || t.v === '::' || s.endsWith('(') || s.endsWith('.') || s.endsWith('::') || (t.v === '(' && p && (p.t === 'qident' || (p.t === 'word' && !SPACE_BEFORE_PAREN.has(U(p)) && (!KEYWORDS.has(U(p)) || FUNCS.has(U(p))))))
    s += (s && !attach ? ' ' : '') + t.v
  }
  return { text: s, end: i }
}

const STOPS = new Set(['SELECT', 'FROM', 'WHERE', 'GROUP', 'HAVING', 'ORDER', 'LIMIT', 'OFFSET', 'FETCH', 'UNION', 'INTERSECT', 'EXCEPT', 'RETURNING', 'WINDOW', 'ON', 'USING', 'SET', 'VALUES', 'OUTPUT', 'FOR'])

export function explain(st: Statement): Explanation {
  const t = st.toks
  const e: Explanation = { kind: '', ctes: [], tables: [], columns: [], where: [], groupBy: '', having: '', orderBy: '', limit: '', distinct: false, aggregates: [], windows: 0, subqueries: 0, setOps: [] }
  let depth = 0
  let i = 0
  // CTEs
  if (U(t[0]) === 'WITH') {
    i = 1
    if (U(t[i]) === 'RECURSIVE') i++
    while (i < t.length) {
      if (t[i].t === 'word' || t[i].t === 'qident') e.ctes.push(name(t[i]))
      while (i < t.length && t[i].v !== '(') i++
      let d = 0
      for (; i < t.length; i++) { if (t[i].v === '(') d++; if (t[i].v === ')') { d--; if (!d) { i++; break } } }
      if (t[i]?.v === ',') { i++; continue }
      break
    }
  }
  const head = U(t[i])
  e.kind = head === 'SELECT' ? 'SELECT' : head === 'INSERT' ? 'INSERT' : head === 'UPDATE' ? 'UPDATE' : head === 'DELETE' ? 'DELETE' : head === 'MERGE' ? 'MERGE' : head || 'statement'
  for (let k = 0; k < t.length; k++) {
    if (t[k].v === '(' && /^(SELECT|WITH)$/.test(U(t[k + 1]))) e.subqueries++
    if (U(t[k]) === 'OVER' && t[k + 1]?.v === '(') e.windows++
  }
  // Aggregates in the main query only (not in CTEs or subqueries), ignoring window aggregates.
  for (let k = i, d = 0; k < t.length; k++) {
    if (t[k].v === '(') d++
    if (t[k].v === ')') d--
    if (d !== 0 || !/^(COUNT|SUM|AVG|MIN|MAX|STRING_AGG|ARRAY_AGG|GROUP_CONCAT|JSON_AGG)$/.test(U(t[k])) || t[k + 1]?.v !== '(') continue
    let j = k + 1
    for (let dd = 0; j < t.length; j++) { if (t[j].v === '(') dd++; if (t[j].v === ')') { dd--; if (!dd) break } }
    if (U(t[j + 1]) !== 'OVER' && !e.aggregates.includes(U(t[k]))) e.aggregates.push(U(t[k]))
  }
  for (; i < t.length; i++) {
    const tk = t[i]
    if (tk.v === '(') { depth++; continue }
    if (tk.v === ')') { depth--; continue }
    if (depth !== 0 || tk.t !== 'word') continue
    const up = U(tk)
    const join = phraseAt(t, i, JOINS)
    if (up === 'SELECT' && !e.columns.length) {
      let j = i + 1
      if (/^(DISTINCT)$/.test(U(t[j]))) { e.distinct = true; j++ }
      if (U(t[j]) === 'TOP') { e.limit = `first ${t[j + 1]?.v === '(' ? t[j + 2]?.v : t[j + 1]?.v} rows (TOP)`; j += t[j + 1]?.v === '(' ? 4 : 2 }
      const { text, end } = clauseText(t, j, 0, STOPS)
      e.columns = splitTop(text)
      i = end - 1
    } else if (up === 'FROM' || up === 'UPDATE' || (up === 'INTO' && e.kind !== 'SELECT') || join || (up === 'USING' && e.kind === 'MERGE')) {
      let j = i + (join ? join.split(' ').length : 1)
      if (up === 'DELETE') continue
      for (;;) {
        const tok = t[j]
        if (!tok) break
        if (tok.v === '(') {
          let d = 0
          for (; j < t.length; j++) { if (t[j].v === '(') d++; if (t[j].v === ')') { d--; if (!d) break } }
          j++
          const alias = aliasAt(t, j)
          e.tables.push({ name: '(subquery)', alias: alias.alias, join: join ?? (up === 'FROM' ? 'FROM' : up), on: '' })
          j = alias.next
        } else if (tok.t === 'word' || tok.t === 'qident') {
          let n = name(tok)
          while (t[j + 1]?.v === '.' && t[j + 2]) { n += `.${name(t[j + 2])}`; j += 2 }
          j++
          const alias = aliasAt(t, j)
          e.tables.push({ name: n, alias: alias.alias, join: join ?? (up === 'FROM' ? 'FROM' : up), on: '' })
          j = alias.next
        } else break
        // Table hints: WITH (NOLOCK)
        if (U(t[j]) === 'WITH' && t[j + 1]?.v === '(') { while (j < t.length && t[j].v !== ')') j++; j++ }
        if (U(t[j]) === 'ON' || U(t[j]) === 'USING') {
          const { text, end } = clauseText(t, j + 1, 0, STOPS)
          e.tables[e.tables.length - 1].on = text
          j = end
        }
        if (t[j]?.v === ',' && !join) { j++; continue }
        break
      }
      i = j - 1
    } else if (up === 'WHERE') {
      const { text, end } = clauseText(t, i + 1, 0, STOPS)
      e.where = splitTop(text, /\s+AND\s+/i)
      i = end - 1
    } else if (phraseAt(t, i, ['GROUP BY'])) {
      const { text, end } = clauseText(t, i + 2, 0, STOPS); e.groupBy = text; i = end - 1
    } else if (up === 'HAVING') {
      const { text, end } = clauseText(t, i + 1, 0, STOPS); e.having = text; i = end - 1
    } else if (phraseAt(t, i, ['ORDER BY'])) {
      const { text, end } = clauseText(t, i + 2, 0, STOPS); e.orderBy = text; i = end - 1
    } else if (up === 'LIMIT') {
      e.limit = `first ${t[i + 1]?.v} rows${t[i + 2]?.v === ',' ? ` after skipping ${t[i + 1]?.v} (MySQL LIMIT offset, count: returns ${t[i + 3]?.v})` : ''}`
    } else if (up === 'OFFSET') {
      e.limit = `${e.limit ? `${e.limit}, ` : ''}skipping ${t[i + 1]?.v} rows`
    } else if (up === 'FETCH') {
      e.limit = `${e.limit ? `${e.limit}, ` : ''}then ${t[i + 2]?.v} rows (FETCH)`
    } else if (/^(UNION|INTERSECT|EXCEPT)$/.test(up)) {
      e.setOps.push(U(t[i + 1]) === 'ALL' ? `${up} ALL` : up)
    }
  }
  return e
}

function aliasAt(t: Tok[], j: number): { alias: string; next: number } {
  if (U(t[j]) === 'AS' && t[j + 1]) return { alias: name(t[j + 1]), next: j + 2 }
  const x = t[j]
  if (x && (x.t === 'qident' || (x.t === 'word' && !KEYWORDS.has(U(x))))) return { alias: name(x), next: j + 1 }
  return { alias: '', next: j }
}

function splitTop(s: string, sep = /,/): string[] {
  const out: string[] = []
  let d = 0
  let cur = ''
  let inStr = false
  const re = new RegExp(`^(?:${sep.source})`, sep.flags.replace('g', ''))
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (ch === "'") inStr = !inStr
    if (!inStr) {
      if (ch === '(') d++
      if (ch === ')') d--
      if (d === 0) { const m = s.slice(i).match(re); if (m && !(sep.source.includes('AND') && /BETWEEN\s+\S+\s*$/i.test(cur))) { out.push(cur.trim()); cur = ''; i += m[0].length - 1; continue } }
    }
    cur += ch
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

const JOIN_WORDS: Record<string, string> = {
  JOIN: 'inner join (only rows that match on both sides)', 'INNER JOIN': 'inner join (only rows that match on both sides)', 'LEFT JOIN': 'left join (all rows from the left, matches from the right where they exist)', 'LEFT OUTER JOIN': 'left join (all rows from the left, matches from the right where they exist)',
  'RIGHT JOIN': 'right join (all rows from the right side)', 'RIGHT OUTER JOIN': 'right join (all rows from the right side)', 'FULL JOIN': 'full outer join (all rows from both sides)', 'FULL OUTER JOIN': 'full outer join (all rows from both sides)',
  'CROSS JOIN': 'cross join (every combination of rows)', 'NATURAL JOIN': 'natural join (matching on every column with the same name)', 'CROSS APPLY': 'cross apply (runs the right side once per left row; like an inner join to a function)', 'OUTER APPLY': 'outer apply (like cross apply, keeping left rows with no match)', 'JOIN LATERAL': 'lateral join (the right side can refer to the left)', 'LEFT JOIN LATERAL': 'left lateral join',
}

export function describeSql(e: Explanation): string[] {
  const out: string[] = []
  const tbl = (r: TableRef) => `**${r.name}**${r.alias && r.alias !== r.name ? ` (as ${r.alias})` : ''}`
  if (e.ctes.length) out.push(`First defines ${e.ctes.length === 1 ? 'a named subquery (CTE)' : `${e.ctes.length} named subqueries (CTEs)`}: ${e.ctes.map((c) => `**${c}**`).join(', ')}.`)
  const from = e.tables.filter((r) => r.join === 'FROM')
  const joins = e.tables.filter((r) => r.join !== 'FROM' && r.join !== 'UPDATE' && r.join !== 'INTO')
  if (e.kind === 'SELECT') {
    const cols = e.columns.length === 1 && e.columns[0] === '*' ? 'every column' : `${e.columns.length} column${e.columns.length === 1 ? '' : 's'}${e.columns.length <= 6 ? ` (${e.columns.map((c) => `\`${c.length > 40 ? `${c.slice(0, 37)}…` : c}\``).join(', ')})` : ''}`
    out.push(`Reads ${e.distinct ? 'distinct rows with ' : ''}${cols}${from.length ? ` from ${from.map(tbl).join(', ')}` : ''}.`)
    if (from.length > 1) out.push(`Lists ${from.length} tables separated by commas: an old-style join, so the join conditions must be in the WHERE clause.`)
  } else if (e.kind === 'UPDATE') out.push(`Changes rows in ${e.tables.filter((r) => r.join === 'UPDATE').map(tbl).join(', ') || 'a table'}${e.columns.length ? '' : ''}.`)
  else if (e.kind === 'DELETE') out.push(`Deletes rows from ${e.tables.map(tbl).slice(0, 1).join('') || 'a table'}.`)
  else if (e.kind === 'INSERT') out.push(`Adds rows to ${e.tables.filter((r) => r.join === 'INTO').map(tbl).join(', ') || 'a table'}${e.columns.length ? `, taking them from a query of ${e.columns.length} column${e.columns.length === 1 ? '' : 's'}` : ''}.`)
  else if (e.kind === 'MERGE') out.push('Merges a source into a target table: updating, inserting or deleting rows depending on whether they match.')
  for (const j of joins) { const w = JOIN_WORDS[j.join] ?? j.join.toLowerCase(); out.push(`Joins ${tbl(j)} with ${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w}${j.on ? `, matching on \`${j.on}\`` : ''}.`) }
  if (e.where.length) out.push(`Keeps only rows where ${e.where.map((w) => `\`${w}\``).join(' **and** ')}.`)
  if (e.groupBy) out.push(`Groups the rows by \`${e.groupBy}\`${e.aggregates.length ? ` and calculates ${e.aggregates.join(', ')} for each group` : ''}.`)
  else if (e.aggregates.length && e.kind === 'SELECT') out.push(`Calculates ${e.aggregates.join(', ')} over all the rows, returning a single row.`)
  if (e.having) out.push(`Then keeps only groups where \`${e.having}\`.`)
  if (e.windows) out.push(`Uses ${e.windows} window function${e.windows > 1 ? 's' : ''} (OVER), which calculate across related rows without grouping them.`)
  if (e.orderBy) out.push(`Sorts the result by \`${e.orderBy}\`.`)
  if (e.limit) out.push(`Returns the ${e.limit}.`)
  if (e.setOps.length) out.push(`Combines the results of ${e.setOps.length + 1} queries with ${e.setOps.join(', ')}${e.setOps.some((s) => !s.endsWith('ALL')) ? ' (removing duplicates)' : ''}.`)
  if (e.subqueries) out.push(`Contains ${e.subqueries} nested subquer${e.subqueries === 1 ? 'y' : 'ies'}.`)
  return out
}

// ── Checks ───────────────────────────────────────────────────────────────────

export type Finding = { level: 'risk' | 'warn' | 'info'; line: number; title: string; why: string; fix: string }

export function lint(sql: string, dialect: Dialect): Finding[] {
  const f: Finding[] = []
  const add = (level: Finding['level'], line: number, title: string, why: string, fix: string) => f.push({ level, line, title, why, fix })
  for (const st of statements(sql, dialect)) {
    const t = st.toks
    const e = explain(st)
    const at = (k: number) => t[k]?.line ?? st.line
    const findAll = (pred: (k: number) => boolean) => t.map((_, k) => k).filter(pred)
    const hasWhere = t.some((x) => U(x) === 'WHERE')
    // Safety
    if ((e.kind === 'UPDATE' || e.kind === 'DELETE') && !hasWhere && !t.some((x) => U(x) === 'JOIN' || U(x) === 'FROM' && e.kind === 'UPDATE')) add('risk', st.line, `${e.kind} without a WHERE clause`, `Every row in the table will be ${e.kind === 'UPDATE' ? 'changed' : 'deleted'}.`, 'Add a WHERE clause, and run it inside a transaction you can roll back. Check the row count first with a SELECT.')
    if (e.kind === 'INSERT' && /^INSERT\s+INTO\s+[\w."`[\]]+\s+(VALUES|SELECT)/i.test(st.text.replace(/\s+/g, ' '))) add('warn', st.line, 'INSERT without a column list', 'It depends on the table’s column order and breaks when a column is added.', 'List the columns: INSERT INTO t (a, b) VALUES (…).')
    if (/^TRUNCATE$|^DROP$/.test(U(t[0]))) add('risk', st.line, `${U(t[0])} statement`, 'This can’t be filtered and is hard or impossible to undo.', 'Make sure you’re connected to the right database, and have a backup.')
    // Correctness
    for (const k of findAll((k) => (t[k].v === '=' || t[k].v === '<>' || t[k].v === '!=') && U(t[k + 1]) === 'NULL' && U(t[k - 1]) !== 'SET' && !t.slice(Math.max(0, k - 4), k).some((x) => U(x) === 'SET' && e.kind === 'UPDATE'))) add('risk', at(k), `${t[k].v} NULL is never true`, 'Comparing with NULL using = or <> gives “unknown”, so no rows match.', `Use IS ${t[k].v === '=' ? '' : 'NOT '}NULL.`)
    for (const k of findAll((k) => U(t[k]) === 'NOT' && U(t[k + 1]) === 'IN' && t[k + 2]?.v === '(' && /^SELECT$/.test(U(t[k + 3])))) add('warn', at(k), 'NOT IN with a subquery', 'If the subquery returns any NULL, NOT IN returns no rows at all.', 'Use NOT EXISTS (SELECT 1 FROM … WHERE …) instead.')
    const topLevelFrom = e.tables.filter((r) => r.join === 'FROM')
    if (topLevelFrom.length > 1) add('warn', st.line, 'Comma-separated tables (implicit join)', 'If a join condition is missing from WHERE you get every combination of rows (a Cartesian product).', 'Use explicit JOIN … ON.')
    for (const j of e.tables) if (/JOIN$/.test(j.join) && !/CROSS|NATURAL/.test(j.join) && !j.on) add('risk', st.line, `${j.join} ${j.name} has no ON condition`, 'Without a join condition every row is matched with every other row.', 'Add ON (or USING) with the matching columns.')
    if (e.tables.some((j) => j.join === 'CROSS JOIN')) add('info', st.line, 'CROSS JOIN', 'Returns every combination of rows; make sure that’s intended.', 'Use an inner join with ON if you meant to match rows.')
    if ((e.limit.includes('TOP') || t.some((x) => U(x) === 'LIMIT')) && !e.orderBy && e.kind === 'SELECT') add('warn', st.line, `${e.limit.includes('TOP') ? 'TOP' : 'LIMIT'} without ORDER BY`, 'Without a sort order, which rows come back isn’t defined and can change between runs.', 'Add ORDER BY.')
    if (e.having && !/\b(COUNT|SUM|AVG|MIN|MAX|STRING_AGG|ARRAY_AGG|GROUP_CONCAT)\s*\(/i.test(e.having)) add('info', st.line, 'HAVING without an aggregate', 'Conditions that don’t use an aggregate filter more cheaply in WHERE, before grouping.', 'Move the condition to WHERE.')
    for (const k of findAll((k) => U(t[k]) === 'BETWEEN' && /date|time|_at$|_on$|created|updated/i.test(t[k - 1]?.v ?? ''))) add('info', at(k), 'BETWEEN on a date or time column', 'BETWEEN includes both ends, and an end date like 2026-12-31 means midnight at the start of that day for datetime columns.', 'Use col >= start AND col < next_day.')
    for (const k of findAll((k) => U(t[k]) === 'COUNT' && t[k + 1]?.v === '(' && (t[k + 2]?.t === 'word' || t[k + 2]?.t === 'qident') && U(t[k + 2]) !== 'DISTINCT' && t[k + 3]?.v !== '(' && t[k + 2]?.v !== '*')) add('info', at(k), `COUNT(${t.slice(k + 2, t.findIndex((x, j) => j > k && x.v === ')')).map((x) => x.v).join('')}) skips NULLs`, 'COUNT(column) counts non-NULL values, which may differ from the number of rows.', 'Use COUNT(*) to count rows.')
    // Performance
    if (e.kind === 'SELECT' && e.columns.some((c) => c === '*' || /\.\*$/.test(c)) && !t.some((x, k) => U(x) === 'EXISTS' && t[k + 1]?.v === '(')) add('warn', st.line, 'SELECT *', 'Reads every column, so covering indexes can’t be used, more data is sent, and code breaks when columns change.', 'List only the columns you need.')
    for (const k of findAll((k) => U(t[k]) === 'LIKE' || U(t[k]) === 'ILIKE')) if (t[k + 1]?.t === 'string' && /^N?'%/.test(t[k + 1].v)) add('warn', at(k), 'LIKE with a leading wildcard', 'A pattern starting with % can’t use an index, so the whole table is scanned.', 'Search from the start of the value, or use full-text search.')
    const whereIdx = t.findIndex((x) => U(x) === 'WHERE')
    if (whereIdx >= 0) {
      const wend = t.findIndex((x, k) => k > whereIdx && /^(GROUP|ORDER|HAVING|LIMIT|UNION)$/.test(U(x)))
      const w = t.slice(whereIdx, wend < 0 ? undefined : wend)
      for (let k = 0; k < w.length - 2; k++) {
        if (w[k].t === 'word' && /^(YEAR|MONTH|DAY|DATE|UPPER|LOWER|TRIM|LTRIM|RTRIM|CAST|CONVERT|ISNULL|COALESCE|SUBSTRING|LEFT|RIGHT|DATEPART|DATE_TRUNC|TO_CHAR|LENGTH|LEN)$/i.test(w[k].v) && w[k + 1].v === '(' && (w[k + 2].t === 'word' || w[k + 2].t === 'qident') && !KEYWORDS.has(U(w[k + 2]))) {
          let d = 0
          let j = k + 1
          for (; j < w.length; j++) { if (w[j].v === '(') d++; if (w[j].v === ')') { d--; if (!d) break } }
          if (w[j + 1]?.t === 'op' && /^(=|<|>|<=|>=|<>|!=)$/.test(w[j + 1].v) || /^(LIKE|IN|BETWEEN)$/i.test(U(w[j + 1]))) add('warn', w[k].line, `${w[k].v.toUpperCase()}() on a column in WHERE`, 'Wrapping a column in a function stops the database using an index on it (the condition isn’t “sargable”).', `Rewrite the condition to compare the bare column, e.g. date_col >= '2026-01-01' AND date_col < '2027-01-01' instead of YEAR(date_col) = 2026.`)
        }
      }
      let dd = 0
      let ands = 0
      let orsTop = 0
      let btw = false
      for (const x of w) {
        if (x.v === '(') dd++
        if (x.v === ')') dd--
        if (dd || x.t !== 'word') continue
        if (U(x) === 'BETWEEN') btw = true
        else if (U(x) === 'AND') { if (btw) btw = false; else ands++ }
        else if (U(x) === 'OR') orsTop++
      }
      if (ands && orsTop) add('warn', w[0].line, 'AND and OR mixed without brackets', 'AND is evaluated before OR, so “a AND b OR c” means “(a AND b) OR c”, which often isn’t what was meant.', 'Add brackets to make the grouping explicit.')
      const ors = w.filter((x) => U(x) === 'OR').length
      if (ors >= 2) add('info', w[0].line, 'Several ORs in WHERE', 'ORs across different columns often stop indexes being used.', 'Consider IN (…) for one column, or UNION ALL of separate queries.')
    }
    for (const k of findAll((k) => U(t[k]) === 'NOLOCK' || (U(t[k]) === 'READ' && U(t[k + 1]) === 'UNCOMMITTED'))) add('warn', at(k), 'NOLOCK / READ UNCOMMITTED', 'Dirty reads can return rows twice, skip rows, or show data that is later rolled back.', 'Remove it; if blocking is the problem, use READ COMMITTED SNAPSHOT isolation.')
    for (const k of findAll((k) => U(t[k]) === 'ORDER' && U(t[k + 1]) === 'BY' && /^(RAND|NEWID|RANDOM)$/.test(U(t[k + 2])))) add('warn', at(k), 'ORDER BY a random value', 'The database must generate a value for every row and sort the whole table.', 'For a sample, use TABLESAMPLE or pick random keys.')
    for (const k of findAll((k) => U(t[k]) === 'OFFSET' && t[k + 1]?.t === 'num' && Number(t[k + 1].v) >= 1000)) add('info', at(k), `OFFSET ${t[k + 1].v}`, 'Large offsets read and throw away every skipped row, so later pages get slower.', 'Use keyset pagination: WHERE id > last_seen_id ORDER BY id.')
    if (e.setOps.includes('UNION')) add('info', st.line, 'UNION removes duplicates', 'UNION sorts or hashes the combined result to remove duplicates.', 'Use UNION ALL if duplicates are impossible or acceptable.')
    if (e.distinct && e.tables.some((j) => /JOIN/.test(j.join))) add('info', st.line, 'DISTINCT with joins', 'DISTINCT is often used to hide duplicate rows caused by a join on the wrong columns.', 'Check the join conditions; use EXISTS for “has a matching row” checks.')
    for (const k of findAll((k) => (phraseAt(t, k, ['GROUP BY', 'ORDER BY']) !== null) && t[k + 2]?.t === 'num')) add('info', at(k), `${U(t[k])} BY column position`, 'Numbers refer to the position in the SELECT list, which silently changes if the list is edited.', 'Use the column names.')
    for (const k of findAll((k) => U(t[k]) === 'IN' && t[k + 1]?.v === '(' && t[k + 2]?.t !== 'word')) {
      let n = 0
      for (let j = k + 2; j < t.length && t[j].v !== ')'; j++) if (t[j].v === ',') n++
      if (n >= 100) add('info', at(k), `IN list with ${n + 1} values`, 'Very long IN lists are slow to parse and plan, and some databases have limits.', 'Load the values into a temporary table and join to it.')
    }
    if (e.columns.some((c) => /\(\s*SELECT\b/i.test(c))) add('info', st.line, 'Subquery in the SELECT list', 'A correlated subquery per column can run once for every row.', 'Consider a JOIN, or an APPLY / LATERAL join.')
    // Dialect
    const d = dialect
    if (d !== 'tsql' && e.limit.includes('TOP')) add('warn', st.line, 'TOP isn’t valid here', `${DIALECT_LABEL[d]} uses LIMIT.`, 'Replace TOP n with LIMIT n at the end.')
    if (d === 'tsql' && t.some((x) => U(x) === 'LIMIT')) add('warn', st.line, 'LIMIT isn’t valid in SQL Server', 'T-SQL uses TOP or OFFSET … FETCH.', 'Use SELECT TOP (n) … ORDER BY, or ORDER BY … OFFSET 0 ROWS FETCH NEXT n ROWS ONLY.')
    if (d !== 'tsql' && t.some((x) => /^(ISNULL|GETDATE|LEN|DATEADD|CHARINDEX|NEWID)$/.test(U(x)) && x.t === 'word')) add('info', st.line, 'SQL Server function', `${DIALECT_LABEL[d]} uses different functions (COALESCE, ${d === 'postgres' ? 'NOW(), LENGTH, interval arithmetic, gen_random_uuid()' : 'NOW(), CHAR_LENGTH, DATE_ADD, UUID()'}).`, 'Check the function exists in this dialect.')
    if (d === 'tsql' && t.some((x) => /^(NOW|IFNULL|NVL|ILIKE)$/.test(U(x)) && x.t === 'word')) add('info', st.line, 'Not a SQL Server function', 'T-SQL uses GETDATE() or SYSDATETIME(), ISNULL or COALESCE, and LIKE (case-insensitive by default collation).', 'Check the function exists in T-SQL.')
    if (d === 'postgres' && t.some((x) => x.t === 'word' && x.v.startsWith('#'))) add('info', st.line, '#temp tables are SQL Server syntax', 'PostgreSQL uses CREATE TEMP TABLE.', 'Rename the table and create it with CREATE TEMP TABLE.')
  }
  const order = { risk: 0, warn: 1, info: 2 }
  return f.sort((a, b) => order[a.level] - order[b.level] || a.line - b.line)
}

export const SAMPLES: Record<Dialect, string> = {
  tsql: `with recent as (select customer_id, max(order_date) as last_order from sales.orders with (nolock) where year(order_date) = 2026 group by customer_id)
select top 50 c.customer_id, c.name, c.email, r.last_order, (select count(*) from sales.orders o2 where o2.customer_id = c.customer_id) as order_count,
case when r.last_order >= dateadd(day, -30, getdate()) then 'Active' when r.last_order is null then 'Never' else 'Lapsed' end as status
from crm.customers c left join recent r on r.customer_id = c.customer_id
where c.region = 'UK' and c.email like '%@contoso.com' and c.deleted_at = null
order by r.last_order desc;`,
  postgres: `select o.id, o.created_at::date as day, c.name, sum(l.qty * l.price) as total, row_number() over (partition by c.id order by o.created_at desc) as rn
from orders o join customers c on c.id = o.customer_id join order_lines l on l.order_id = o.id
where o.status not in (select status from cancelled_statuses) and lower(c.email) = 'alex@example.com'
group by o.id, c.id, c.name having count(*) > 0 order by total desc limit 20 offset 2000;`,
  mysql: `SELECT p.sku, p.name, COUNT(r.id) reviews, AVG(r.rating) AS avg_rating FROM products p, reviews r WHERE p.id = r.product_id AND p.created_at BETWEEN '2026-01-01' AND '2026-12-31' OR p.featured = 1 GROUP BY 1, 2 ORDER BY RAND() LIMIT 10;
UPDATE products SET price = price * 1.05;`,
}
