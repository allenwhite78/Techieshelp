import { describe, expect, it } from 'vitest'
import { LineAssembler, encodeInput, formatLog, garbled, hexDump, hints, parseHex, stripAnsi, supportMessage, unescape } from './SerialTerm.logic'

describe('serial terminal', () => {
  it('parses hex and escapes', () => {
    expect(parseHex('AA 01 0xff').bytes).toEqual([0xaa, 0x01, 0xff])
    expect(parseHex('ABC').error).toMatch(/even/)
    expect(parseHex('ZZ').error).toMatch(/0–9/)
    expect(unescape('a\\nb\\x41\\\\')).toBe('a\nbA\\')
  })
  it('encodes with line endings', () => {
    expect(Array.from(encodeInput('AT', 'text', 'crlf').bytes!)).toEqual([65, 84, 13, 10])
    expect(Array.from(encodeInput('01 02', 'hex', 'none').bytes!)).toEqual([1, 2])
    expect(encodeInput('0', 'hex', 'none').bytes).toBeNull()
  })
  it('assembles lines across chunks', () => {
    const a = new LineAssembler()
    expect(a.push('hel', 1)).toEqual([])
    expect(a.push('lo\r\nwor', 2)).toEqual([{ t: 1, text: 'hello', dir: 'rx' }])
    expect(a.pending()).toEqual({ t: 2, text: 'wor', dir: 'rx' })
    expect(a.push('ld\n\x1b[32mok\x1b[0m\n', 3).map((l) => l.text)).toEqual(['world', 'ok'])
    expect(a.flush()).toEqual([])
  })
  it('strips ANSI, dumps hex and formats logs', () => {
    expect(stripAnsi('\x1b[1;31mERR\x1b[0m')).toBe('ERR')
    expect(hexDump([72, 105, 0, 255])).toBe(`00000000  ${'48 69 00 ff'.padEnd(47, ' ')}  |Hi..|`)
    const t = new Date(2027, 0, 1, 9, 5, 7, 42).getTime()
    expect(formatLog([{ t, text: 'AT', dir: 'tx' }, { t, text: 'OK', dir: 'rx' }], { timestamps: true, arrows: true })).toBe('[09:05:07.042] > AT\n[09:05:07.042] OK\n')
  })
  it('spots the wrong baud rate and common messages', () => {
    const noise = Array.from({ length: 200 }, (_, i) => (i * 37) % 32)
    expect(garbled(noise)).toBeGreaterThan(0.5)
    expect(garbled(Array.from(new TextEncoder().encode('hello world '.repeat(10))))).toBe(0)
    expect(hints('', noise)[0].id).toBe('baud')
    const h = hints('rst:0x1 (POWERON_RESET),boot:0x13 (SPI_FAST_FLASH_BOOT)\nBrownout detector was triggered\nGuru Meditation Error: Core  1 panic\'ed').map((x) => x.id)
    expect(h).toEqual(['esp-boot', 'esp-panic', 'esp-brownout'])
    expect(hints('\nSwitch#').map((x) => x.id)).toContain('cisco')
  })
  it('explains missing support', () => {
    expect(supportMessage({}, true)).toMatch(/Chrome, Edge or Opera/)
    expect(supportMessage({ serial: {} }, false)).toMatch(/https/)
    expect(supportMessage({ serial: {} }, true)).toBeNull()
  })
})
