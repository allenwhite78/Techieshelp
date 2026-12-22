/**
 * Data size, link speed and time: give any two, get the third.
 * Sizes can be decimal (GB = 10^9 bytes, as disks and clouds bill) or binary (GiB = 2^30, as Windows shows).
 * Link speeds are always decimal bits per second.
 */

export const SIZE_UNITS: Record<string, number> = {
  MB: 1e6, GB: 1e9, TB: 1e12, PB: 1e15, MiB: 2 ** 20, GiB: 2 ** 30, TiB: 2 ** 40, PiB: 2 ** 50,
}
export const SPEED_UNITS: Record<string, number> = { 'Mbit/s': 1e6, 'Gbit/s': 1e9, 'MB/s': 8e6, 'GB/s': 8e9 }

export type Solve = 'time' | 'speed' | 'size'
export type Inputs = { solve: Solve; size: number; sizeUnit: string; speed: number; speedUnit: string; hours: number; overhead: number; utilisation: number }

/** Fraction of the raw link that carries your data after protocol overhead and sharing. */
export const efficiency = (i: Pick<Inputs, 'overhead' | 'utilisation'>) => Math.max(0, 1 - i.overhead / 100) * Math.min(1, Math.max(0, i.utilisation / 100))

export type Output = { seconds: number; bitsPerSecond: number; bytes: number; goodputBps: number; error?: string }

export function solve(i: Inputs): Output {
  const eff = efficiency(i)
  const bytes = i.size * (SIZE_UNITS[i.sizeUnit] ?? 1e9)
  const bps = i.speed * (SPEED_UNITS[i.speedUnit] ?? 1e6)
  const seconds = i.hours * 3600
  if (eff <= 0) return { seconds: 0, bitsPerSecond: 0, bytes: 0, goodputBps: 0, error: 'Utilisation must be above 0% and overhead below 100%.' }
  if (i.solve === 'time') {
    if (!(bytes > 0 && bps > 0)) return { seconds: 0, bitsPerSecond: bps, bytes, goodputBps: 0, error: 'Enter a size and a speed.' }
    return { seconds: (bytes * 8) / (bps * eff), bitsPerSecond: bps, bytes, goodputBps: bps * eff }
  }
  if (i.solve === 'speed') {
    if (!(bytes > 0 && seconds > 0)) return { seconds, bitsPerSecond: 0, bytes, goodputBps: 0, error: 'Enter a size and a time.' }
    const need = (bytes * 8) / seconds / eff
    return { seconds, bitsPerSecond: need, bytes, goodputBps: need * eff }
  }
  if (!(bps > 0 && seconds > 0)) return { seconds, bitsPerSecond: bps, bytes: 0, goodputBps: 0, error: 'Enter a speed and a time.' }
  return { seconds, bitsPerSecond: bps, bytes: (bps * eff * seconds) / 8, goodputBps: bps * eff }
}

export function formatDuration(s: number): string {
  if (!Number.isFinite(s) || s <= 0) return '—'
  if (s < 1) return `${Math.round(s * 1000)} ms`
  s = Math.round(s)
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
  const parts = [d && `${d} d`, h && `${h} h`, m && `${m} min`, !d && !h && sec && `${sec} s`].filter(Boolean)
  return parts.join(' ') || '0 s'
}
export function formatBps(b: number): string {
  if (!Number.isFinite(b) || b <= 0) return '—'
  const units: [number, string][] = [[1e12, 'Tbit/s'], [1e9, 'Gbit/s'], [1e6, 'Mbit/s'], [1e3, 'kbit/s']]
  const [d, u] = units.find(([d]) => b >= d) ?? [1, 'bit/s']
  return `${(b / d).toFixed(b / d >= 100 ? 0 : 2)} ${u}`
}
export function formatBytes(b: number, binary = false): string {
  if (!Number.isFinite(b) || b <= 0) return '—'
  const units: [number, string][] = binary ? [[2 ** 50, 'PiB'], [2 ** 40, 'TiB'], [2 ** 30, 'GiB'], [2 ** 20, 'MiB'], [2 ** 10, 'KiB']] : [[1e15, 'PB'], [1e12, 'TB'], [1e9, 'GB'], [1e6, 'MB'], [1e3, 'kB']]
  const [d, u] = units.find(([d]) => b >= d) ?? [1, 'B']
  return `${(b / d).toFixed(b / d >= 100 ? 0 : 2)} ${u}`
}

/** How long the same data takes on common links, for the comparison table. */
export const COMMON_LINKS: [string, number][] = [
  ['50 Mbit/s broadband upload', 50e6], ['100 Mbit/s', 100e6], ['500 Mbit/s', 500e6], ['1 Gbit/s', 1e9], ['10 Gbit/s', 10e9], ['100 Gbit/s', 100e9],
]

/** Rough comparison: when is shipping disks (Azure Data Box, AWS Snowball) quicker than the network? */
export const OFFLINE_DAYS = 10
