/** Backup storage and transfer-window estimates. */

export type Inputs = {
  dataTB: number
  changePct: number // daily change, % of data
  reduction: number // compression + dedupe ratio, e.g. 2 = halves size
  scheme: 'simple' | 'gfs'
  days: number // simple: restore points kept
  daily: number; weekly: number; monthly: number; yearly: number // GFS points kept
  storage: 'full-copies' | 'block-clone' // GFS fulls stored as separate copies, or only changed blocks (ReFS/XFS/dedupe/object storage)
  growthPct: number // yearly data growth
  mbps: number // link speed for transfer windows
  linkEfficiency: number // % of the link actually usable
  offsite: boolean // a second copy (e.g. cloud or another site)
}

export const DEFAULTS: Inputs = { dataTB: 20, changePct: 3, reduction: 2, scheme: 'gfs', days: 30, daily: 14, weekly: 4, monthly: 12, yearly: 3, storage: 'block-clone', growthPct: 15, mbps: 1000, linkEfficiency: 70, offsite: true }

export type Result = { fullTB: number; incTB: number; totalTB: number; points: number; breakdown: { label: string; tb: number }[]; fullHours: number; incHours: number; growthTB: number }

const n = (v: number, lo = 0, hi = 1e9) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo))

export function estimate(i: Inputs): Result {
  const data = n(i.dataTB, 0, 1e6)
  const red = n(i.reduction, 1, 50)
  const ch = n(i.changePct, 0, 100) / 100
  const fullTB = data / red
  const incTB = (data * ch) / red
  const breakdown: { label: string; tb: number }[] = []
  let points = 0
  if (i.scheme === 'simple') {
    const d = Math.max(1, Math.floor(n(i.days, 1, 10000)))
    points = d
    breakdown.push({ label: 'One full backup', tb: fullTB }, { label: `${d - 1} daily incrementals`, tb: (d - 1) * incTB })
  } else {
    const daily = Math.floor(n(i.daily, 1, 3650)), weekly = Math.floor(n(i.weekly, 0, 520)), monthly = Math.floor(n(i.monthly, 0, 240)), yearly = Math.floor(n(i.yearly, 0, 100))
    points = daily + weekly + monthly + yearly
    breakdown.push({ label: 'Current full backup', tb: fullTB }, { label: `${daily - 1} daily incrementals`, tb: (daily - 1) * incTB })
    // Unique data changed over a period: the same blocks often change again, so model each day as
    // touching a random ch share of blocks: unique share after d days = 1 - (1 - ch)^d (never more than a full)
    const changeOver = (days: number) => fullTB * (1 - Math.pow(1 - ch, days))
    const per = (days: number) => (i.storage === 'full-copies' ? fullTB : changeOver(days))
    if (weekly) breakdown.push({ label: `${weekly} weekly fulls`, tb: weekly * per(7) })
    if (monthly) breakdown.push({ label: `${monthly} monthly fulls`, tb: monthly * per(30) })
    if (yearly) breakdown.push({ label: `${yearly} yearly fulls`, tb: yearly * per(365) })
  }
  const primary = breakdown.reduce((s, b) => s + b.tb, 0)
  if (i.offsite) breakdown.push({ label: 'Off-site copy (3-2-1 rule)', tb: primary })
  const totalTB = breakdown.reduce((s, b) => s + b.tb, 0)
  const bytesPerHour = (n(i.mbps, 0.1, 1e6) * 1e6 / 8) * (n(i.linkEfficiency, 1, 100) / 100) * 3600
  return {
    fullTB, incTB, totalTB, points, breakdown,
    fullHours: (fullTB * 1e12) / bytesPerHour,
    incHours: (incTB * 1e12) / bytesPerHour,
    growthTB: totalTB * (n(i.growthPct, -90, 500) / 100),
  }
}

export function fmtHours(h: number): string {
  if (h < 1 / 60) return 'under a minute'
  if (h < 1) return `${Math.round(h * 60)} min`
  if (h < 48) return `${h.toFixed(1)} h`
  return `${(h / 24).toFixed(1)} days`
}
