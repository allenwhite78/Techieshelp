import { describe, expect, it } from 'vitest'
import { calendarData } from './data'
import { findProduct, productLifecycle, upcoming } from './mcp'

const data = calendarData(new Date('2026-12-14T00:00:00Z'))

describe('IT Calendar MCP answers', () => {
  it('finds products by name, id and with a version', () => {
    const a = findProduct('windows server 2016', data.products)
    expect('product' in a && a.product.id).toBe('windows-server')
    expect('product' in a && a.cycle).toBeTruthy()
    expect('error' in findProduct('no such product here', data.products)).toBe(true)
  })
  it('lists upcoming dates for a product and a category, with the data date', () => {
    const t = upcoming(data, { product: 'Windows Server', withinDays: 900 }, '2026-12-14')
    expect(t).toMatch(/Windows Server 2016, end of support/)
    expect(t).toMatch(/Dates as of 2026-12-14/)
    expect(upcoming(data, { category: 'database', withinDays: 365 }, '2026-12-14')).not.toMatch(/^Error/)
    expect(upcoming(data, { category: 'nope' }, '2026-12-14')).toMatch(/^Error: unknown category/)
  })
  it('gives a product lifecycle, or one version', () => {
    expect(productLifecycle(data, 'PostgreSQL', '2026-12-14')).toMatch(/^PostgreSQL .*versions?\./)
    // Any version will do: a fixed one fails the test when it's too old for the calendar to keep.
    const newest = data.products.find((p) => p.id === 'postgresql')!.cycles.map((c) => Number(c.id)).sort((a, b) => b - a)[0]
    expect(productLifecycle(data, `PostgreSQL ${newest}`, '2026-12-14')).toMatch(/1 version\./)
  })
})
