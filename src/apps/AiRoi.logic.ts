// AI licence ROI: users × adoption × hours saved × loaded cost, against licence and enablement costs,
// month by month with an adoption ramp. All prices are editable examples.

import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'

export const SOURCES: Source[] = [
  { label: 'Microsoft: Microsoft 365 Copilot enterprise pricing (UK)', url: 'https://www.microsoft.com/en-gb/copilot/pricing/enterprise' },
  { label: 'Microsoft: Copilot Business pricing (UK)', url: 'https://www.microsoft.com/en-gb/copilot/pricing/business' },
  { label: 'OpenAI: ChatGPT Business', url: 'https://help.openai.com/en/articles/8792828-chatgpt-business-overview' },
  { label: 'GitHub: Copilot licences', url: 'https://docs.github.com/en/billing/concepts/product-billing/github-copilot-licenses' },
  { label: 'Anthropic: Claude plans', url: 'https://claude.com/pricing' },
]

export const PRESETS = [
  { key: 'm365-ent', label: 'Microsoft 365 Copilot (enterprise add-on)', price: 23.1, currency: '£', note: 'UK list price, annual commitment, ex VAT. Needs a qualifying Microsoft 365 plan.' },
  { key: 'm365-bus', label: 'Microsoft 365 Copilot Business (up to 300 users)', price: 16.1, currency: '£', note: 'UK list price, annual commitment, ex VAT. Add-on to an eligible Business plan. Promotional price £13.80 for the first year if bought by 31 December 2026.' },
  { key: 'chatgpt', label: 'ChatGPT Business (standard seat)', price: 20, currency: '$', note: 'US$ list price per seat, billed annually; $25 billed monthly. Premium seats are $100, or $125 monthly.' },
  { key: 'claude-team', label: 'Claude Team (standard seat)', price: 20, currency: '$', note: 'US$ list price per seat plus tax, billed annually; $25 billed monthly. For 2 to 150 people. Premium seats are $100, or $125 monthly.' },
  { key: 'gh-bus', label: 'GitHub Copilot Business', price: 19, currency: '$', note: 'US$ per user per month. Includes 1,900 AI credits a user; extra credits are $0.01 each.' },
  { key: 'gh-ent', label: 'GitHub Copilot Enterprise', price: 39, currency: '$', note: 'US$ per user per month, GitHub Enterprise Cloud only. Includes 3,900 AI credits a user; extra credits are $0.01 each.' },
] as const

export type Inputs = {
  preset: string; currency: string; price: number; users: number; adoption: number; ramp: number
  hours: number; realise: number; rate: number; weeks: number; oneOff: number; ongoing: number; horizon: number
}
export const DEFAULTS: Inputs = { preset: 'm365-ent', currency: '£', price: 23.1, users: 200, adoption: 60, ramp: 6, hours: 1.5, realise: 50, rate: 32, weeks: 46, oneOff: 15000, ongoing: 12000, horizon: 36 }

export type Month = { m: number; adoption: number; cost: number; value: number; net: number; cum: number }

export function months(s: Inputs): Month[] {
  const out: Month[] = []
  let cum = 0
  const n = Math.max(1, Math.min(120, Math.round(s.horizon)))
  for (let m = 1; m <= n; m++) {
    const ramp = s.ramp > 0 ? Math.min(1, m / s.ramp) : 1
    const adoption = (s.adoption / 100) * ramp
    const value = s.users * adoption * s.hours * (s.weeks / 12) * (s.realise / 100) * s.rate
    const cost = s.users * s.price + s.ongoing / 12 + (m === 1 ? s.oneOff : 0)
    const net = value - cost
    cum += net
    out.push({ m, adoption, cost, value, net, cum })
  }
  return out
}

export function summary(s: Inputs) {
  const ms = months(s)
  const totalCost = ms.reduce((a, x) => a + x.cost, 0)
  const totalValue = ms.reduce((a, x) => a + x.value, 0)
  const pay = ms.find((x) => x.cum >= 0)
  const yearCost = s.users * s.price * 12 + s.ongoing
  const activeUsers = s.users * s.adoption / 100
  const valuePerHour = s.weeks * (s.realise / 100) * s.rate // per active user per (hour/week) per year
  const yearValue = activeUsers * s.hours * valuePerHour
  const breakEvenHours = activeUsers > 0 && valuePerHour > 0 ? yearCost / (activeUsers * valuePerHour) : Infinity
  return {
    ms, totalCost, totalValue, net: totalValue - totalCost, roi: totalCost ? (totalValue - totalCost) / totalCost : 0,
    payback: pay ? pay.m : null, yearCost, yearValue, yearNet: yearValue - yearCost,
    breakEvenHours, breakEvenMinsPerDay: breakEvenHours * 60 / 5,
    costPerActive: activeUsers > 0 ? yearCost / activeUsers / 12 : Infinity,
  }
}

export const HOURS_GRID = [0.5, 1, 1.5, 2, 3, 4]
export const ADOPT_GRID = [25, 50, 75, 100]
export function grid(s: Inputs) {
  return HOURS_GRID.map((h) => ({ h, cells: ADOPT_GRID.map((a) => ({ a, net: summary({ ...s, hours: h, adoption: a }).net })) }))
}

const SENS: { k: keyof Inputs; label: string }[] = [
  { k: 'hours', label: 'Hours saved a week' },
  { k: 'adoption', label: 'Adoption' },
  { k: 'realise', label: 'Time turned into value' },
  { k: 'rate', label: 'Loaded hourly cost' },
  { k: 'price', label: 'Licence price' },
  { k: 'oneOff', label: 'One-off costs' },
  { k: 'ongoing', label: 'Running costs' },
]
/** Effect of each input moving ±25% on net value over the horizon, biggest first. */
export function tornado(s: Inputs) {
  const base = summary(s).net
  return SENS.map(({ k, label }) => {
    const lo = summary({ ...s, [k]: (s[k] as number) * 0.75 }).net - base
    const hi = summary({ ...s, [k]: k === 'adoption' || k === 'realise' ? Math.min(100, (s[k] as number) * 1.25) : (s[k] as number) * 1.25 }).net - base
    return { k, label, lo, hi, swing: Math.abs(hi - lo) }
  }).sort((a, b) => b.swing - a.swing)
}

export function hourly(salary: number, onCostPct: number, hoursYear: number) {
  return hoursYear > 0 ? (salary * (1 + onCostPct / 100)) / hoursYear : 0
}

export function checks(s: Inputs): { level: 'warn' | 'info'; text: string }[] {
  const out: { level: 'warn' | 'info'; text: string }[] = []
  const p = PRESETS.find((x) => x.key === s.preset)
  if (p && p.currency !== s.currency) out.push({ level: 'warn', text: `${p.label} is priced in ${p.currency === '$' ? 'US dollars' : 'pounds'}. Convert the licence price or set every cost in the same currency.` })
  if (s.hours > 4) out.push({ level: 'warn', text: 'More than 4 hours a week saved per active user is optimistic. Measure a pilot group before using a figure this high.' })
  if (s.realise >= 90) out.push({ level: 'warn', text: 'Time saved rarely all becomes value. Unless freed hours are redeployed to measurable work, 30–60% is a more defensible figure.' })
  if (s.adoption >= 90) out.push({ level: 'warn', text: 'Few rollouts reach 90% weekly active use. Check usage reports after a pilot and consider licensing only regular users.' })
  if (s.oneOff === 0) out.push({ level: 'info', text: 'No one-off costs entered. Training, data access clean-up (oversharing), pilots and champions usually cost something.' })
  if (s.ramp === 0) out.push({ level: 'info', text: 'No adoption ramp: the model assumes full use from day one.' })
  return out
}

export function fmtMoney(n: number, c: string) {
  if (!Number.isFinite(n)) return '–'
  const a = Math.abs(n)
  const v = a >= 1e6 ? `${(a / 1e6).toFixed(2)}m` : a >= 10_000 ? `${Math.round(a / 1000)}k` : Math.round(a).toLocaleString('en-GB')
  return `${n < 0 ? '−' : ''}${c}${v}`
}

export function csv(s: Inputs) {
  const rows = [['Month', 'Adoption %', 'Cost', 'Value', 'Net', 'Cumulative net']]
  for (const x of months(s)) rows.push([String(x.m), (x.adoption * 100).toFixed(1), x.cost.toFixed(2), x.value.toFixed(2), x.net.toFixed(2), x.cum.toFixed(2)])
  return rows.map((r) => r.join(',')).join('\n')
}
