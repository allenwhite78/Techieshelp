import { describe, expect, it } from 'vitest'
import { SAMPLE, avro, ddl, glue, infer, jsonSchema, kindOf, primaryKey, pydantic, toSnake, typescript } from './SchemaConvert.logic'

const o = { table: 'orders', snake: true, varcharSlack: 25 }
const s = infer(SAMPLE)
const f = (n: string) => s.fields.find((x) => x.name === n)!

describe('inference', () => {
  it('types JSON values', () => {
    expect(s.records).toBe(2)
    expect(f('orderId').kind).toBe('uuid')
    expect(f('orderId').unique).toBe(true)
    expect(f('customerId').kind).toBe('integer')
    expect(f('orderDate').kind).toBe('date')
    expect(f('placedAt').kind).toBe('timestamp')
    expect(f('total').kind).toBe('float')
    expect(f('giftWrap').kind).toBe('boolean')
    expect(f('store')).toMatchObject({ kind: 'string', nullable: true })
    expect(f('promoCode')).toMatchObject({ optional: true, nullable: true })
    expect(f('shipping')).toMatchObject({ kind: 'object', optional: true })
    expect(f('lines').items?.kind).toBe('object')
    expect(f('lines').items?.fields?.map((x) => x.name)).toEqual(['sku', 'qty', 'price'])
  })
  it('types CSV text by content and handles other delimiters', () => {
    const c = infer('id;name;amount;joined;active\n1;"Smith; J";10.50;2026-01-02;true\n2;Fabrikam;7.25;;false')
    expect(c.format).toBe('csv')
    expect(c.fields.map((x) => x.kind)).toEqual(['integer', 'string', 'decimal', 'date', 'boolean'])
    expect(c.fields[3].nullable).toBe(true)
    expect(c.fields[1].samples).toContain('Smith; J')
    expect(c.fields[2]).toMatchObject({ precision: 4, scale: 2 })
    expect(infer('code\n007\n012').fields[0].kind).toBe('string') // leading zeros
  })
  it('widens mixed values and flags them', () => {
    const m = infer('[{"a":1},{"a":2.5},{"b":"x"}]')
    expect(m.fields[0]).toMatchObject({ kind: 'float', optional: true })
    const t = infer('[{"a":1},{"a":"one"}]')
    expect(t.fields[0]).toMatchObject({ kind: 'string', mixed: ['integer', 'string'] })
  })
  it('reads NDJSON and reports bad lines', () => {
    const n = infer('{"a":1}\n{"a":2}\nnot json')
    expect(n).toMatchObject({ format: 'ndjson', records: 2 })
    expect(n.errors[0]).toMatch(/Line 3/)
    expect(kindOf(2 ** 40)).toBe('bigint')
    expect(kindOf('2026-12-06T10:00:00+01:00')).toBe('timestamp')
  })
  it('picks a primary key', () => {
    expect(primaryKey(infer('[{"id":1,"x":1},{"id":2,"x":1}]').fields)?.name).toBe('id')
    expect(primaryKey(infer('[{"id":1},{"id":1}]').fields)).toBeUndefined()
  })
})

describe('outputs', () => {
  it('writes DDL for each database', () => {
    const pg = ddl(s, 'postgres', o)
    expect(pg).toContain('CREATE TABLE orders (')
    expect(pg).toContain('order_id uuid NOT NULL')
    expect(pg).toContain('placed_at timestamptz NOT NULL')
    expect(pg).toContain('shipping jsonb')
    expect(pg).toContain('  store varchar(32),')
    expect(ddl(infer('[{"user":"a"}]'), 'postgres', o)).toContain('"user" varchar(16)')
    const ms = ddl(s, 'sqlserver', o)
    expect(ms).toContain('[order_id] uniqueidentifier NOT NULL')
    expect(ms).toContain('[gift_wrap] bit NOT NULL')
    const bq = ddl(s, 'bigquery', o)
    expect(bq).toContain('`lines` ARRAY<STRUCT<sku STRING, qty INT64, price FLOAT64>>')
    expect(ddl(s, 'snowflake', o)).toContain('shipping OBJECT')
  })
  it('writes Avro with nullable unions and logical types', () => {
    const a = JSON.parse(avro(s, o))
    expect(a.name).toBe('Orders')
    const fld = (n: string) => a.fields.find((x: { name: string }) => x.name === n)
    expect(fld('order_id').type).toEqual({ type: 'string', logicalType: 'uuid' })
    expect(fld('store').type[0]).toBe('null')
    expect(fld('order_date').type).toEqual({ type: 'int', logicalType: 'date' })
    expect(fld('lines').type.items.type).toBe('record')
  })
  it('writes Glue/Hive types', () => {
    const g = glue(s, o)
    expect(g).toContain('`lines` array<struct<sku:string,qty:int,price:double>>')
    expect(g).toContain('STORED AS PARQUET')
    expect(JSON.parse(g.slice(g.indexOf('{'))).StorageDescriptor.Columns.length).toBe(s.fields.length)
  })
  it('writes JSON Schema, Pydantic and TypeScript', () => {
    const j = JSON.parse(jsonSchema(s, o))
    expect(j.required).toContain('orderId')
    expect(j.required).not.toContain('promoCode')
    expect(j.properties.store.type).toEqual(['string', 'null'])
    const py = pydantic(s, o)
    expect(py).toContain('class Orders(BaseModel):')
    expect(py).toContain('order_id: UUID = Field(alias="orderId")')
    expect(py).toContain('store: str | None = None')
    expect(py).toContain('lines: list[OrdersLines]')
    const ts = typescript(s, o)
    expect(ts).toContain('export interface Orders {')
    expect(ts).toContain('promoCode?: string')
    expect(ts).toContain('store: string | null')
    expect(toSnake('orderID2x')).toBe('order_id2x')
  })
})
