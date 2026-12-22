import { describe, expect, it } from 'vitest'
import { decodeReqs, encodeReqs, intToIp, parseCidr, plan, prefixFor, subnetInfo, toCsv, type Cidr } from './CidrPlanner.logic'

describe('parseCidr', () => {
  it('parses and normalises to the network address', () => {
    const c = parseCidr('10.20.5.9/16')
    expect(typeof c).toBe('object')
    if (typeof c === 'object') expect(intToIp(c.base)).toBe('10.20.0.0')
  })
  it('gives plain-English errors', () => {
    expect(parseCidr('10.0.0.0/33')).toMatch(/between \/0 and \/32/)
    expect(parseCidr('300.0.0.0/8')).toMatch(/0 and 255/)
    expect(parseCidr('hello')).toMatch(/Invalid CIDR/)
    expect(parseCidr('10.0.0.0')).toMatch(/prefix length/)
    expect(parseCidr('')).toMatch(/Enter an address/)
  })
  it('handles /0 and /32', () => {
    const z = parseCidr('1.2.3.4/0')
    if (typeof z === 'object') expect(z.base).toBe(0)
    const h = parseCidr('1.2.3.4/32')
    if (typeof h === 'object') expect(intToIp(h.base)).toBe('1.2.3.4')
  })
})

describe('prefixFor', () => {
  it('allows for cloud reserved addresses', () => {
    expect(prefixFor(200, 'azure')).toBe(24) // 251 usable
    expect(prefixFor(60, 'azure')).toBe(25) // /26 gives 59
    expect(prefixFor(59, 'azure')).toBe(26)
    expect(prefixFor(1, 'aws')).toBe(28) // AWS minimum
    expect(prefixFor(1, 'azure')).toBe(29)
    expect(prefixFor(2, 'generic')).toBe(30)
  })
})

describe('plan', () => {
  it('packs largest first with no overlaps', () => {
    const c = parseCidr('10.20.0.0/16')
    if (typeof c !== 'object') throw new Error()
    const r = plan(c.base, c.prefix, [
      { id: 1, name: 'a', hosts: 200 },
      { id: 2, name: 'b', hosts: 60 },
      { id: 3, name: 'c', hosts: 50 },
      { id: 4, name: 'd', hosts: 20 },
    ], 'azure')
    expect(r.allocs.map((a) => `${intToIp(a.start)}/${a.prefix}`)).toEqual(['10.20.0.0/24', '10.20.1.0/25', '10.20.1.128/26', '10.20.1.192/27'])
    expect(toCsv(r.allocs, 'azure').split('\n')[1]).toBe('a,10.20.0.0/24,10.20.0.4,10.20.0.254,251')
  })
  it('flags subnets that do not fit', () => {
    const c = parseCidr('10.0.0.0/28')
    if (typeof c !== 'object') throw new Error()
    const r = plan(c.base, c.prefix, [{ id: 1, name: 'big', hosts: 100 }], 'generic')
    expect(r.allocs[0].start).toBe(-1)
  })
})

describe('subnetInfo', () => {
  it('computes masks, wildcards and ranges', () => {
    const c = parseCidr('192.168.10.77/26')
    if (typeof c !== 'object') throw new Error()
    const i = subnetInfo(c)
    expect(i).toMatchObject({ network: '192.168.10.64', broadcast: '192.168.10.127', mask: '255.255.255.192', wildcard: '0.0.0.63', first: '192.168.10.65', last: '192.168.10.126', usableHosts: 62, kind: 'Private (RFC 1918)', hostBitsSet: true })
  })
  it('handles /31 and /32', () => {
    const a = parseCidr('10.0.0.0/31'), b = parseCidr('10.0.0.5/32')
    if (typeof a !== 'object' || typeof b !== 'object') throw new Error()
    expect(subnetInfo(a).usableHosts).toBe(2)
    expect(subnetInfo(b)).toMatchObject({ usableHosts: 1, first: '10.0.0.5', last: '10.0.0.5', wildcard: '0.0.0.0' })
  })
})

describe('URL encoding', () => {
  it('round-trips subnet requests', () => {
    const reqs = [{ id: 1, name: 'snet-app', hosts: 200 }, { id: 2, name: 'GatewaySubnet', hosts: 20 }]
    expect(decodeReqs(encodeReqs(reqs)).map(({ name, hosts }) => ({ name, hosts }))).toEqual(reqs.map(({ name, hosts }) => ({ name, hosts })))
  })
  it('names special-purpose ranges, and says when a block mixes them with public space', () => {
    const kind = (c: string) => subnetInfo(parseCidr(c) as Cidr).kind
    expect(kind('203.0.113.0/24')).toMatch(/Documentation/)
    expect(kind('198.18.4.0/24')).toMatch(/Benchmark/)
    expect(kind('10.0.0.0/7')).toBe('Mixed: public, and Private (RFC 1918)')
    expect(kind('172.32.0.0/16')).toBe('Public')
    expect(kind('0.0.0.0/0')).toMatch(/^Mixed/)
  })
})
