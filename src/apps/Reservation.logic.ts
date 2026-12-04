/** Reserved instance / savings plan break-even maths. Prices come from the user. */

export type Inputs = {
  hourly: number // on-demand price per hour
  instances: number
  discount1: number // % off on-demand for a 1-year commitment
  discount3: number // % off for 3 years
  upfrontPct: number // % of the commitment paid up front (0, ~50, 100)
  expectedUse: number // % of hours you’ll actually run it
}

export const DEFAULTS: Inputs = { hourly: 0.192, instances: 4, discount1: 35, discount3: 55, upfrontPct: 0, expectedUse: 100 }
const HOURS_YEAR = 8760

export type Option = { key: 'od' | '1y' | '3y'; name: string; years: number; commitment: number; upfront: number; costOverTerm: number; effectiveHourly: number; breakEvenUse: number; savingVsOd: number }

export function compare(i: Inputs): Option[] {
  const n = Math.max(0, i.instances)
  const use = Math.min(100, Math.max(0, i.expectedUse)) / 100
  const term = 3 // compare everything over 3 years
  const od = i.hourly * HOURS_YEAR * term * n * use
  const mk = (key: '1y' | '3y', years: number, disc: number): Option => {
    const rate = i.hourly * (1 - Math.min(95, Math.max(0, disc)) / 100)
    const perTerm = rate * HOURS_YEAR * years * n // committed: paid whether used or not
    const commitment = perTerm * (term / years)
    return {
      key, name: key === '1y' ? '1-year commitment (renewed)' : '3-year commitment', years,
      commitment, upfront: perTerm * (Math.min(100, Math.max(0, i.upfrontPct)) / 100), costOverTerm: commitment,
      effectiveHourly: use ? rate / use : Infinity,
      breakEvenUse: (1 - Math.min(95, Math.max(0, disc)) / 100) * 100,
      savingVsOd: od - commitment,
    }
  }
  return [
    { key: 'od', name: 'On-demand / pay-as-you-go', years: 0, commitment: 0, upfront: 0, costOverTerm: od, effectiveHourly: i.hourly, breakEvenUse: 0, savingVsOd: 0 },
    mk('1y', 1, i.discount1),
    mk('3y', 3, i.discount3),
  ]
}

/** Months until a commitment has saved more than it costs relative to on-demand, at the expected usage. */
export function monthsToBreakEven(hourly: number, disc: number, use: number, upfrontPct: number, years: number): number | null {
  const u = Math.min(100, Math.max(0, use)) / 100
  const rate = hourly * (1 - disc / 100)
  const monthOd = hourly * 730 * u
  const monthCommit = rate * 730
  if (monthOd <= monthCommit) return null // never pays off
  const upfront = rate * HOURS_YEAR * years * (upfrontPct / 100)
  const monthlyRecurring = monthCommit * (1 - upfrontPct / 100)
  // cumulative commit = upfront + m * monthlyRecurring ; cumulative od = m * monthOd
  const m = upfront / (monthOd - monthlyRecurring)
  return Math.max(0, m)
}
