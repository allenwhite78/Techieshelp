import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, blocks, canvasHtml, checks, completeness, markdown, odps, ports } from './DataProduct.logic'

describe('data product canvas', () => {
  it('parses ports with types and contracts', () => {
    const p = ports(SAMPLE.outputs, true)
    expect(p).toHaveLength(4)
    expect(p[0]).toEqual({ name: 'customer_profile', type: 'table', detail: 'curated.customer_profile', contract: 'cust-profile v1' })
    expect(p[2]).toMatchObject({ type: 'api', detail: 'https://api.contoso.example/customers', contract: '' })
    expect(ports('raw: some thing', true)[0]).toMatchObject({ type: '', detail: 'some thing' })
  })
  it('builds twelve blocks and scores completeness', () => {
    expect(blocks(SAMPLE)).toHaveLength(12)
    expect(completeness(SAMPLE).pct).toBe(100)
    const e = completeness(EMPTY)
    expect(e.pct).toBe(0)
    expect(e.missing).toContain('Owner')
  })
  it('flags the gaps that matter', () => {
    const s = checks(SAMPLE, new Date('2026-12-07'))
    expect(s.some((a) => /without a data contract: customer_events, customer_api/.test(a.text))).toBe(true)
    expect(s.every((a) => !/No owner|No named consumers/.test(a.text))).toBe(true)
    const e = checks({ ...EMPTY, pii: true, classification: 'public', status: 'active' }).map((a) => a.text).join(' ')
    for (const re of [/No owner/, /No named consumers/, /No output ports/, /No quality rules/, /no retention/, /Marked public/, /no support channel/, /No review date/]) expect(e).toMatch(re)
    expect(checks(SAMPLE, new Date('2027-07-01')).some((a) => /has passed/.test(a.text))).toBe(true)
    const clean = { ...SAMPLE, outputs: 'customer_profile: table: curated.customer_profile (contract cust-profile v1)' }
    expect(checks(clean, new Date('2026-12-07'))[0].level).toBe('ok')
  })
  it('writes Markdown, ODPS and printable HTML', () => {
    const md = markdown(SAMPLE)
    expect(md).toContain('# Customer 360')
    expect(md).toContain('## Output ports')
    expect(md).toContain('- customer_profile [table]: curated.customer_profile (contract cust-profile v1)')
    const y = odps(SAMPLE)
    expect(y).toMatch(/^apiVersion: v1\.1\.0\nkind: DataProduct/)
    expect(y).toContain('status: active')
    expect(y).toContain('    type: tables')
    expect(y).toContain('    contractId: cust-profile v1')
    expect(y).toContain('    contractId: TODO')
    expect(y).toContain('url: mailto:customer-data@contoso.example')
    expect(y).toContain('      role: owner')
    expect(y).toContain('    value: 1850')
    const h = canvasHtml({ ...SAMPLE, name: 'A <b> & C' })
    expect(h).toContain('A &lt;b&gt; &amp; C')
    expect(h).toContain('size: A3 landscape')
    expect(h.match(/<section/g)).toHaveLength(12)
  })
})
