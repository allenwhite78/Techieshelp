/**
 * Rack power and cooling: watts, VA/kVA, BTU/h, current per phase and PDU sizing.
 * BTU/h = W × 3.412. 1 ton of cooling = 12,000 BTU/h. Single-phase A = W / (V × PF); three-phase A = W / (√3 × V(line) × PF).
 */

export type Item = { name: string; qty: number; watts: number }
export type Supply = 'uk1' | 'uk3' | 'us120' | 'us208' | 'us208-3' | 'eu1'
export const SUPPLIES: Record<Supply, { label: string; volts: number; phases: 1 | 3 }> = {
  uk1: { label: '230 V single-phase (UK / EU)', volts: 230, phases: 1 },
  eu1: { label: '220 V single-phase', volts: 220, phases: 1 },
  uk3: { label: '400 V three-phase (UK / EU)', volts: 400, phases: 3 },
  us120: { label: '120 V single-phase (US)', volts: 120, phases: 1 },
  us208: { label: '208 V single-phase (US, two legs)', volts: 208, phases: 1 },
  'us208-3': { label: '208 V three-phase (US)', volts: 208, phases: 3 },
}

export const PRESETS: Item[] = [
  { name: '1U server', qty: 1, watts: 350 }, { name: '2U server', qty: 1, watts: 600 }, { name: 'GPU server', qty: 1, watts: 2500 },
  { name: 'Blade chassis', qty: 1, watts: 4000 }, { name: 'Storage array', qty: 1, watts: 800 }, { name: 'Top-of-rack switch', qty: 1, watts: 150 },
  { name: 'Core switch', qty: 1, watts: 600 }, { name: 'Firewall', qty: 1, watts: 120 }, { name: 'KVM / console', qty: 1, watts: 30 }, { name: 'Tape library', qty: 1, watts: 200 },
]

export type Inputs = { items: Item[]; loadPct: number; pf: number; supply: Supply; pduAmps: number; redundant: boolean; growthPct: number }

export type Result = {
  nameplate: number; watts: number; withGrowth: number; va: number; btu: number; tons: number; coolingKw: number
  amps: number; ampsPerPhase: number; pduCapacityW: number; pdus: number; pduLoadPct: number; warnings: string[]
}

export function calculate(i: Inputs): Result {
  const nameplate = i.items.reduce((n, x) => n + Math.max(0, x.qty) * Math.max(0, x.watts), 0)
  const watts = nameplate * (i.loadPct / 100)
  const withGrowth = watts * (1 + i.growthPct / 100)
  const pf = Math.min(1, Math.max(0.5, i.pf))
  const va = withGrowth / pf
  const s = SUPPLIES[i.supply] ?? SUPPLIES.uk1
  const amps = s.phases === 3 ? withGrowth / (Math.sqrt(3) * s.volts * pf) : withGrowth / (s.volts * pf)
  const ampsPerPhase = amps // for three-phase this is the line current, shared across the three phases
  // Continuous load limit: plan PDUs at 80% of their rating.
  const pduCapacityW = s.phases === 3 ? Math.sqrt(3) * s.volts * i.pduAmps * pf * 0.8 : s.volts * i.pduAmps * pf * 0.8
  const perFeed = Math.max(1, Math.ceil(withGrowth / pduCapacityW))
  const pdus = i.redundant ? perFeed * 2 : perFeed
  // With A+B feeds each side must carry the whole load if the other fails.
  const pduLoadPct = (withGrowth / perFeed / (pduCapacityW / 0.8)) * 100
  const warnings: string[] = []
  if (withGrowth > 10000) warnings.push('Over 10 kW per rack needs high-density cooling (in-row units, rear-door heat exchangers or containment).')
  if (i.redundant) warnings.push('With A and B feeds, keep each PDU under 40% of its rating so either side can take the full load at 80%.')
  if (i.loadPct > 90) warnings.push('Nameplate ratings are worst case; measured load is usually 40–70% of nameplate. Use measured values where you can.')
  return { nameplate, watts, withGrowth, va, btu: withGrowth * 3.412, tons: (withGrowth * 3.412) / 12000, coolingKw: withGrowth / 1000, amps, ampsPerPhase, pduCapacityW, pdus, pduLoadPct, warnings }
}
