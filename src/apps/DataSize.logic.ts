/** Data size (decimal vs binary, bits vs bytes) and number base conversions. Pure functions. */

import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['IEC binary prefixes (KiB, MiB, GiB)', 'SI prefixes']
export const SOURCES: Source[] = [
  { label: 'Prefixes for binary multiples (NIST)', url: 'https://physics.nist.gov/cuu/Units/binary.html' },
]

export type Unit = { key: string; label: string; bits: number; family: 'decimal' | 'binary' }

const B = 8
export const UNITS: Unit[] = [
  { key: 'bit', label: 'bit', bits: 1, family: 'decimal' },
  { key: 'B', label: 'B', bits: B, family: 'decimal' },
  { key: 'kbit', label: 'kbit', bits: 1e3, family: 'decimal' },
  { key: 'Mbit', label: 'Mbit', bits: 1e6, family: 'decimal' },
  { key: 'Gbit', label: 'Gbit', bits: 1e9, family: 'decimal' },
  { key: 'Tbit', label: 'Tbit', bits: 1e12, family: 'decimal' },
  { key: 'kB', label: 'kB', bits: 1e3 * B, family: 'decimal' },
  { key: 'MB', label: 'MB', bits: 1e6 * B, family: 'decimal' },
  { key: 'GB', label: 'GB', bits: 1e9 * B, family: 'decimal' },
  { key: 'TB', label: 'TB', bits: 1e12 * B, family: 'decimal' },
  { key: 'PB', label: 'PB', bits: 1e15 * B, family: 'decimal' },
  { key: 'EB', label: 'EB', bits: 1e18 * B, family: 'decimal' },
  { key: 'Kibit', label: 'Kibit', bits: 2 ** 10, family: 'binary' },
  { key: 'Mibit', label: 'Mibit', bits: 2 ** 20, family: 'binary' },
  { key: 'Gibit', label: 'Gibit', bits: 2 ** 30, family: 'binary' },
  { key: 'KiB', label: 'KiB', bits: 2 ** 10 * B, family: 'binary' },
  { key: 'MiB', label: 'MiB', bits: 2 ** 20 * B, family: 'binary' },
  { key: 'GiB', label: 'GiB', bits: 2 ** 30 * B, family: 'binary' },
  { key: 'TiB', label: 'TiB', bits: 2 ** 40 * B, family: 'binary' },
  { key: 'PiB', label: 'PiB', bits: 2 ** 50 * B, family: 'binary' },
  { key: 'EiB', label: 'EiB', bits: 2 ** 60 * B, family: 'binary' },
]

const PREFIX: Record<string, string> = { k: 'k', m: 'M', g: 'G', t: 'T', p: 'P', e: 'E' }

/** Work out a unit key from what people type: MB, Mb, Mbps, MiB, megabytes are all handled. */
function unitKey(raw: string): string | undefined {
  let u = raw.trim()
  if (!u) return 'B'
  if (UNITS.some((x) => x.key === u)) return u
  u = u.replace(/\/s$/i, '').replace(/ps$/, '') // rates: Mbps -> Mb, MB/s -> MB
  if (/^(b|bits?)$/.test(u)) return 'bit'
  if (/^(B|bytes?)$/i.test(u)) return 'B'
  const m = u.match(/^([kmgtpe])(i?)(b|bits?|bytes?)$/i)
  if (!m) return undefined
  const p = PREFIX[m[1].toLowerCase()]
  const bin = m[2] !== ''
  const isBit = m[3] === 'b' || /^bits?$/i.test(m[3])
  if (bin) return isBit ? `${p === 'k' ? 'K' : p}ibit` : `${p === 'k' ? 'K' : p}iB`
  return isBit ? `${p}bit` : `${p}B`
}

/** Parse "1.5 GiB", "100 Mbps", "4096 bytes", "2 TB" into bits. A lower-case b means bits (Mb = megabits). */
export function parseSize(input: string): { bits: number; unit: Unit } | { error: string } {
  const m = input.trim().replace(/,/g, '').match(/^(\d*\.?\d+(?:e[+-]?\d+)?)\s*([a-zA-Z/]*)$/)
  if (!m) return { error: 'Enter a number and a unit, e.g. 500 GB, 1.5 TiB or 100 Mbit' }
  const n = Number(m[1])
  if (!Number.isFinite(n)) return { error: 'The size must be a number' }
  const key = unitKey(m[2])
  const unit = UNITS.find((u) => u.key === key)
  if (!unit) return { error: `Unknown unit “${m[2]}”. Try B, KB, MB, GB, TB, KiB, MiB, GiB, TiB, bit, Mbit or Gbit` }
  return { bits: n * unit.bits, unit }
}

export function convert(bits: number, to: Unit): number {
  return bits / to.bits
}

export function fmt(n: number): string {
  if (n === 0) return '0'
  if (Math.abs(n) >= 1e15 || Math.abs(n) < 1e-6) return n.toExponential(4)
  const s = n.toLocaleString('en-GB', { maximumFractionDigits: n >= 100 ? 2 : 6 })
  return s
}

// ───────── Number bases ─────────

export type Base = 'dec' | 'hex' | 'bin' | 'oct' | 'ipv4'
export type BaseResult = { value: bigint; dec: string; hex: string; bin: string; oct: string; ipv4?: string; bits: number; signed32?: string }

const MAX = (1n << 128n) - 1n

export function detectBase(s: string): Base {
  const t = s.trim().toLowerCase()
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(t)) return 'ipv4'
  if (t.startsWith('0x')) return 'hex'
  if (t.startsWith('0b')) return 'bin'
  if (t.startsWith('0o')) return 'oct'
  if (/^[0-9]+$/.test(t)) return 'dec'
  if (/^[0-9a-f]+$/.test(t)) return 'hex'
  return 'dec'
}

export function parseNumber(input: string, base: Base | 'auto'): BaseResult | { error: string } {
  let t = input.trim().replace(/[_\s]/g, '').toLowerCase()
  if (!t) return { error: 'Enter a number' }
  if (t.length > 140) return { error: 'That number is too long (128 bits maximum)' }
  const b = base === 'auto' ? detectBase(t) : base
  let v: bigint
  try {
    if (b === 'ipv4') {
      const parts = t.split('.').map((p) => (/^\d{1,3}$/.test(p) ? Number(p) : NaN))
      if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return { error: 'An IPv4 address has four numbers from 0 to 255' }
      v = parts.reduce((a, p) => (a << 8n) + BigInt(p), 0n)
    } else {
      t = t.replace({ dec: /^$/, hex: /^0x/, bin: /^0b/, oct: /^0o/ }[b], '') // only this base's prefix: 0b11 is also a hex number
      const re = { dec: /^[0-9]+$/, hex: /^[0-9a-f]+$/, bin: /^[01]+$/, oct: /^[0-7]+$/ }[b]
      if (!re.test(t)) return { error: `Not a valid ${{ dec: 'decimal', hex: 'hexadecimal', bin: 'binary', oct: 'octal' }[b]} number` }
      v = BigInt({ dec: '', hex: '0x', bin: '0b', oct: '0o' }[b] + t)
    }
  } catch {
    return { error: 'Could not read that number' }
  }
  if (v > MAX) return { error: 'That number is larger than 128 bits' }
  const bits = v === 0n ? 1 : v.toString(2).length
  const out: BaseResult = {
    value: v,
    dec: v.toString(10),
    hex: '0x' + v.toString(16).toUpperCase(),
    bin: group(v.toString(2).padStart(Math.ceil(bits / 8) * 8, '0'), 8),
    oct: '0o' + v.toString(8),
    bits,
  }
  if (v <= 0xffffffffn) {
    out.ipv4 = [24n, 16n, 8n, 0n].map((s) => ((v >> s) & 255n).toString()).join('.')
    out.signed32 = (v >= 0x80000000n ? v - 0x100000000n : v).toString()
  }
  return out
}

function group(s: string, n: number) {
  const out: string[] = []
  for (let i = 0; i < s.length; i += n) out.push(s.slice(i, i + n))
  return out.join(' ')
}
