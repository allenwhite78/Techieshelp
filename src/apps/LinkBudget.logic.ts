/** Fibre link loss against common optics' channel limits, plus copper distance limits. Pure functions. */

export type Fibre = 'OM3' | 'OM4' | 'OM5' | 'OS2'
export type Optic = { id: string; name: string; fibre: 'mm' | 'sm'; wavelength: number; reach: Partial<Record<Fibre, number>>; maxLoss: Partial<Record<Fibre, number>> }

/**
 * Typical IEEE 802.3 channel insertion loss limits and reaches (last checked Dec 2026).
 * Always confirm against the transceiver datasheet.
 */
export const OPTICS: Optic[] = [
  { id: '1g-sx', name: '1000BASE-SX', fibre: 'mm', wavelength: 850, reach: { OM3: 1000, OM4: 1100, OM5: 1100 }, maxLoss: { OM3: 4.5, OM4: 4.8, OM5: 4.8 } },
  { id: '1g-lx', name: '1000BASE-LX', fibre: 'sm', wavelength: 1310, reach: { OS2: 10000 }, maxLoss: { OS2: 6.0 } },
  { id: '10g-sr', name: '10GBASE-SR', fibre: 'mm', wavelength: 850, reach: { OM3: 300, OM4: 400, OM5: 400 }, maxLoss: { OM3: 2.6, OM4: 2.9, OM5: 2.9 } },
  { id: '10g-lr', name: '10GBASE-LR', fibre: 'sm', wavelength: 1310, reach: { OS2: 10000 }, maxLoss: { OS2: 6.2 } },
  { id: '10g-er', name: '10GBASE-ER', fibre: 'sm', wavelength: 1550, reach: { OS2: 40000 }, maxLoss: { OS2: 11.0 } },
  { id: '25g-sr', name: '25GBASE-SR', fibre: 'mm', wavelength: 850, reach: { OM3: 70, OM4: 100, OM5: 100 }, maxLoss: { OM3: 1.8, OM4: 1.9, OM5: 1.9 } },
  { id: '25g-lr', name: '25GBASE-LR', fibre: 'sm', wavelength: 1310, reach: { OS2: 10000 }, maxLoss: { OS2: 6.3 } },
  { id: '40g-sr4', name: '40GBASE-SR4', fibre: 'mm', wavelength: 850, reach: { OM3: 100, OM4: 150, OM5: 150 }, maxLoss: { OM3: 1.9, OM4: 1.5, OM5: 1.5 } },
  { id: '40g-lr4', name: '40GBASE-LR4', fibre: 'sm', wavelength: 1310, reach: { OS2: 10000 }, maxLoss: { OS2: 6.7 } },
  { id: '100g-sr4', name: '100GBASE-SR4', fibre: 'mm', wavelength: 850, reach: { OM3: 70, OM4: 100, OM5: 100 }, maxLoss: { OM3: 1.8, OM4: 1.9, OM5: 1.9 } },
  { id: '100g-lr4', name: '100GBASE-LR4', fibre: 'sm', wavelength: 1310, reach: { OS2: 10000 }, maxLoss: { OS2: 6.3 } },
]

/** Maximum cable attenuation, dB per km (TIA-568 / ISO 11801 cabled fibre). */
export const ATTEN: Record<Fibre, Record<number, number>> = {
  OM3: { 850: 3.0, 1300: 1.0 }, OM4: { 850: 3.0, 1300: 1.0 }, OM5: { 850: 3.0, 1300: 1.0 },
  OS2: { 1310: 0.4, 1550: 0.3 },
}

export type Inputs = { optic: string; fibre: Fibre; metres: number; connectors: number; connLoss: number; splices: number; spliceLoss: number }
export const DEFAULTS: Inputs = { optic: '10g-sr', fibre: 'OM4', metres: 250, connectors: 4, connLoss: 0.5, splices: 0, spliceLoss: 0.3 }

export function calc(i: Inputs) {
  const optic = OPTICS.find((o) => o.id === i.optic) ?? OPTICS[0]
  const compatible = optic.fibre === 'sm' ? i.fibre === 'OS2' : i.fibre !== 'OS2'
  const perKm = ATTEN[i.fibre][optic.wavelength] ?? ATTEN[i.fibre][optic.fibre === 'sm' ? 1310 : 850]
  const cable = (Math.max(0, i.metres) / 1000) * perKm
  const conn = Math.max(0, i.connectors) * Math.max(0, i.connLoss)
  const splice = Math.max(0, i.splices) * Math.max(0, i.spliceLoss)
  const total = cable + conn + splice
  const budget = optic.maxLoss[i.fibre] ?? 0
  const reach = optic.reach[i.fibre] ?? 0
  const margin = budget - total
  const withinReach = i.metres <= reach
  const ok = compatible && margin >= 0 && withinReach
  return { optic, compatible, perKm, cable, conn, splice, total, budget, reach, margin, withinReach, ok }
}

export function verdict(r: ReturnType<typeof calc>, i: Inputs): string {
  if (!r.compatible) return `${r.optic.name} needs ${r.optic.fibre === 'sm' ? 'single-mode (OS2)' : 'multimode (OM3/OM4/OM5)'} fibre.`
  if (!r.withinReach) return `${i.metres} m is beyond ${r.optic.name}’s ${r.reach} m reach on ${i.fibre}. Use a longer-reach optic${r.optic.fibre === 'mm' ? ' or single-mode fibre' : ''}.`
  if (r.margin < 0) return `Over budget by ${(-r.margin).toFixed(2)} dB: cut connectors or splices, clean and re-terminate, or use a longer-reach optic.`
  if (r.margin < 0.5) return `Works on paper with only ${r.margin.toFixed(2)} dB to spare. Dirty connectors or a tight bend could break it.`
  return `Fine: ${r.margin.toFixed(2)} dB of margin.`
}

export const COPPER = [
  { cat: 'Cat5e', speeds: '1 Gbps to 100 m; 2.5 Gbps to 100 m', mhz: 100 },
  { cat: 'Cat6', speeds: '1 Gbps to 100 m; 5 Gbps to 100 m; 10 Gbps to 37–55 m', mhz: 250 },
  { cat: 'Cat6A', speeds: '10 Gbps to 100 m', mhz: 500 },
  { cat: 'Cat8', speeds: '25 or 40 Gbps to 30 m (data centre)', mhz: 2000 },
]
