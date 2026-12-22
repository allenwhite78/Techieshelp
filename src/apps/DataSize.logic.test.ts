import { describe, expect, it } from 'vitest'
import { UNITS, convert, parseNumber, parseSize } from './DataSize.logic'

const u = (k: string) => UNITS.find((x) => x.key === k)!
const bits = (s: string) => { const r = parseSize(s); if ('error' in r) throw new Error(r.error); return r.bits }

describe('data sizes', () => {
  it('reads decimal, binary, bits and rates', () => {
    expect(bits('1 KB')).toBe(8000)
    expect(bits('1 KiB')).toBe(8192)
    expect(bits('1 Mb')).toBe(1e6)
    expect(bits('100 Mbps')).toBe(1e8)
    expect(bits('1 MB/s')).toBe(8e6)
    expect(bits('2 bytes')).toBe(16)
    expect(bits('4096')).toBe(4096 * 8)
    expect(bits('1,000 GB')).toBe(8e12)
  })
  it('a 1 TB drive is about 931 GiB', () => {
    expect(convert(bits('1 TB'), u('GiB'))).toBeCloseTo(931.32, 2)
  })
  it('rejects junk', () => {
    expect('error' in parseSize('')).toBe(true)
    expect('error' in parseSize('12 parsecs')).toBe(true)
    expect('error' in parseSize('GB 12')).toBe(true)
  })
})

describe('number bases', () => {
  it('auto-detects and converts', () => {
    const r = parseNumber('0xFF', 'auto')
    if ('error' in r) throw new Error()
    expect(r.dec).toBe('255')
    expect(r.bin).toBe('11111111')
    expect(r.ipv4).toBe('0.0.0.255')
  })
  it('IPv4 to integer and signed 32-bit', () => {
    const r = parseNumber('192.168.1.10', 'auto')
    if ('error' in r) throw new Error()
    expect(r.dec).toBe('3232235786')
    expect(r.signed32).toBe('-1062731510')
    expect(r.hex).toBe('0xC0A8010A')
  })
  it('validates digits and size', () => {
    expect('error' in parseNumber('102', 'bin')).toBe(true)
    expect('error' in parseNumber('300.1.1.1', 'ipv4')).toBe(true)
    expect('error' in parseNumber('f'.repeat(33), 'hex')).toBe(true)
    const r = parseNumber('f'.repeat(32), 'hex')
    expect('error' in r).toBe(false)
  })
  it('only strips the prefix of the base that was picked', () => {
    expect(parseNumber('0b11', 'hex')).toMatchObject({ dec: String(0x0b11) })
    expect(parseNumber('0b11', 'bin')).toMatchObject({ dec: '3' })
    expect(parseNumber('0x10', 'dec')).toHaveProperty('error')
    expect(parseNumber('1.2.3.', 'ipv4')).toHaveProperty('error')
  })
})
