/**
 * Cloud vs on-premises total cost of ownership, year by year. Every rate is an input,
 * because hardware, power and cloud discounts vary too much for a single "right" number.
 */

export type Inputs = {
  years: number
  // On-premises
  servers: number
  serverCost: number // purchase price per server
  refreshYears: number
  buyNow: boolean // false = existing hardware, first refresh due later
  firstRefreshYear: number
  watts: number // average draw per server
  kwhPrice: number
  pue: number
  rackPerServerYear: number // space / colo
  hwSupportPct: number // % of hardware price per year
  storageTbOnPrem: number
  storageCostPerTbOnPrem: number // purchase, refreshed with servers
  onPremLicencesYear: number
  networkYear: number
  onPremFte: number
  // Cloud
  computeMonth: number
  cloudStorageTb: number
  cloudStorageTbMonth: number
  egressTbMonth: number
  egressPerGb: number
  supportPct: number // % of cloud bill
  commitDiscountPct: number // reservations / savings plans on compute
  cloudLicencesYear: number
  migrationOneOff: number
  cloudFte: number
  // Shared
  fteCost: number
  growthPct: number // yearly growth in capacity (applies to both)
}

export const DEFAULTS: Inputs = {
  years: 5,
  servers: 10, serverCost: 14000, refreshYears: 5, buyNow: true, firstRefreshYear: 3,
  watts: 450, kwhPrice: 0.25, pue: 1.6, rackPerServerYear: 700, hwSupportPct: 8,
  storageTbOnPrem: 40, storageCostPerTbOnPrem: 600, onPremLicencesYear: 12000, networkYear: 6000, onPremFte: 1.5,
  computeMonth: 4500, cloudStorageTb: 40, cloudStorageTbMonth: 60, egressTbMonth: 2, egressPerGb: 0.08,
  supportPct: 5, commitDiscountPct: 30, cloudLicencesYear: 8000, migrationOneOff: 40000, cloudFte: 1,
  fteCost: 75000, growthPct: 10,
}

export type Year = { year: number; onPrem: number; cloud: number; onPremCum: number; cloudCum: number; onPremCapex: number }
const n = (v: number, lo = 0, hi = 1e12) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo))

export function project(i: Inputs): Year[] {
  const years = Math.round(n(i.years, 1, 15))
  const g = n(i.growthPct, -50, 200) / 100
  const refresh = Math.max(1, Math.round(n(i.refreshYears, 1, 15)))
  const out: Year[] = []
  let onCum = 0, clCum = 0
  for (let y = 1; y <= years; y++) {
    const scale = Math.pow(1 + g, y - 1)
    const servers = Math.ceil(n(i.servers, 0, 1e6) * scale)
    // capex: buy in year 1 (or the first refresh year), then every `refresh` years; growth bought as needed
    const firstBuy = i.buyNow ? 1 : Math.max(1, Math.round(n(i.firstRefreshYear, 1, 15)))
    const refreshYear = y >= firstBuy && (y - firstBuy) % refresh === 0
    const prevServers = y === 1 ? (i.buyNow ? 0 : Math.ceil(n(i.servers, 0, 1e6))) : Math.ceil(n(i.servers, 0, 1e6) * Math.pow(1 + g, y - 2))
    const unitsToBuy = refreshYear ? servers : Math.max(0, servers - prevServers)
    const storageTb = n(i.storageTbOnPrem, 0, 1e7) * scale
    const prevStorage = y === 1 ? (i.buyNow ? 0 : n(i.storageTbOnPrem, 0, 1e7)) : n(i.storageTbOnPrem, 0, 1e7) * Math.pow(1 + g, y - 2)
    const storageToBuy = refreshYear ? storageTb : Math.max(0, storageTb - prevStorage)
    const capex = unitsToBuy * n(i.serverCost) + storageToBuy * n(i.storageCostPerTbOnPrem)
    const power = servers * n(i.watts, 0, 10000) / 1000 * 8760 * n(i.kwhPrice, 0, 10) * n(i.pue, 1, 3)
    const opex = power + servers * n(i.rackPerServerYear) + servers * n(i.serverCost) * n(i.hwSupportPct, 0, 100) / 100
      + n(i.onPremLicencesYear) * scale + n(i.networkYear) + n(i.onPremFte, 0, 1000) * n(i.fteCost)
    const onPrem = capex + opex

    const compute = n(i.computeMonth) * 12 * scale * (1 - n(i.commitDiscountPct, 0, 90) / 100)
    const storage = n(i.cloudStorageTb, 0, 1e7) * scale * n(i.cloudStorageTbMonth) * 12
    const egress = n(i.egressTbMonth, 0, 1e6) * scale * 1024 * n(i.egressPerGb, 0, 10) * 12
    const bill = compute + storage + egress
    const cloud = bill * (1 + n(i.supportPct, 0, 100) / 100) + n(i.cloudLicencesYear) * scale + n(i.cloudFte, 0, 1000) * n(i.fteCost) + (y === 1 ? n(i.migrationOneOff) : 0)

    onCum += onPrem
    clCum += cloud
    out.push({ year: y, onPrem, cloud, onPremCum: onCum, cloudCum: clCum, onPremCapex: capex })
  }
  return out
}

/** First year in which the cumulative cost of cloud becomes lower (or higher) than on-premises. */
export function crossover(ys: Year[]): { year: number; cheaper: 'cloud' | 'onprem' } | null {
  if (!ys.length) return null
  const firstCheaper = ys[0].cloudCum < ys[0].onPremCum ? 'cloud' : 'onprem'
  for (const y of ys) {
    const now = y.cloudCum < y.onPremCum ? 'cloud' : 'onprem'
    if (now !== firstCheaper) return { year: y.year, cheaper: now }
  }
  return null
}
