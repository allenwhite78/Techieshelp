import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { EMPTY, SAMPLE, checks, dbt, guessPii, importColumns, markdown, ruleSql, sqlChecks, yaml, type Spec } from './DataContract.logic'

describe('data contract', () => {
  it('writes ODCS v3.2.0 YAML that parses', () => {
    const doc = parse(yaml(SAMPLE))
    expect(doc.apiVersion).toBe('v3.2.0')
    expect(doc.kind).toBe('DataContract')
    expect(doc.id).toBe('contoso-retail-store-orders')
    expect(doc.servers[0]).toMatchObject({ type: 'snowflake', account: 'example-account', database: 'ANALYTICS', schema: 'SALES' })
    const props = doc.schema[0].properties
    expect(props).toHaveLength(8)
    expect(props[0]).toMatchObject({ name: 'order_id', logicalType: 'string', physicalType: 'VARCHAR(36)', primaryKey: true, required: true })
    expect(props[1].tags).toEqual(['pii'])
    expect(props[0].quality[0]).toMatchObject({ type: 'sql', dimension: 'uniqueness', mustBe: 0 })
    expect(doc.schema[0].quality[0].mustBeGreaterOrEqualTo).toBe(1000)
    expect(doc.slaProperties[0]).toMatchObject({ property: 'latency', value: 6, unit: 'h' })
    expect(doc.team).toMatchObject({ name: 'Retail Data Team', members: [{ username: 'retail-data@contoso.example.com', role: 'owner' }, { username: 'sales.operations', role: 'data steward' }] })
    expect(props[4].enum).toEqual(['placed', 'completed', 'cancelled', 'refunded'].map((value) => ({ value })))
    expect(props[5].logicalType).toBe('timestamp')
  })
  it('still writes v3.0.2 for tools that need it', () => {
    const doc = parse(yaml(SAMPLE, '', 'v3.0.2'))
    expect(doc.apiVersion).toBe('v3.0.2')
    expect(doc.team.map((m: { role: string }) => m.role)).toEqual(['owner', 'data steward'])
    expect(doc.team.every((m: { username?: string }) => m.username)).toBe(true)
    expect(doc.schema[0].properties[4].enum).toBeUndefined()
    expect(doc.schema[0].properties[5].logicalType).toBe('date')
  })
  it('keeps numeric allowed values as numbers', () => {
    const d = parse(yaml({ ...SAMPLE, columns: [{ ...SAMPLE.columns[7], allowed: '1, 2, 2' }, { ...SAMPLE.columns[3], allowed: '1, yes' }] }))
    expect(d.schema[0].properties[0].enum).toEqual([{ value: 1 }, { value: 2 }])
    expect(d.schema[0].properties[1].enum).toEqual([{ value: '1' }, { value: 'yes' }])
  })
  it('quotes risky YAML scalars', () => {
    const d = parse(yaml({ ...SAMPLE, version: '1.0', columns: [{ ...SAMPLE.columns[0], example: 'yes', description: 'a: b # c' }] }))
    expect(d.version).toBe('1.0')
    expect(d.schema[0].properties[0].examples[0]).toBe('yes')
    expect(d.schema[0].properties[0].description).toBe('a: b # c')
  })
  it('makes dialect-specific freshness SQL', () => {
    const r = { kind: 'fresh' as const, column: 'order_ts', value: '6', severity: 'error' as const, description: '' }
    expect(ruleSql({ ...SAMPLE, server: 'bigquery' }, r).sql).toMatch(/TIMESTAMP_DIFF/)
    expect(ruleSql({ ...SAMPLE, server: 'postgres' }, r).sql).toMatch(/EXTRACT\(EPOCH/)
    expect(ruleSql({ ...SAMPLE, server: 'sqlserver' }, r).sql).toMatch(/DATEDIFF\(hour/)
  })
  it('uses the column’s allowed values', () => {
    expect(ruleSql(SAMPLE, { kind: 'allowed', column: 'status', value: '', severity: 'error', description: '' }).sql).toContain("NOT IN ('placed', 'completed', 'cancelled', 'refunded')")
  })
  it('writes dbt tests', () => {
    const d = parse(dbt(SAMPLE))
    const cols = d.models[0].columns
    expect(cols[0].data_tests).toEqual(['not_null', 'unique'])
    expect(cols[4].data_tests[1]).toEqual({ accepted_values: { arguments: { values: ['placed', 'completed', 'cancelled', 'refunded'] } } })
    expect(d.models[0].config.contract.enforced).toBe(true)
  })
  it('imports a CREATE TABLE', () => {
    const r = importColumns('CREATE TABLE sales.orders (\n id uuid PRIMARY KEY,\n email varchar(200) NOT NULL,\n total numeric(10,2),\n created_at timestamptz NOT NULL\n)')
    expect(r.columns.map((c) => [c.name, c.type, c.pk, c.required, c.pii])).toEqual([['id', 'uuid', true, true, false], ['email', 'string', false, true, true], ['total', 'decimal', false, false, false], ['created_at', 'timestamp', false, true, false]])
  })
  it('imports sample JSON', () => {
    const r = importColumns('[{"id":1,"email":"a@example.com","ok":true},{"id":2,"email":"b@example.com","ok":false}]')
    expect(r.columns.map((c) => c.name)).toEqual(['id', 'email', 'ok'])
    expect(r.columns[0].pk).toBe(true)
    expect(r.columns[1].pii).toBe(true)
  })
  it('guesses personal data from names', () => {
    expect(guessPii('customerEmail')).toBe(true)
    expect(guessPii('post_code')).toBe(true)
    expect(guessPii('order_total')).toBe(false)
  })
  it('checks for owner, key and misclassified personal data', () => {
    const t = checks({ ...EMPTY, columns: [{ ...SAMPLE.columns[1], pk: false, classification: 'internal' }] }).map((c) => c.text).join(' ')
    expect(t).toMatch(/No owner/)
    expect(t).toMatch(/No primary key/)
    expect(t).toMatch(/personal data but is classified internal/)
    expect(checks(SAMPLE).some((c) => c.level === 'warn')).toBe(false)
  })
  it('writes Markdown and SQL', () => {
    expect(markdown(SAMPLE)).toMatch(/\| customer_id \| string \| Yes \|  \| confidential \(personal data\)/)
    expect(sqlChecks(SAMPLE)).toMatch(/GROUP BY order_id HAVING COUNT\(\*\) > 1/)
  })
})

describe('server block', () => {
  // Required fields per server type in the ODCS v3.0.2 JSON Schema (checked December 2026).
  const REQUIRED: Record<Spec['server'], string[]> = {
    postgres: ['host', 'port', 'database', 'schema'], snowflake: ['account', 'database', 'schema'], bigquery: ['project', 'dataset'],
    databricks: ['catalog', 'schema'], s3: ['location'], sqlserver: ['host', 'database', 'schema'], redshift: ['database', 'schema'],
  }
  for (const server of Object.keys(REQUIRED) as Spec['server'][]) {
    it(`${server} carries every required field, with or without a location`, () => {
      for (const location of ['', 'ANALYTICS.SALES']) {
        const doc = parse(yaml({ ...SAMPLE, server, location }, '2026-12-18T00:00:00Z')) as { servers: Record<string, unknown>[] }
        for (const k of REQUIRED[server]) expect(doc.servers[0][k], `${server} ${k}`).toBeDefined()
      }
    })
  }
  it('an empty contract still writes a string purpose and a properties list', () => {
    const doc = parse(yaml({ ...EMPTY, name: 'x' }, '2026-12-18T00:00:00Z')) as { description: { purpose: unknown }; schema: { properties: unknown }[] }
    expect(doc.description.purpose).toBe('')
    expect(doc.schema[0].properties).toEqual([])
  })
  it('never copies a personal value from sample data into the contract, or promises uniqueness by chance', () => {
    const { columns } = importColumns('order_id,email,total\n1,ann@contoso.com,10.5\n2,bo@contoso.com,11')
    expect(columns.map((c) => [c.name, c.unique, c.example])).toEqual([['order_id', true, '1'], ['email', false, ''], ['total', false, '10.5']])
  })
})
