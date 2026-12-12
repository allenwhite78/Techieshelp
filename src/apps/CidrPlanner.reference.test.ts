import { describe, expect, it } from 'vitest'
import { examples, rows } from './CidrPlanner.reference'

describe('subnet calculator reference', () => {
  it('has correct masks and host counts', () => {
    const by = Object.fromEntries(rows().map((r) => [r.prefix, r]))
    expect(by[24]).toMatchObject({ mask: '255.255.255.0', wildcard: '0.0.0.255', total: 256, usable: 254 })
    expect(by[26]).toMatchObject({ mask: '255.255.255.192', usable: 62 })
    expect(by[30]).toMatchObject({ mask: '255.255.255.252', usable: 2 })
    expect(by[31]?.usable).toBe(2)
    expect(by[32]?.usable).toBe(1)
    expect(by[8]?.mask).toBe('255.0.0.0')
  })
  it('works the /24, /26 and /30 examples', () => {
    const [a, b, c] = examples()
    expect(a!.info).toMatchObject({ network: '192.168.10.0', first: '192.168.10.1', last: '192.168.10.254', broadcast: '192.168.10.255' })
    expect(b!.info).toMatchObject({ network: '192.168.10.64', first: '192.168.10.65', last: '192.168.10.126', broadcast: '192.168.10.127' })
    expect(c!.info).toMatchObject({ network: '10.0.0.8', first: '10.0.0.9', last: '10.0.0.10', broadcast: '10.0.0.11', usableHosts: 2 })
  })
})
