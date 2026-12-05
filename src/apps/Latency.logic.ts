/** Round-trip time from distance, and single-stream TCP throughput limits. Pure functions. */

export const FIBRE_KM_PER_MS = 200 // light in fibre travels ~200,000 km/s (refractive index ~1.47)

export type Inputs = {
  rttMode: 'distance' | 'measured'
  distanceKm: number
  routeFactor: number // real fibre paths are longer than the great-circle distance
  rttMs: number // when measured
  linkMbps: number
  windowKB: number // effective TCP receive window
  lossPct: number
  mss: number
  transferGB: number
}

export const DEFAULTS: Inputs = { rttMode: 'distance', distanceKm: 5570, routeFactor: 1.3, rttMs: 75, linkMbps: 1000, windowKB: 64, lossPct: 0.01, mss: 1460, transferGB: 500 }

export const ROUTES: { label: string; km: number }[] = [
  { label: 'London – Dublin', km: 464 },
  { label: 'London – Amsterdam', km: 357 },
  { label: 'London – Frankfurt', km: 638 },
  { label: 'London – New York', km: 5570 },
  { label: 'London – Virginia', km: 5900 },
  { label: 'London – Singapore', km: 10880 },
  { label: 'London – Sydney', km: 16990 },
  { label: 'New York – San Francisco', km: 4130 },
  { label: 'Frankfurt – Mumbai', km: 6560 },
]

/** Round-trip propagation delay in ms (there and back), plus 1 ms for equipment. */
export function rttFromDistance(km: number, routeFactor = 1.3): number {
  return ((2 * km * routeFactor) / FIBRE_KM_PER_MS) + 1
}

/** Bandwidth-delay product in bytes: how much data must be "in flight" to fill the link. */
export function bdpBytes(linkMbps: number, rttMs: number): number {
  return (linkMbps * 1e6 * (rttMs / 1000)) / 8
}

/** Throughput limited by the receive window: window / RTT, in Mbps. */
export function windowLimitMbps(windowBytes: number, rttMs: number): number {
  return (windowBytes * 8) / (rttMs / 1000) / 1e6
}

/** Mathis et al. loss-limited throughput: (MSS / RTT) × (1.22 / √p), in Mbps. Infinity when loss is 0. */
export function lossLimitMbps(mss: number, rttMs: number, lossPct: number): number {
  if (lossPct <= 0) return Infinity
  const p = lossPct / 100
  return ((mss * 8) / (rttMs / 1000)) * (1.22 / Math.sqrt(p)) / 1e6
}

export function calc(i: Inputs) {
  const rtt = i.rttMode === 'measured' ? i.rttMs : rttFromDistance(i.distanceKm, i.routeFactor)
  const bdp = bdpBytes(i.linkMbps, rtt)
  const win = windowLimitMbps(i.windowKB * 1024, rtt)
  const loss = lossLimitMbps(i.mss, rtt, i.lossPct)
  const perStream = Math.min(i.linkMbps, win, loss)
  const limitedBy = perStream === i.linkMbps ? 'link' : perStream === win ? 'window' : 'loss'
  const streams = Math.max(1, Math.ceil(i.linkMbps / perStream))
  const seconds = (gb: number, mbps: number) => (gb * 8e9) / (mbps * 1e6)
  return {
    rtt,
    bdp,
    windowNeededKB: bdp / 1024,
    win,
    loss,
    perStream,
    limitedBy: limitedBy as 'link' | 'window' | 'loss',
    utilisationPct: (perStream / i.linkMbps) * 100,
    streams,
    singleStreamSeconds: seconds(i.transferGB, perStream),
    fullLinkSeconds: seconds(i.transferGB, i.linkMbps),
  }
}

export function check(i: Inputs): { field: keyof Inputs; msg: string }[] {
  const out: { field: keyof Inputs; msg: string }[] = []
  if (i.rttMode === 'distance' && !(i.distanceKm > 0 && i.distanceKm <= 40000)) out.push({ field: 'distanceKm', msg: 'Enter a distance between 1 and 40,000 km' })
  if (i.rttMode === 'measured' && !(i.rttMs > 0 && i.rttMs <= 2000)) out.push({ field: 'rttMs', msg: 'Enter a round-trip time between 0.1 and 2,000 ms' })
  if (!(i.linkMbps > 0)) out.push({ field: 'linkMbps', msg: 'Enter the link speed in Mbps' })
  if (!(i.windowKB > 0)) out.push({ field: 'windowKB', msg: 'Enter the TCP window in KB, e.g. 64 or 4096' })
  if (!(i.lossPct >= 0 && i.lossPct < 50)) out.push({ field: 'lossPct', msg: 'Packet loss must be between 0 and 50%' })
  if (!(i.mss >= 500 && i.mss <= 9000)) out.push({ field: 'mss', msg: 'MSS is usually 1460 (or about 8960 with jumbo frames)' })
  return out
}

export function duration(sec: number): string {
  if (!Number.isFinite(sec)) return '—'
  if (sec < 60) return `${sec.toFixed(1)} s`
  const h = Math.floor(sec / 3600)
  const m = Math.round((sec % 3600) / 60)
  if (h >= 48) return `${(sec / 86400).toFixed(1)} days`
  return h ? `${h} h ${m} min` : `${m} min`
}

export function mbps(n: number): string {
  if (!Number.isFinite(n)) return 'no limit'
  return n >= 1000 ? `${(n / 1000).toFixed(2)} Gbps` : `${n.toFixed(n < 10 ? 2 : 0)} Mbps`
}
