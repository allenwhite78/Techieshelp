/**
 * Modbus helpers: decode registers in every byte and word order, encode values back to
 * registers, CRC-16/MODBUS, and build or decode RTU and TCP frames.
 */

/** Parse registers from "0x4148 0x0000", "41 48 00 00", "16712, 0" or "41480000". */
export function parseRegisters(input: string, mode: 'hex' | 'dec' = 'hex'): { regs: number[]; error?: string } {
  const t = input.trim()
  if (!t) return { regs: [] }
  if (mode === 'dec') {
    const parts = t.split(/[\s,;]+/).filter(Boolean)
    const regs = parts.map(Number)
    if (regs.some((r) => !Number.isInteger(r) || r < -32768 || r > 65535)) return { regs: [], error: 'Each register must be a whole number from -32768 to 65535' }
    return { regs: regs.map((r) => (r < 0 ? r + 65536 : r)) }
  }
  const parts = t.replace(/0x/gi, ' ').split(/[\s,;:]+/).filter(Boolean)
  if (parts.some((p) => !/^[0-9a-f]+$/i.test(p))) return { regs: [], error: 'Use hex digits only (0–9, A–F)' }
  let hex: string
  if (parts.every((p) => p.length <= 2) && parts.length > 1) hex = parts.map((p) => p.padStart(2, '0')).join('') // bytes
  else if (parts.length === 1) hex = parts[0]
  else hex = parts.map((p) => p.padStart(4, '0')).join('')
  if (hex.length % 4) return { regs: [], error: `${hex.length / 2} bytes isn’t a whole number of 16-bit registers` }
  return { regs: hex.match(/.{4}/g)!.map((h) => parseInt(h, 16)) }
}

export const ORDERS32 = [
  { key: 'ABCD', label: 'ABCD · big-endian', note: 'The Modbus standard; most PLCs and meters' },
  { key: 'CDAB', label: 'CDAB · word swap', note: 'Common on Schneider, some energy meters' },
  { key: 'BADC', label: 'BADC · byte swap', note: 'Less common' },
  { key: 'DCBA', label: 'DCBA · little-endian', note: 'Some PC-based devices' },
] as const
export type Order = (typeof ORDERS32)[number]['key']

/** Bytes of the registers starting at `at`, rearranged for the given order (A = first byte sent). */
function bytesFor(regs: number[], at: number, words: number, order: Order): Uint8Array | null {
  if (at + words > regs.length) return null
  const raw: number[] = []
  for (let k = 0; k < words; k++) raw.push(regs[at + k] >> 8, regs[at + k] & 255)
  // Raw is A B C D (E F G H). Reorder into big-endian value bytes.
  const n = raw.length
  const out = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    const w = Math.floor(i / 2), b = i % 2
    switch (order) {
      case 'ABCD': out[i] = raw[i]; break
      case 'DCBA': out[i] = raw[n - 1 - i]; break
      case 'BADC': out[i] = raw[w * 2 + (1 - b)]; break
      case 'CDAB': out[i] = raw[(words - 1 - w) * 2 + b]; break
    }
  }
  return out
}

export type Decoded = { order: Order; int32: number | null; uint32: number | null; float32: number | null; int64: bigint | null; uint64: bigint | null; float64: number | null; hex32: string; hex64: string }

export function decode(regs: number[], at = 0): { int16: number[]; uint16: number[]; ascii: string; bits: string; orders: Decoded[] } {
  const uint16 = regs.slice(at)
  const int16 = uint16.map((r) => (r >= 32768 ? r - 65536 : r))
  const ascii = uint16.map((r) => String.fromCharCode(r >> 8, r & 255)).join('').replace(/[^\x20-\x7e]/g, '·')
  const bits = uint16.slice(0, 2).map((r) => r.toString(2).padStart(16, '0').replace(/(.{4})/g, '$1 ').trim()).join(' | ')
  const orders = ORDERS32.map(({ key }) => {
    const b4 = bytesFor(regs, at, 2, key), b8 = bytesFor(regs, at, 4, key)
    const v4 = b4 ? new DataView(b4.buffer) : null, v8 = b8 ? new DataView(b8.buffer) : null
    return {
      order: key,
      int32: v4 ? v4.getInt32(0) : null, uint32: v4 ? v4.getUint32(0) : null, float32: v4 ? v4.getFloat32(0) : null,
      int64: v8 ? v8.getBigInt64(0) : null, uint64: v8 ? v8.getBigUint64(0) : null, float64: v8 ? v8.getFloat64(0) : null,
      hex32: b4 ? [...b4].map((x) => x.toString(16).padStart(2, '0').toUpperCase()).join('') : '', hex64: b8 ? [...b8].map((x) => x.toString(16).padStart(2, '0').toUpperCase()).join('') : '',
    }
  })
  return { int16, uint16, ascii, bits, orders }
}

export type EncType = 'int16' | 'uint16' | 'int32' | 'uint32' | 'float32' | 'float64'
/** A value as registers in the given order. */
export function encode(value: number, type: EncType, order: Order): number[] | null {
  if (!Number.isFinite(value)) return null
  const size = type === 'float64' ? 8 : type.endsWith('16') ? 2 : 4
  const b = new Uint8Array(size), v = new DataView(b.buffer)
  switch (type) {
    case 'int16': if (value < -32768 || value > 32767) return null; v.setInt16(0, Math.round(value)); break
    case 'uint16': if (value < 0 || value > 65535) return null; v.setUint16(0, Math.round(value)); break
    case 'int32': if (value < -(2 ** 31) || value >= 2 ** 31) return null; v.setInt32(0, Math.round(value)); break
    case 'uint32': if (value < 0 || value >= 2 ** 32) return null; v.setUint32(0, Math.round(value)); break
    case 'float32': v.setFloat32(0, value); break
    case 'float64': v.setFloat64(0, value); break
  }
  if (size === 2) return [(b[0] << 8) | b[1]]
  // Find the register sequence that decodes back to these bytes in this order.
  const words = size / 2
  const regs = Array.from({ length: words }, (_, k) => (b[k * 2] << 8) | b[k * 2 + 1])
  const reorder = bytesFor(regs, 0, words, order)! // the order is its own inverse for these four layouts
  return Array.from({ length: words }, (_, k) => (reorder[k * 2] << 8) | reorder[k * 2 + 1])
}

// ---------- CRC and frames ----------

export function crc16(bytes: number[]): number {
  let crc = 0xffff
  for (const x of bytes) {
    crc ^= x
    for (let i = 0; i < 8; i++) crc = crc & 1 ? (crc >> 1) ^ 0xa001 : crc >> 1
  }
  return crc
}
export const toHex = (bytes: number[]) => bytes.map((x) => x.toString(16).padStart(2, '0').toUpperCase()).join(' ')

export const FUNCTIONS: Record<number, string> = {
  1: 'Read coils', 2: 'Read discrete inputs', 3: 'Read holding registers', 4: 'Read input registers',
  5: 'Write single coil', 6: 'Write single register', 15: 'Write multiple coils', 16: 'Write multiple registers',
}
export const EXCEPTIONS: Record<number, string> = {
  1: 'Illegal function: the device doesn’t support this function code',
  2: 'Illegal data address: the register or coil doesn’t exist (check zero- vs one-based addressing)',
  3: 'Illegal data value: a value or quantity is out of range',
  4: 'Server device failure', 5: 'Acknowledge: request accepted, processing takes a while', 6: 'Server device busy',
  8: 'Memory parity error', 10: 'Gateway path unavailable', 11: 'Gateway target device failed to respond',
}

export type Req = { unit: number; fn: number; address: number; quantity: number; values: number[] }
/** The PDU (function code and data) for a request. */
export function pdu(r: Req): number[] | string {
  const hi = (v: number) => (v >> 8) & 255, lo = (v: number) => v & 255
  if (r.address < 0 || r.address > 65535) return 'Address must be 0–65535 (the wire address, not 40001-style)'
  switch (r.fn) {
    case 1: case 2: case 3: case 4: {
      const max = r.fn <= 2 ? 2000 : 125
      if (r.quantity < 1 || r.quantity > max) return `Quantity must be 1–${max} for function ${r.fn}`
      return [r.fn, hi(r.address), lo(r.address), hi(r.quantity), lo(r.quantity)]
    }
    case 5: return [5, hi(r.address), lo(r.address), r.values[0] ? 0xff : 0, 0]
    case 6: if (r.values[0] === undefined) return 'Enter a value to write'; return [6, hi(r.address), lo(r.address), hi(r.values[0]), lo(r.values[0])]
    case 16: {
      if (!r.values.length || r.values.length > 123) return 'Enter 1–123 register values'
      return [16, hi(r.address), lo(r.address), hi(r.values.length), lo(r.values.length), r.values.length * 2, ...r.values.flatMap((v) => [hi(v), lo(v)])]
    }
    case 15: {
      if (!r.values.length || r.values.length > 1968) return 'Enter 1–1968 coil values (0 or 1)'
      const bytes = Array.from({ length: Math.ceil(r.values.length / 8) }, (_, k) => r.values.slice(k * 8, k * 8 + 8).reduce((s, v, i) => s | ((v ? 1 : 0) << i), 0))
      return [15, hi(r.address), lo(r.address), hi(r.values.length), lo(r.values.length), bytes.length, ...bytes]
    }
  }
  return 'Unsupported function code'
}
export function rtuFrame(r: Req): number[] | string {
  const p = pdu(r)
  if (typeof p === 'string') return p
  const body = [r.unit, ...p]
  const c = crc16(body)
  return [...body, c & 255, c >> 8] // CRC is sent low byte first
}
export function tcpFrame(r: Req, transaction = 1): number[] | string {
  const p = pdu(r)
  if (typeof p === 'string') return p
  const len = p.length + 1
  return [transaction >> 8, transaction & 255, 0, 0, len >> 8, len & 255, r.unit, ...p]
}

export type FrameInfo = { kind: 'RTU' | 'TCP'; unit: number; fn: number; ok: boolean; lines: [string, string][]; error?: string }
/** Decode a captured frame (request or response). */
export function decodeFrame(hex: string): FrameInfo | { error: string } {
  const b = hex.replace(/0x/gi, '').replace(/[^0-9a-f]/gi, '').match(/../g)?.map((x) => parseInt(x, 16)) ?? []
  if (b.length < 4) return { error: 'Paste at least 4 bytes of a frame' }
  const lines: [string, string][] = []
  let kind: 'RTU' | 'TCP' = 'RTU', ok = true, data: number[]
  const looksTcp = b.length >= 8 && b[2] === 0 && b[3] === 0 && ((b[4] << 8) | b[5]) === b.length - 6
  if (looksTcp) {
    kind = 'TCP'
    lines.push(['Transaction ID', String((b[0] << 8) | b[1])], ['Protocol ID', '0 (Modbus)'], ['Length', `${(b[4] << 8) | b[5]} bytes follow`])
    data = b.slice(6)
  } else {
    const c = crc16(b.slice(0, -2)), got = b[b.length - 2] | (b[b.length - 1] << 8)
    ok = c === got
    lines.push(['CRC', ok ? `${got.toString(16).toUpperCase().padStart(4, '0')} ✓ valid` : `${got.toString(16).toUpperCase().padStart(4, '0')} ✗ expected ${(c & 255).toString(16).toUpperCase().padStart(2, '0')} ${(c >> 8).toString(16).toUpperCase().padStart(2, '0')} (low byte first)`])
    data = b.slice(0, -2)
  }
  const [unit, fn, ...rest] = data
  lines.unshift(['Unit / slave ID', String(unit)])
  if (fn & 0x80) {
    lines.push(['Function', `${fn & 0x7f} (${FUNCTIONS[fn & 0x7f] ?? 'unknown'}) returned an exception`], ['Exception', `${rest[0]}: ${EXCEPTIONS[rest[0]] ?? 'unknown'}`])
    return { kind, unit, fn, ok, lines }
  }
  lines.push(['Function', `${fn} (${FUNCTIONS[fn] ?? 'unknown'})`])
  const w = (i: number) => (rest[i] << 8) | rest[i + 1]
  if ([1, 2, 3, 4].includes(fn) && rest.length === 4) lines.push(['Request', `start address ${w(0)}, quantity ${w(2)}`])
  else if ([3, 4].includes(fn) && rest[0] === rest.length - 1) {
    const regs = Array.from({ length: rest[0] / 2 }, (_, k) => w(1 + k * 2))
    lines.push(['Response', `${rest[0]} bytes = ${regs.length} registers`], ['Registers', regs.map((r) => `${r} (0x${r.toString(16).toUpperCase().padStart(4, '0')})`).join(', ')])
  } else if ([1, 2].includes(fn) && rest[0] === rest.length - 1) lines.push(['Response', `${rest[0]} byte(s): ${rest.slice(1).map((x) => x.toString(2).padStart(8, '0').split('').reverse().join('')).join(' ')} (first coil first)`])
  else if ([5, 6].includes(fn) && rest.length === 4) lines.push(['Address', String(w(0))], ['Value', fn === 5 ? (w(2) === 0xff00 ? 'ON' : w(2) === 0 ? 'OFF' : `invalid ${w(2)}`) : String(w(2))])
  else if ([15, 16].includes(fn) && rest.length === 4) lines.push(['Response', `wrote ${w(2)} item(s) from address ${w(0)}`])
  else if (fn === 16 && rest.length >= 5) lines.push(['Request', `write ${w(2)} registers from address ${w(0)}`], ['Values', Array.from({ length: w(2) }, (_, k) => w(5 + k * 2)).join(', ')])
  else lines.push(['Data', toHex(rest)])
  return { kind, unit, fn, ok, lines }
}

/** 40001-style reference → function and zero-based wire address. */
export function fromReference(ref: number): { fn: number; address: number; table: string } | null {
  const tables = [{ base: 400001, fn: 3, t: 'holding register' }, { base: 300001, fn: 4, t: 'input register' }, { base: 100001, fn: 2, t: 'discrete input' }, { base: 40001, fn: 3, t: 'holding register' }, { base: 30001, fn: 4, t: 'input register' }, { base: 10001, fn: 2, t: 'discrete input' }, { base: 1, fn: 1, t: 'coil' }]
  for (const x of tables) if (ref >= x.base && ref < x.base + (x.base >= 100001 ? 65536 : 10000)) return { fn: x.fn, address: ref - x.base, table: x.t }
  return null
}
