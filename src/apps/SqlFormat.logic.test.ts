import { describe, expect, it } from 'vitest'
import { SAMPLES, describeSql, explain, format, lint, minify, statements, tokenize } from './SqlFormat.logic'

const o = { dialect: 'tsql' as const, keywordCase: 'upper' as const, indent: 2, leadingCommas: false }
const titles = (sql: string, d: 'tsql' | 'postgres' | 'mysql' = 'tsql') => lint(sql, d).map((f) => f.title)

describe('SQL tokenizer', () => {
  it('handles strings, comments, quoted identifiers and variables per dialect', () => {
    const t = tokenize("select [a b], N'it''s', @x -- c\n/* b */ from t", 'tsql').filter((x) => x.t !== 'ws')
    expect(t.map((x) => x.t)).toEqual(['word', 'qident', 'punct', 'string', 'punct', 'var', 'comment', 'comment', 'word', 'word'])
    expect(t[6].line).toBe(1)
    expect(t[8].line).toBe(2)
    expect(tokenize("select `x`, 'a\\'b' # c", 'mysql').filter((x) => x.t !== 'ws').map((x) => x.t)).toEqual(['word', 'qident', 'punct', 'string', 'comment'])
    expect(tokenize('select $$a;b$$, $1, x::int', 'postgres').filter((x) => x.t !== 'ws').map((x) => x.v)).toEqual(['select', '$$a;b$$', ',', '$1', ',', 'x', '::', 'int'])
  })
})

describe('SQL formatter', () => {
  it('puts clauses and select columns on their own lines', () => {
    expect(format('select a, b from t where x = 1 and y = 2 order by a', o)).toBe('SELECT\n  a,\n  b\nFROM t\nWHERE x = 1\n  AND y = 2\nORDER BY a\n')
  })
  it('handles joins, subqueries, CASE, BETWEEN and TOP', () => {
    const f = format("select top (10) a, case when b > 0 then 'p' else 'n' end as s from t left join u on u.id = t.id and u.x between 1 and 2 where t.id in (select id from v)", o)
    expect(f).toContain('SELECT TOP (10)\n  a,\n  CASE\n    WHEN b > 0 THEN \'p\'\n    ELSE \'n\'\n  END AS s\nFROM t\nLEFT JOIN u\n  ON u.id = t.id\n  AND u.x BETWEEN 1 AND 2\nWHERE t.id IN (\n  SELECT\n    id\n  FROM v\n)\n')
  })
  it('respects options and keeps literals untouched', () => {
    expect(format("SELECT a,b FROM t WHERE s = 'select from'", { ...o, keywordCase: 'lower', indent: 4, leadingCommas: true })).toBe("select\n    a\n    , b\nfrom t\nwhere s = 'select from'\n")
    expect(format('select x::date, -1 from t', { ...o, dialect: 'postgres' })).toContain('x::date,\n  -1')
    expect(format('select count(*) from t; select 1', o)).toBe('SELECT\n  COUNT(*)\nFROM t;\n\nSELECT\n  1\n')
  })
  it('minifies', () => {
    expect(minify('select a,  b -- x\nfrom   t /* y */ where z = 1', 'tsql')).toBe('select a,b from t where z = 1\n')
  })
})

describe('SQL explainer', () => {
  it('describes tables, joins, filters, grouping and limits', () => {
    const e = explain(statements(SAMPLES.postgres, 'postgres')[0])
    expect(e.kind).toBe('SELECT')
    expect(e.tables.map((t) => `${t.join}:${t.name}:${t.alias}`)).toEqual(['FROM:orders:o', 'JOIN:customers:c', 'JOIN:order_lines:l'])
    expect(e.where).toHaveLength(2)
    expect(e.aggregates).toEqual(['SUM', 'COUNT'])
    expect(e.windows).toBe(1)
    const d = describeSql(e).join('\n')
    expect(d).toContain('Joins **customers** (as c) with an inner join')
    expect(d).toContain('Returns the first 20 rows, skipping 2000 rows.')
  })
  it('finds CTEs, TOP and schema-qualified names', () => {
    const e = explain(statements(SAMPLES.tsql, 'tsql')[0])
    expect(e.ctes).toEqual(['recent'])
    expect(e.limit).toContain('50')
    expect(e.tables[0]).toMatchObject({ name: 'crm.customers', alias: 'c' })
    expect(e.aggregates).toEqual([])
  })
  it('splits statements on ; and GO', () => {
    expect(statements('select 1; select 2\nGO\nselect 3', 'tsql')).toHaveLength(3)
  })
})

describe('SQL checks', () => {
  it('catches dangerous statements', () => {
    expect(titles('delete from orders')).toContain('DELETE without a WHERE clause')
    expect(titles('update t set a = 1 where id = 2')).not.toContain('UPDATE without a WHERE clause')
    expect(titles('insert into t values (1, 2)')).toContain('INSERT without a column list')
    expect(titles('select a from t where b = null')).toContain('= NULL is never true')
    expect(titles('update t set a = null where id = 1')).not.toContain('= NULL is never true')
  })
  it('catches correctness and performance traps', () => {
    const all = titles("select * from a join b where a.x not in (select x from c) and upper(a.n) = 'X' and a.s like '%y' or a.z = 1 order by newid() offset 5000 rows")
    expect(all).toEqual(expect.arrayContaining(['SELECT *', 'JOIN b has no ON condition', 'NOT IN with a subquery', 'UPPER() on a column in WHERE', 'LIKE with a leading wildcard', 'AND and OR mixed without brackets', 'ORDER BY a random value', 'OFFSET 5000']))
    expect(titles('select top 5 a from t')).toContain('TOP without ORDER BY')
    expect(titles('select a from t union select a from u')).toContain('UNION removes duplicates')
    expect(titles('select a, count(*) from t group by a having a > 1')).toContain('HAVING without an aggregate')
    expect(titles('select a from t with (nolock)')).toContain('NOLOCK / READ UNCOMMITTED')
    expect(titles('select a from t where exists (select * from u)')).not.toContain('SELECT *')
  })
  it('flags dialect mismatches', () => {
    expect(titles('select a from t limit 5', 'tsql')).toContain('LIMIT isn’t valid in SQL Server')
    expect(titles('select top 5 a from t order by a', 'postgres')).toContain('TOP isn’t valid here')
    expect(titles('select isnull(a, 0) from t', 'mysql')).toContain('SQL Server function')
  })
  it('has findings for every sample', () => {
    for (const d of ['tsql', 'postgres', 'mysql'] as const) expect(lint(SAMPLES[d], d).length).toBeGreaterThan(2)
  })
})
