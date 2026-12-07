// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { readHash, readQuery, toQueryString, urlHas } from './url-state'

const DEF = { cidr: '10.0.0.0/16', p: 'azure', n: 4, on: false }

describe('URL state', () => {
  afterEach(() => window.history.replaceState(null, '', '/'))

  it('round-trips state through a query string, skipping defaults', () => {
    const qs = toQueryString({ ...DEF, p: 'aws', n: 8 }, DEF)
    expect(qs).toBe('p=aws&n=8&v=1')
    expect(readQuery(DEF, Object.fromEntries(new URLSearchParams(qs)))).toEqual({ ...DEF, p: 'aws', n: 8 })
    expect(toQueryString(DEF, DEF)).toBe('')
  })

  it('reads state from the fragment and ignores plain anchors', () => {
    window.history.replaceState(null, '', '/apps/subnet#p=gcp&n=2&v=1')
    expect(readHash()).toEqual({ p: 'gcp', n: '2', v: '1' })
    expect(urlHas({}, 'p')).toBe(true)
    expect(urlHas({}, 'cidr')).toBe(false)
    expect(urlHas({ cidr: '10.1.0.0/16' }, 'cidr')).toBe(true)
    window.history.replaceState(null, '', '/apps/subnet#how-it-works')
    expect(readHash()).toEqual({})
  })

  it('coerces bad values back to defaults', () => {
    expect(readQuery(DEF, { n: 'abc', on: '1', p: 'x'.repeat(3000) })).toMatchObject({ n: 4, on: true })
    expect(readQuery(DEF, { p: 'x'.repeat(3000) }).p.length).toBe(2000)
  })
})
