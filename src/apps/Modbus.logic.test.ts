import { describe, expect, it } from 'vitest'
import { crc16, decode, decodeFrame, encode, fromReference, parseRegisters, rtuFrame, tcpFrame, toHex } from './Modbus.logic'

describe('registers', () => {
  it('parses hex words, bytes and decimals', () => {
    expect(parseRegisters('0x4148 0x0000').regs).toEqual([0x4148, 0])
    expect(parseRegisters('41 48 00 00').regs).toEqual([0x4148, 0])
    expect(parseRegisters('41480000').regs).toEqual([0x4148, 0])
    expect(parseRegisters('16712, -1', 'dec').regs).toEqual([16712, 65535])
    expect(parseRegisters('414').error).toBeTruthy()
  })
  it('decodes 12.5 in every word order', () => {
    const d = decode([0x4148, 0x0000])
    expect(d.orders.find((o) => o.order === 'ABCD')!.float32).toBe(12.5)
    expect(decode([0x0000, 0x4148]).orders.find((o) => o.order === 'CDAB')!.float32).toBe(12.5)
    expect(decode([0x4841, 0x0000]).orders.find((o) => o.order === 'BADC')!.float32).toBe(12.5)
    expect(decode([0x0000, 0x4841]).orders.find((o) => o.order === 'DCBA')!.float32).toBe(12.5)
    expect(d.int16).toEqual([16712, 0])
    expect(decode([0xffff]).int16).toEqual([-1])
  })
  it('decodes 32- and 64-bit integers and text', () => {
    expect(decode([0x0001, 0x0002]).orders[0].uint32).toBe(65538)
    expect(decode([0x0002, 0x0001]).orders.find((o) => o.order === 'CDAB')!.uint32).toBe(65538)
    expect(decode([0x4008, 0, 0, 0]).orders[0].float64).toBe(3)
    expect(decode([0x4142, 0x4344]).ascii).toBe('ABCD')
    expect(decode([0x0001]).orders[0].float32).toBeNull()
  })
  it('encodes values back to registers', () => {
    expect(encode(12.5, 'float32', 'ABCD')).toEqual([0x4148, 0])
    expect(encode(12.5, 'float32', 'CDAB')).toEqual([0, 0x4148])
    expect(encode(12.5, 'float32', 'DCBA')).toEqual([0, 0x4841])
    expect(encode(-2, 'int16', 'ABCD')).toEqual([0xfffe])
    expect(encode(70000, 'int16', 'ABCD')).toBeNull()
    for (const o of ['ABCD', 'CDAB', 'BADC', 'DCBA'] as const) expect(decode(encode(230.75, 'float64', o)!).orders.find((x) => x.order === o)!.float64).toBe(230.75)
  })
})

describe('frames', () => {
  it('computes CRC-16/MODBUS', () => {
    expect(crc16([0x01, 0x03, 0x00, 0x00, 0x00, 0x0a])).toBe(0xcdc5) // sent as C5 CD
    expect(toHex(rtuFrame({ unit: 1, fn: 3, address: 0, quantity: 10, values: [] }) as number[])).toBe('01 03 00 00 00 0A C5 CD')
  })
  it('builds TCP frames and writes', () => {
    expect(toHex(tcpFrame({ unit: 1, fn: 3, address: 107, quantity: 3, values: [] }, 1) as number[])).toBe('00 01 00 00 00 06 01 03 00 6B 00 03')
    expect(toHex(rtuFrame({ unit: 17, fn: 16, address: 1, quantity: 0, values: [0x000a, 0x0102] }) as number[]).startsWith('11 10 00 01 00 02 04 00 0A 01 02')).toBe(true)
    expect(rtuFrame({ unit: 1, fn: 3, address: 0, quantity: 200, values: [] })).toMatch(/1–125/)
  })
  it('decodes responses, exceptions and bad CRCs', () => {
    const resp = decodeFrame('01 03 04 41 48 00 00 ' + (() => { const c = crc16([1, 3, 4, 0x41, 0x48, 0, 0]); return `${(c & 255).toString(16)} ${(c >> 8).toString(16)}` })())
    expect('error' in resp).toBe(false)
    const r = resp as Exclude<typeof resp, { error: string }>
    expect(r.ok).toBe(true)
    expect(r.lines.find((l) => l[0] === 'Registers')![1]).toContain('16712 (0x4148)')
    const ex = decodeFrame('01 83 02 C0 F1') as { lines: [string, string][] }
    expect(ex.lines.find((l) => l[0] === 'Exception')![1]).toMatch(/Illegal data address/)
    expect((decodeFrame('01 03 00 00 00 0A 00 00') as { ok: boolean }).ok).toBe(false)
    expect((decodeFrame('00 01 00 00 00 06 01 03 00 6B 00 03') as { kind: string }).kind).toBe('TCP')
  })
  it('converts 40001-style references', () => {
    expect(fromReference(40001)).toEqual({ fn: 3, address: 0, table: 'holding register' })
    expect(fromReference(30010)).toEqual({ fn: 4, address: 9, table: 'input register' })
    expect(fromReference(400100)).toEqual({ fn: 3, address: 99, table: 'holding register' })
  })
})
