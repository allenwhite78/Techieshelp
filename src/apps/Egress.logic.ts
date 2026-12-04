/** Cloud data transfer (egress) costs for AWS and Azure. USD per GB, 1 TB = 1,000 GB. */

export const LAST_CHECKED = 'December 2026'
export const SOURCES = [
  { label: 'Azure bandwidth pricing (Microsoft)', url: 'https://azure.microsoft.com/en-us/pricing/details/bandwidth/' },
  { label: 'Amazon EC2 on-demand pricing: data transfer (AWS)', url: 'https://aws.amazon.com/ec2/pricing/on-demand/' },
]

export type Tier = { upToGB: number; price: number }
export type Provider = 'aws' | 'azure'

/** Internet egress tiers from US and European regions (monthly, after the 100 GB free allowance). */
export const INTERNET: Record<Provider, Tier[]> = {
  aws: [{ upToGB: 100, price: 0 }, { upToGB: 10_000, price: 0.09 }, { upToGB: 50_000, price: 0.085 }, { upToGB: 150_000, price: 0.07 }, { upToGB: Infinity, price: 0.05 }],
  azure: [{ upToGB: 100, price: 0 }, { upToGB: 10_100, price: 0.087 }, { upToGB: 50_100, price: 0.083 }, { upToGB: 150_100, price: 0.07 }, { upToGB: Infinity, price: 0.05 }],
}

export const RATES: Record<Provider, { crossZone: number; crossZoneBothWays: boolean; interRegionSameContinent: number; interRegionOtherContinent: number; nat: number; natLabel: string }> = {
  aws: { crossZone: 0.01, crossZoneBothWays: true, interRegionSameContinent: 0.02, interRegionOtherContinent: 0.02, nat: 0.045, natLabel: 'NAT Gateway processing' },
  azure: { crossZone: 0, crossZoneBothWays: false, interRegionSameContinent: 0.02, interRegionOtherContinent: 0.05, nat: 0.045, natLabel: 'NAT Gateway processing' },
}

export function tiered(gb: number, tiers: Tier[]): { cost: number; lines: { from: number; to: number; gb: number; price: number }[] } {
  let prev = 0, cost = 0
  const lines: { from: number; to: number; gb: number; price: number }[] = []
  for (const t of tiers) {
    if (gb <= prev) break
    const inTier = Math.min(gb, t.upToGB) - prev
    if (inTier > 0) { cost += inTier * t.price; lines.push({ from: prev, to: Math.min(gb, t.upToGB), gb: inTier, price: t.price }) }
    prev = t.upToGB
  }
  return { cost, lines }
}

export type Flows = { internetTB: number; crossZoneTB: number; interRegionTB: number; otherContinent: boolean; natTB: number }

export function monthly(p: Provider, f: Flows) {
  const r = RATES[p]
  const internet = tiered(Math.max(0, f.internetTB) * 1000, INTERNET[p])
  const crossZone = Math.max(0, f.crossZoneTB) * 1000 * r.crossZone * (r.crossZoneBothWays ? 2 : 1)
  const interRegion = Math.max(0, f.interRegionTB) * 1000 * (f.otherContinent ? r.interRegionOtherContinent : r.interRegionSameContinent)
  const nat = Math.max(0, f.natTB) * 1000 * r.nat
  return { internet: internet.cost, tiers: internet.lines, crossZone, interRegion, nat, total: internet.cost + crossZone + interRegion + nat }
}
