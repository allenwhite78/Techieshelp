/** Cloud unit economics: cost per business unit now and as volume grows. Pure functions. */

export type Line = { service: string; monthly: number; fixedPct: number } // fixedPct: share that doesn't move with volume
export type Inputs = { unit: string; volume: number; growthPct: number; months: number; lines: Line[]; currency: string; target: number }

export const DEFAULTS: Inputs = {
  unit: 'active customer', volume: 4000, growthPct: 6, months: 12, currency: '£', target: 2,
  lines: [
    { service: 'Compute (App Service, AKS)', monthly: 4200, fixedPct: 40 },
    { service: 'Database', monthly: 2600, fixedPct: 70 },
    { service: 'Storage and backup', monthly: 900, fixedPct: 20 },
    { service: 'Networking and egress', monthly: 650, fixedPct: 10 },
    { service: 'Monitoring and logging', monthly: 700, fixedPct: 30 },
    { service: 'Support and shared services', monthly: 1200, fixedPct: 100 },
  ],
}

export function split(i: Inputs) {
  const total = i.lines.reduce((a, l) => a + Math.max(0, l.monthly), 0)
  const fixed = i.lines.reduce((a, l) => a + Math.max(0, l.monthly) * clamp(l.fixedPct) / 100, 0)
  return { total, fixed, variable: total - fixed }
}
const clamp = (n: number) => Math.min(100, Math.max(0, n))

export function calc(i: Inputs) {
  const { total, fixed, variable } = split(i)
  const vol = Math.max(1, i.volume)
  const varPerUnit = variable / vol
  const now = total / vol
  const g = i.growthPct / 100
  const months = Math.max(1, Math.min(60, Math.round(i.months)))
  const proj = Array.from({ length: months + 1 }, (_, m) => {
    const v = vol * (1 + g) ** m
    const cost = fixed + varPerUnit * v
    return { month: m, volume: v, cost, unitCost: cost / v }
  })
  const end = proj[proj.length - 1]
  // volume needed to reach the target unit cost: fixed / (target - varPerUnit)
  const breakEvenVolume = i.target > varPerUnit ? fixed / (i.target - varPerUnit) : null
  return {
    total, fixed, variable, now, varPerUnit, fixedPerUnit: fixed / vol, proj, end,
    perLine: i.lines.map((l) => ({ ...l, perUnit: Math.max(0, l.monthly) / vol, share: total ? (Math.max(0, l.monthly) / total) * 100 : 0 })),
    breakEvenVolume, fixedShare: total ? (fixed / total) * 100 : 0,
  }
}

export function insight(i: Inputs, r: ReturnType<typeof calc>): string[] {
  const out: string[] = []
  const c = i.currency
  out.push(`Each ${i.unit} costs ${c}${r.now.toFixed(2)} a month: ${c}${r.fixedPerUnit.toFixed(2)} of fixed platform cost and ${c}${r.varPerUnit.toFixed(2)} that grows with usage.`)
  if (i.growthPct > 0) out.push(`At ${i.growthPct}% growth a month, unit cost falls to ${c}${r.end.unitCost.toFixed(2)} in ${i.months} months as fixed costs spread over more ${i.unit}s.`)
  if (i.growthPct < 0) out.push(`Volume is shrinking, so fixed costs weigh more on each ${i.unit}: unit cost rises to ${c}${r.end.unitCost.toFixed(2)}.`)
  if (r.fixedShare > 60) out.push(`${r.fixedShare.toFixed(0)}% of spend is fixed. Rightsizing, reservations and shutting down idle environments will move the unit cost more than per-request optimisation.`)
  else if (r.fixedShare < 30) out.push(`Most spend scales with usage, so efficiency per request (caching, query tuning, smaller payloads) has the biggest effect.`)
  if (i.target > 0) {
    if (r.now <= i.target) out.push(`You’re within the ${c}${i.target.toFixed(2)} target.`)
    else if (r.breakEvenVolume) out.push(`To reach ${c}${i.target.toFixed(2)} per ${i.unit} at today’s costs you need about ${Math.ceil(r.breakEvenVolume).toLocaleString('en-GB')} ${i.unit}s, or lower costs.`)
    else out.push(`The variable cost alone (${c}${r.varPerUnit.toFixed(2)}) is above the ${c}${i.target.toFixed(2)} target, so growth won’t get you there: the variable cost must come down.`)
  }
  const top = [...r.perLine].sort((a, b) => b.monthly - a.monthly)[0]
  if (top) out.push(`${top.service} is the biggest line at ${top.share.toFixed(0)}% of spend.`)
  return out
}

export function toCsv(i: Inputs, r: ReturnType<typeof calc>): string {
  return [['Month', `Volume (${i.unit})`, 'Monthly cost', 'Cost per unit'], ...r.proj.map((p) => [String(p.month), p.volume.toFixed(0), p.cost.toFixed(2), p.unitCost.toFixed(4)])].map((x) => x.join(',')).join('\n')
}
