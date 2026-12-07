import { describe, expect, it } from 'vitest'
import { decode, display, encodeWrite, errorHelp, nameOf, parseUuid, propList, short, supportMessage } from './BleExplorer.logic'

const u = (n: number) => `0000${n.toString(16).padStart(4, '0')}-0000-1000-8000-00805f9b34fb`
const b = (...x: number[]) => new Uint8Array(x)

describe('BLE explorer', () => {
  it('names UUIDs', () => {
    expect(short(u(0x180f))).toBe(0x180f)
    expect(nameOf(u(0x180f), 'service')).toBe('Battery')
    expect(nameOf(u(0x2a19), 'char')).toBe('Battery Level')
    expect(nameOf('6e400001-b5a3-f393-e0a9-e50e24dcca9e', 'service')).toMatch(/Nordic UART/)
    expect(display(u(0x2a37))).toBe('0x2A37')
    expect(parseUuid('0x180F')).toBe(0x180f)
    expect(parseUuid('ffe0')).toBe(0xffe0)
    expect(parseUuid('6E400001-B5A3-F393-E0A9-E50E24DCCA9E')).toBe('6e400001-b5a3-f393-e0a9-e50e24dcca9e')
    expect(parseUuid('battery')).toBeNull()
    expect(propList({ read: true, notify: true, writeWithoutResponse: true })).toEqual(['read', 'write (no response)', 'notify'])
  })
  it('decodes common characteristics', () => {
    expect(decode(u(0x2a19), b(87))).toEqual([{ label: 'Battery', value: '87%' }])
    expect(decode(u(0x2a6e), b(0x5c, 0x08))[0].value).toBe('21.40 °C')
    expect(decode(u(0x2a6f), b(0xd4, 0x12))[0].value).toBe('48.20 %')
    expect(decode(u(0x2a37), b(0x00, 72))[0].value).toBe('72 bpm')
    const hr = decode(u(0x2a37), b(0x16, 65, 0x00, 0x04))
    expect(hr.map((x) => x.label)).toEqual(['Heart rate', 'RR intervals', 'Sensor contact'])
    expect(hr[1].value).toBe('1000 ms')
    expect(decode(u(0x2a1c), b(0x00, 0xfe, 0x0d, 0x00, 0xfe))[0].value).toBe('35.82 °C')
    expect(decode(u(0x2a29), b(...new TextEncoder().encode('Contoso'), 0))).toEqual([{ label: 'Text', value: 'Contoso' }])
    expect(decode('12345678-1234-1234-1234-123456789abc', b(1, 0)).map((x) => x.label)).toEqual(['uint16 LE', 'int16 LE'])
  })
  it('encodes writes', () => {
    expect(Array.from(encodeWrite('01 ff', 'hex').bytes!)).toEqual([1, 255])
    expect(encodeWrite('abc', 'hex').error).toBeTruthy()
    expect(Array.from(encodeWrite('300', 'uint16').bytes!)).toEqual([44, 1])
    expect(encodeWrite('300', 'uint8').error).toMatch(/0 to 255/)
    expect(Array.from(encodeWrite('hi', 'text').bytes!)).toEqual([104, 105])
  })
  it('explains support and errors', () => {
    expect(supportMessage({}, true)).toMatch(/iPhone/)
    expect(supportMessage({ bluetooth: {} }, true)).toBeNull()
    expect(errorHelp('User cancelled the requestDevice() chooser.')).toBe('')
    expect(errorHelp('Origin is not allowed to access the service. Tip: Add the service UUID to optionalServices')).toMatch(/Extra services/)
  })
})
