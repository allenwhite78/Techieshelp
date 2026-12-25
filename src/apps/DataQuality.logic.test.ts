import { describe, expect, it } from 'vitest'
import { advice, dbt, gx, parse, run, SAMPLE_DATA, SAMPLE_RULES, soda, sqlScript, suggest } from './DataQuality.logic'

const p = parse(SAMPLE_RULES)

describe('data quality rules', () => {
  it('parses the sample with no errors', () => {
    expect(p.errors).toEqual([])
    expect(p.rules.length).toBe(8)
    expect(p.rules.find((r) => r.column === 'email')!.severity).toBe('warn')
    expect(p.rules.find((r) => r.column === 'email')!.checks[0]).toMatchObject({ k: 'regex' })
  })
  it('reports bad lines and checks', () => {
    const e = parse('foo: banana\nbar between(1,2)\nbaz: between(a, b)\nqux: regex([)\n@table: unique\nx: min_rows(1)').errors
    expect(e).toHaveLength(6)
    expect(e[0]).toMatch(/Unknown check/)
  })
  it('handles open-ended ranges and days', () => {
    const r = parse('a: between(0, )\nb: fresh(2d)').rules
    expect(r[0].checks[0]).toEqual({ k: 'between', min: 0, max: null })
    expect(r[1].checks[0]).toEqual({ k: 'fresh', hours: 48 })
  })
  it('writes dbt with arguments blocks and packages', () => {
    const y = dbt('orders', p.rules)
    expect(y).toContain('  - name: orders')
    expect(y).toContain('          - unique')
    expect(y).toMatch(/accepted_values:\n\s+arguments:\n\s+values: \[new, paid, shipped, cancelled\]/)
    expect(y).toContain("to: ref('customers')")
    expect(y).toContain('dbt_utils.recency')
    expect(y).toContain('dbt_expectations.expect_table_row_count_to_be_between')
    expect(y).toMatch(/expect_column_values_to_match_regex:\n\s+arguments:\n.+\n\s+config:\n\s+severity: warn/)
    expect(y).toContain('metaplane/dbt_expectations')
  })
  it('writes GX, Soda and SQL', () => {
    const g = gx('orders', p.rules, 'postgres')
    expect(g).toContain('ExpectColumnValuesToBeInSet(column="status", value_set=["new", "paid", "shipped", "cancelled"])')
    expect(g).toContain('UnexpectedRowsExpectation')
    const s = soda('orders', p.rules)
    expect(s).toContain('checks for orders:')
    expect(s).toContain('  - duplicate_count(order_id) = 0')
    expect(s).toContain('  - freshness(created_at) < 24h')
    expect(s).toContain('values in (customer_id) must exist in customers (customer_id)')
    expect(s).toMatch(/invalid_count\(email\):\n\s+warn: when > 0\n\s+valid regex:/)
    const q = sqlScript('orders', p.rules, 'snowflake')
    expect(q).toContain("NOT REGEXP_LIKE(email")
    expect(q).toContain('DATEADD(hour, -24, CURRENT_TIMESTAMP())')
    expect(q.match(/UNION ALL/g)!.length).toBe(p.rules.flatMap((r) => r.checks).length - 1)
    expect(sqlScript('orders', p.rules, 'bigquery')).toContain('REGEXP_CONTAINS(email, r')
    expect(sqlScript('orders', p.rules, 'sqlserver')).toMatch(/^-- REGEXP_LIKE needs SQL Server 2025/)
  })
  it('runs the rules on the sample and finds the planted faults', () => {
    const { results, rows } = run(SAMPLE_DATA, p.rules, Date.parse('2026-12-06T13:00:00Z'))
    expect(rows).toBe(8)
    const f = (col: string, check: RegExp) => results.find((r) => r.column === col && check.test(r.check))!
    expect(f('order_id', /unique/)).toMatchObject({ status: 'fail', failures: 1, examples: ['1005'] })
    expect(f('customer_id', /not null/)).toMatchObject({ status: 'fail', failures: 1 })
    expect(f('customer_id', /exists/).status).toBe('skip')
    expect(f('status', /one of/)).toMatchObject({ status: 'fail', examples: ['refunded'] })
    expect(f('amount', /between/)).toMatchObject({ status: 'fail', examples: ['-5.00'] })
    expect(f('email', /matches/)).toMatchObject({ status: 'fail', examples: ['dev@example'] })
    expect(f('created_at', /newest/).status).toBe('pass')
    expect(run(SAMPLE_DATA, p.rules, Date.parse('2026-12-09T13:00:00Z')).results.find((r) => r.column === 'created_at' && /newest/.test(r.check))!.status).toBe('fail')
    expect(f('@table', /row/).status).toBe('pass')
  })
  it('suggests sensible rules from a sample', () => {
    const s = suggest(SAMPLE_DATA)
    expect(s).toContain('@table: min_rows(1)')
    expect(s).toMatch(/^order_id: not_null$/m) // duplicates in the sample, so not unique
    expect(s).toMatch(/^customer_id: ref\(customers\.customer_id\)$/m)
    expect(s).toMatch(/^status: not_null, accepted\(cancelled\|new\|paid\|refunded\|shipped\)$/m)
    expect(s).toMatch(/^amount: not_null$/m) // negative value, so no range
    expect(s).toMatch(/^currency: not_null, accepted\(EUR\|GBP\|USD\), max_length\(3\)$/m)
    expect(s).toMatch(/^created_at: not_null, fresh\(24h\)$/m)
    const clean = suggest('invoice_id,total\n1,10\n2,20\n3,300')
    expect(clean).toMatch(/invoice_id: not_null, unique/)
    expect(clean).toMatch(/total: not_null, between\(0, 500\)/)
    expect(parse(s).errors).toEqual([])
  })
  it('gives advice', () => {
    expect(advice(p, 'postgres')[0].level).toBe('ok')
    const thin = advice(parse('name: not_null'), 'postgres').map((a) => a.text).join(' ')
    expect(thin).toMatch(/No unique check/)
    expect(thin).toMatch(/row-count/)
    expect(thin).toMatch(/freshness/)
    expect(advice(parse('id: unique\n@table: min_rows(1)\nts: fresh(1h)'), 'postgres').some((a) => /ignores nulls/.test(a.text))).toBe(true)
    expect(advice(parse('a: between(10, 1)'), 'postgres').some((a) => /every row fails/.test(a.text))).toBe(true)
    expect(advice(p, 'sqlserver').some((a) => /SQL Server 2025/.test(a.text))).toBe(true)
    expect(advice(p, 'postgres', ['order_id']).some((a) => /Not in the sample/.test(a.text))).toBe(true)
  })
  it('writes GX regex patterns that Python reads back unchanged', () => {
    const out = gx('t', parse('email: regex(^[^@\\s]+@x$)').rules, 'postgres')
    const literal = out.match(/regex=(r?)("(?:[^"\\]|\\.)*")/)!
    expect(literal[1]).toBe('') // a raw string would keep both backslashes
    expect(JSON.parse(literal[2]!)).toBe('^[^@\\s]+@x$')
  })
  it('keeps the schema in SQL, where it is part of the table name', () => {
    const rules = parse('id: not_null').rules
    expect(sqlScript('sales.orders', rules, 'postgres')).toContain('FROM sales.orders WHERE id IS NULL')
    expect(dbt('sales.orders', rules)).toContain('- name: orders')
    expect(soda('sales.orders', rules)).toContain('checks for orders:')
  })
})
