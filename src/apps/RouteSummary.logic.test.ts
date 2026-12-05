import { describe, expect, it } from 'vitest'
import { SAMPLE, cidr, parse, rangeToCidrs, redundant, summarise, supernet } from './RouteSummary.logic'

const sum = (t: string) => summarise(parse(t).nets).map((x) => cidr(x.start, x.prefix))

describe('route summarisation', () => {
  it('collapses four /24s into a /22', () => {
    expect(sum('10.0.0.0/24\n10.0.1.0/24\n10.0.2.0/24\n10.0.3.0/24')).toEqual(['10.0.0.0/22'])
  })
  it('does not over-summarise a range that is not aligned', () => {
    expect(sum('10.0.1.0/24\n10.0.2.0/24')).toEqual(['10.0.1.0/24', '10.0.2.0/24'])
  })
  it('handles the sample', () => {
    expect(sum(SAMPLE)).toEqual(['10.20.0.0/22', '10.20.4.0/23', '10.20.6.0/24', '172.16.8.0/21', '192.168.100.0/24'])
  })
  it('supernet with extra space', () => {
    const s = supernet(parse('10.0.1.0/24\n10.0.2.0/24').nets)!
    expect(cidr(s.start, s.prefix)).toBe('10.0.0.0/22')
    expect(s.extra).toBe(512)
  })
  it('fixes host bits, flags junk and finds redundant routes', () => {
    const p = parse('10.1.1.7/24\nhello\n10.0.0.0/33\n10.1.1.128/25')
    expect(p.fixed).toEqual([{ from: '10.1.1.7/24', to: '10.1.1.0/24' }])
    expect(p.errors.length).toBe(2)
    expect(redundant(p.nets)).toEqual(['10.1.1.128/25'])
  })
  it('edge cases: /0, /32 and the whole space', () => {
    expect(sum('0.0.0.0/0\n10.0.0.0/8')).toEqual(['0.0.0.0/0'])
    expect(sum('192.0.2.1')).toEqual(['192.0.2.1/32'])
    expect(rangeToCidrs(0, 2 ** 32 - 1)).toEqual([{ start: 0, prefix: 0 }])
    expect(sum('255.255.255.254/32\n255.255.255.255/32')).toEqual(['255.255.255.254/31'])
  })
})
