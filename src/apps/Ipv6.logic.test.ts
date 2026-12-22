import { describe, expect, it } from 'vitest'
import { addressType, expandIpv6, fmtPrefix, formatIpv6, nibbleBits, parseIpv6, parsePrefix, plan, subnet, type Prefix } from './Ipv6.logic'

describe('IPv6 planner', () => {
  it('parses and formats per RFC 5952', () => {
    expect(formatIpv6(parseIpv6('2001:0db8:0000:0000:0000:ff00:0042:8329')!)).toBe('2001:db8::ff00:42:8329')
    expect(formatIpv6(parseIpv6('2001:db8:0:0:1:0:0:1')!)).toBe('2001:db8::1:0:0:1')
    expect(formatIpv6(parseIpv6('2001:db8:0:1:1:1:1:1')!)).toBe('2001:db8:0:1:1:1:1:1')
    expect(formatIpv6(parseIpv6('::')!)).toBe('::')
    expect(expandIpv6(parseIpv6('::1')!)).toBe('0000:0000:0000:0000:0000:0000:0000:0001')
    expect(formatIpv6(parseIpv6('::ffff:192.0.2.1')!)).toBe('::ffff:192.0.2.1')
    for (const bad of ['1::2::3', '12345::', 'g::1', '1:2:3:4:5:6:7']) expect(parseIpv6(bad)).toBeNull()
  })
  it('masks prefixes and makes subnets', () => {
    const p = parsePrefix('2001:db8:abcd:12::1/48') as Prefix
    expect(fmtPrefix(p)).toBe('2001:db8:abcd::/48')
    expect(fmtPrefix(subnet(p, 56, 3))).toBe('2001:db8:abcd:300::/56')
    expect(fmtPrefix(subnet(subnet(p, 56, 3), 64, 0x10))).toBe('2001:db8:abcd:310::/64')
    expect(parsePrefix('2001:db8::/129')).toHaveProperty('error')
  })
  it('plans nibble-aligned sites', () => {
    expect(nibbleBits(1)).toBe(0)
    expect(nibbleBits(12)).toBe(4)
    expect(nibbleBits(17)).toBe(8)
    const p = parsePrefix('2001:db8:abcd::/48') as Prefix
    expect(plan(p, 12, 50)).toMatchObject({ siteLen: 52, maxVlans: 4096n })
    expect(plan(p, 200, 10)).toMatchObject({ siteLen: 56, maxVlans: 256n })
    expect(plan(parsePrefix('2001:db8:1:ff00::/56') as Prefix, 20, 10).error).toMatch(/only holds 1 /)
    expect(plan(parsePrefix('2001:db8:1:ff00::/56') as Prefix, 10, 20).error).toMatch(/only holds 16 /)
  })
  it('classifies addresses', () => {
    expect(addressType(parseIpv6('fe80::1')!)).toMatch(/Link-local/)
    expect(addressType(parseIpv6('fd12:3456::1')!)).toMatch(/Unique local/)
    expect(addressType(parseIpv6('2606:4700::1111')!)).toMatch(/Global/)
    expect(addressType(parseIpv6('2001:db8::1')!)).toMatch(/Documentation/)
    // RFC 9637 (2024) added 3fff::/20: 3fff:0000 to 3fff:0fff
    expect(addressType(parseIpv6('3fff:fff::1')!)).toMatch(/Documentation/)
    expect(addressType(parseIpv6('3fff:1000::1')!)).toMatch(/Global/)
    expect(addressType(parseIpv6('::ffff:192.0.2.1')!)).toMatch(/IPv4-mapped/)
  })
})
