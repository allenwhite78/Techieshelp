/**
 * Bluetooth LE helpers: assigned-number names, UUID handling, property names,
 * value decoding for common characteristics and input encoding for writes.
 */
export const BASE = '-0000-1000-8000-00805f9b34fb'

/** A selection of Bluetooth SIG assigned numbers for services. */
export const SERVICES: Record<number, string> = {
  0x1800: 'Generic Access', 0x1801: 'Generic Attribute', 0x180a: 'Device Information', 0x180f: 'Battery', 0x180d: 'Heart Rate',
  0x1809: 'Health Thermometer', 0x181a: 'Environmental Sensing', 0x1816: 'Cycling Speed and Cadence', 0x1818: 'Cycling Power',
  0x1814: 'Running Speed and Cadence', 0x1810: 'Blood Pressure', 0x181c: 'User Data', 0x181d: 'Weight Scale', 0x1802: 'Immediate Alert',
  0x1803: 'Link Loss', 0x1804: 'Tx Power', 0x1805: 'Current Time', 0x1819: 'Location and Navigation', 0x1826: 'Fitness Machine',
  0x1822: 'Pulse Oximeter', 0x183b: 'Binary Sensor', 0x1843: 'Audio Input Control', 0xfe59: 'Nordic DFU', 0xfeaa: 'Eddystone',
}
export const CHARS: Record<number, string> = {
  0x2a00: 'Device Name', 0x2a01: 'Appearance', 0x2a04: 'Preferred Connection Parameters', 0x2a05: 'Service Changed',
  0x2a19: 'Battery Level', 0x2a29: 'Manufacturer Name', 0x2a24: 'Model Number', 0x2a25: 'Serial Number', 0x2a26: 'Firmware Revision',
  0x2a27: 'Hardware Revision', 0x2a28: 'Software Revision', 0x2a23: 'System ID', 0x2a50: 'PnP ID',
  0x2a37: 'Heart Rate Measurement', 0x2a38: 'Body Sensor Location', 0x2a39: 'Heart Rate Control Point',
  0x2a1c: 'Temperature Measurement', 0x2a6e: 'Temperature', 0x2a6f: 'Humidity', 0x2a6d: 'Pressure', 0x2a76: 'UV Index', 0x2a77: 'Irradiance',
  0x2a07: 'Tx Power Level', 0x2a06: 'Alert Level', 0x2a2b: 'Current Time', 0x2a5b: 'CSC Measurement', 0x2a63: 'Cycling Power Measurement',
  0x2a53: 'RSC Measurement', 0x2a9d: 'Weight Measurement', 0x2ad9: 'Fitness Machine Control Point', 0x2acd: 'Treadmill Data',
}
/** Well-known vendor 128-bit services. */
export const VENDOR: Record<string, string> = {
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e': 'Nordic UART Service (NUS)',
  '6e400002-b5a3-f393-e0a9-e50e24dcca9e': 'NUS RX (write to device)',
  '6e400003-b5a3-f393-e0a9-e50e24dcca9e': 'NUS TX (notifications from device)',
  '0000ffe0-0000-1000-8000-00805f9b34fb': 'HM-10 serial service',
  '0000ffe1-0000-1000-8000-00805f9b34fb': 'HM-10 serial data',
}

export const OPTIONAL_SERVICES = [...Object.keys(SERVICES).map((k) => Number(k)), '6e400001-b5a3-f393-e0a9-e50e24dcca9e', 0xffe0]

export function short(uuid: string): number | null {
  const m = uuid.toLowerCase().match(/^0000([0-9a-f]{4})-0000-1000-8000-00805f9b34fb$/)
  return m ? parseInt(m[1], 16) : null
}
export function nameOf(uuid: string, kind: 'service' | 'char'): string | null {
  const s = short(uuid)
  if (s !== null) return (kind === 'service' ? SERVICES : CHARS)[s] ?? null
  return VENDOR[uuid.toLowerCase()] ?? null
}
export const display = (uuid: string) => { const s = short(uuid); return s !== null ? `0x${s.toString(16).padStart(4, '0').toUpperCase()}` : uuid }

/** Accepts 0x180F, 180f, 6144 or a full 128-bit UUID; returns what Web Bluetooth expects. */
export function parseUuid(input: string): string | number | null {
  const s = input.trim().toLowerCase()
  if (/^0x[0-9a-f]{1,4}$/.test(s)) return parseInt(s, 16)
  if (/^[0-9a-f]{4}$/.test(s)) return parseInt(s, 16)
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s)) return s
  return null
}

export type Props = { read?: boolean; write?: boolean; writeWithoutResponse?: boolean; notify?: boolean; indicate?: boolean; broadcast?: boolean; authenticatedSignedWrites?: boolean }
export const propList = (p: Props) => (['read', 'write', 'writeWithoutResponse', 'notify', 'indicate'] as const).filter((k) => p[k]).map((k) => (k === 'writeWithoutResponse' ? 'write (no response)' : k))

// ---------- Decoding ----------

export const hex = (b: Uint8Array) => Array.from(b).map((x) => x.toString(16).padStart(2, '0')).join(' ')
const printable = (b: Uint8Array) => b.length > 0 && Array.from(b).every((x) => x === 0 || (x >= 32 && x < 127) || x >= 0xc2 || x === 9 || x === 10 || x === 13)
const utf8 = (b: Uint8Array) => new TextDecoder().decode(b).replace(/\0+$/, '')

export type Decoded = { label: string; value: string }

export function decode(uuid: string, b: Uint8Array): Decoded[] {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const s = short(uuid)
  const out: Decoded[] = []
  try {
    switch (s) {
      case 0x2a19: if (b.length >= 1) out.push({ label: 'Battery', value: `${b[0]}%` }); break
      case 0x2a6e: if (b.length >= 2) out.push({ label: 'Temperature', value: `${(v.getInt16(0, true) / 100).toFixed(2)} °C` }); break
      case 0x2a6f: if (b.length >= 2) out.push({ label: 'Humidity', value: `${(v.getUint16(0, true) / 100).toFixed(2)} %` }); break
      case 0x2a6d: if (b.length >= 4) out.push({ label: 'Pressure', value: `${(v.getUint32(0, true) / 1000).toFixed(1)} hPa` }); break
      case 0x2a07: if (b.length >= 1) out.push({ label: 'Tx power', value: `${v.getInt8(0)} dBm` }); break
      case 0x2a37: {
        const flags = b[0]
        const bpm = flags & 1 ? v.getUint16(1, true) : b[1]
        out.push({ label: 'Heart rate', value: `${bpm} bpm` })
        let i = flags & 1 ? 3 : 2
        if (flags & 0x08 && b.length >= i + 2) { out.push({ label: 'Energy expended', value: `${v.getUint16(i, true)} kJ` }); i += 2 }
        const rr: string[] = []
        if (flags & 0x10) for (; i + 1 < b.length; i += 2) rr.push(`${Math.round((v.getUint16(i, true) / 1024) * 1000)} ms`)
        if (rr.length) out.push({ label: 'RR intervals', value: rr.join(', ') })
        if (flags & 0x04) out.push({ label: 'Sensor contact', value: flags & 0x02 ? 'Yes' : 'No' })
        break
      }
      case 0x2a1c: {
        const flags = b[0]
        const raw = v.getUint32(1, true)
        const mant = raw & 0x00ffffff, exp = (raw >> 24) << 24 >> 24
        const m = mant & 0x800000 ? mant - 0x1000000 : mant
        out.push({ label: 'Temperature', value: `${(m * 10 ** exp).toFixed(2)} ${flags & 1 ? '°F' : '°C'}` })
        break
      }
      case 0x2a38: out.push({ label: 'Location', value: ['Other', 'Chest', 'Wrist', 'Finger', 'Hand', 'Ear lobe', 'Foot'][b[0]] ?? `Code ${b[0]}` }); break
      case 0x2a01: if (b.length >= 2) out.push({ label: 'Appearance', value: `Category ${v.getUint16(0, true) >> 6}, subcategory ${v.getUint16(0, true) & 0x3f}` }); break
      case 0x2a50: if (b.length >= 7) out.push({ label: 'PnP ID', value: `Vendor ${v.getUint16(1, true).toString(16).padStart(4, '0')} (${b[0] === 1 ? 'Bluetooth SIG' : b[0] === 2 ? 'USB' : 'unknown'}), product ${v.getUint16(3, true).toString(16).padStart(4, '0')}, version ${v.getUint16(5, true)}` }); break
      case 0x2a00: case 0x2a29: case 0x2a24: case 0x2a25: case 0x2a26: case 0x2a27: case 0x2a28: out.push({ label: 'Text', value: utf8(b) }); break
    }
  } catch { /* fall through to generic */ }
  if (!out.length) {
    if (printable(b)) out.push({ label: 'Text', value: utf8(b) })
    if (b.length === 1) out.push({ label: 'uint8', value: String(b[0]) }, { label: 'int8', value: String(v.getInt8(0)) })
    if (b.length === 2) out.push({ label: 'uint16 LE', value: String(v.getUint16(0, true)) }, { label: 'int16 LE', value: String(v.getInt16(0, true)) })
    if (b.length === 4) out.push({ label: 'uint32 LE', value: String(v.getUint32(0, true)) }, { label: 'float32 LE', value: String(Number(v.getFloat32(0, true).toPrecision(7))) })
  }
  return out
}

export function encodeWrite(text: string, as: 'hex' | 'text' | 'uint8' | 'uint16'): { bytes: Uint8Array<ArrayBuffer> | null; error?: string } {
  if (as === 'text') return { bytes: new TextEncoder().encode(text) }
  if (as === 'hex') {
    const c = text.replace(/0x/gi, '').replace(/[\s,:-]+/g, '')
    if (!/^([0-9a-f]{2})*$/i.test(c)) return { bytes: null, error: 'Hex needs pairs of 0–9 and A–F.' }
    return { bytes: new Uint8Array((c.match(/../g) ?? []).map((h) => parseInt(h, 16))) }
  }
  const n = Number(text)
  const max = as === 'uint8' ? 255 : 65535
  if (!Number.isInteger(n) || n < 0 || n > max) return { bytes: null, error: `Enter a whole number from 0 to ${max}.` }
  return { bytes: as === 'uint8' ? new Uint8Array([n]) : new Uint8Array([n & 0xff, n >> 8]) }
}

export function supportMessage(nav: { bluetooth?: unknown } | undefined, secure: boolean): string | null {
  if (!secure) return 'Web Bluetooth only works on secure (https) pages.'
  if (!nav || !nav.bluetooth) return 'Your browser doesn’t support Web Bluetooth. Use Chrome, Edge or Opera on Windows, macOS, ChromeOS or Android (Linux needs a flag). Firefox and Safari don’t support it, and nor does any browser on iPhone or iPad.'
  return null
}

export function errorHelp(msg: string): string {
  if (/User cancelled|chooser was cancelled/i.test(msg)) return ''
  if (/blocklist/i.test(msg)) return `${msg}. Browsers block some services, such as HID (keyboards and mice), for security.`
  if (/not found|No Services matching|optionalServices/i.test(msg)) return `${msg}. Add the service UUID to “Extra services” before connecting: browsers only allow services you list up front.`
  if (/GATT operation failed|not permitted|NotSupported/i.test(msg)) return `${msg}. The device may need pairing, or this characteristic doesn’t allow that operation.`
  if (/disconnected|GATT Server is disconnected/i.test(msg)) return `${msg}. The device went out of range, to sleep, or another app connected to it.`
  return msg
}
