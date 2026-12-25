import { describe, expect, it } from 'vitest'
import { checkIp } from './ReverseDns.logic'
import { ipScope, parseIp, reverseName } from './kit/doh'

describe('reverse DNS', () => {
  it('builds the names in RFC 1035 and RFC 3596', () => {
    expect(reverseName(parseIp('10.2.0.52')!)).toBe('52.0.2.10.in-addr.arpa')
    expect(reverseName(parseIp('4321:0:1:2:3:4:567:89ab')!)).toBe('b.a.9.8.7.6.5.0.4.0.0.0.3.0.0.0.2.0.0.0.1.0.0.0.0.0.0.0.1.2.3.4.ip6.arpa')
  })
  it('knows the special-purpose ranges', async () => {
    expect(ipScope(parseIp('3fff::1')!)).toBe('documentation')
    expect(ipScope(parseIp('198.19.0.1')!)).toBe('other')
    expect(ipScope(parseIp('198.20.0.1')!)).toBe('public')
    const r = await checkIp('198.18.0.1', parseIp('198.18.0.1'), async () => { throw new Error('no lookup expected') })
    expect(r.notes[0]).toBe('This is a special-purpose address, so it has no public reverse DNS.')
  })
})
