import { describe, expect, it } from 'vitest'
import { applyList, listHref, readListParams } from './listing'

const items = [
  { n: 'a', date: '2026-01-01', audiences: ['architect'], dl: 5 },
  { n: 'b', date: '2026-03-01', audiences: ['administrator'], editorsPick: true, editorsPickOrder: 20, dl: 1 },
  { n: 'c', date: '2026-02-01', audiences: ['architect', 'security'], editorsPick: true, editorsPickOrder: 10, dl: 9 },
  { n: 'd', date: '2026-04-01', audiences: [], dl: 0 },
]
const date = (i: (typeof items)[number]) => i.date
const downloads = (i: (typeof items)[number]) => i.dl

describe('readListParams', () => {
  it('defaults and validates', () => {
    expect(readListParams({}, ['recommended', 'newest'])).toEqual({ sort: 'recommended', audience: null, isDefault: true })
    expect(readListParams({ sort: 'downloads', for: 'nobody' }, ['recommended', 'newest'])).toEqual({ sort: 'recommended', audience: null, isDefault: false })
    expect(readListParams({ sort: 'newest', for: 'architect' }, ['recommended', 'newest']).audience).toBe('architect')
  })
})

describe('applyList', () => {
  it('puts Editor’s picks first in their order, then keeps the usual order', () => {
    expect(applyList(items, readListParams({}, ['recommended']), { date }).map((i) => i.n)).toEqual(['c', 'b', 'a', 'd'])
  })
  it('sorts newest first', () => {
    expect(applyList(items, readListParams({ sort: 'newest' }, ['recommended', 'newest']), { date }).map((i) => i.n)).toEqual(['d', 'b', 'c', 'a'])
  })
  it('sorts by downloads', () => {
    expect(applyList(items, readListParams({ sort: 'downloads' }, ['recommended', 'downloads']), { date, downloads }).map((i) => i.n)).toEqual(['c', 'a', 'b', 'd'])
  })
  it('filters by audience', () => {
    expect(applyList(items, readListParams({ for: 'architect' }, ['recommended']), { date }).map((i) => i.n)).toEqual(['c', 'a'])
  })
})

describe('listHref', () => {
  it('drops defaults', () => {
    expect(listHref('/apps', { sort: 'newest' }, { sort: 'recommended' })).toBe('/apps')
    expect(listHref('/apps', { category: 'iot' }, { for: 'engineer' })).toBe('/apps?category=iot&for=engineer')
  })
})
