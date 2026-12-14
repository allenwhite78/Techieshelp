/**
 * Totals by billing period, and this month against last: the comparison every view shows once a second month is
 * loaded (amendment A). One currency at a time; a project with two currencies is compared per currency.
 */
import { lit, type SqlEngine } from '../engines/sql/engine'
import { COSTS_TABLE } from './model'
import type { CostProject } from './project'

export type PeriodTotal = { period: string; currency: string; billed: string; effective: string; rows: number }

/** The WHERE clause for the reader's include/exclude switches. */
export function kindFilter(s: CostProject['settings']): string {
  const out = ["x_ChargeKind IN ('usage', 'purchase', 'adjustment'"]
  if (s.includeCredits) out.push("'credit'")
  if (s.includeRefunds) out.push("'refund'")
  if (s.includeTax) out.push("'tax'")
  return `${out.join(', ')})`
}

export const PERIOD_EXPR = "strftime(COALESCE(BillingPeriodStart, ChargePeriodStart), '%Y-%m')"

export async function periodTotals(e: SqlEngine, settings: CostProject['settings']): Promise<PeriodTotal[]> {
  return e.query<PeriodTotal>(
    `SELECT ${PERIOD_EXPR} AS period, COALESCE(BillingCurrency, '?') AS currency,
       SUM(BilledCost)::VARCHAR AS billed, SUM(EffectiveCost)::VARCHAR AS effective, COUNT(*)::INTEGER AS rows
     FROM ${COSTS_TABLE} WHERE ${kindFilter(settings)} AND ${PERIOD_EXPR} IS NOT NULL
     GROUP BY ALL ORDER BY period, currency`,
  )
}

export type Change = { current: string; previous: string | null; change: string | null; percent: number | null }

/** Exact difference and percentage, from decimal strings (no floating point on the money itself). */
export function compare(current: string, previous: string | null | undefined): Change {
  if (previous == null) return { current, previous: null, change: null, percent: null }
  const scale = 10
  const toInt = (s: string) => {
    const neg = s.startsWith('-')
    const [i, f = ''] = s.replace('-', '').split('.')
    const v = BigInt(i || '0') * 10n ** BigInt(scale) + BigInt((f + '0'.repeat(scale)).slice(0, scale))
    return neg ? -v : v
  }
  const toStr = (v: bigint) => {
    const neg = v < 0n
    const a = neg ? -v : v
    const i = a / 10n ** BigInt(scale)
    const f = (a % 10n ** BigInt(scale)).toString().padStart(scale, '0')
    return `${neg ? '-' : ''}${i}.${f}`
  }
  const c = toInt(current)
  const p = toInt(previous)
  const percent = p === 0n ? null : Number(((c - p) * 1000000n) / (p < 0n ? -p : p)) / 10000
  return { current, previous, change: toStr(c - p), percent }
}

/** This month against last, per currency, on the reader's cost basis. */
export function monthOnMonth(totals: PeriodTotal[], basis: 'billed' | 'effective', current: string, previous?: string): { currency: string; change: Change }[] {
  const cur = totals.filter((t) => t.period === current)
  return cur.map((t) => {
    const prev = previous ? totals.find((x) => x.period === previous && x.currency === t.currency) : undefined
    return { currency: t.currency, change: compare(t[basis], prev ? prev[basis] : null) }
  })
}

/** Rows from one file only (for its detail panel). */
export const fileWhere = (fileId: string) => `x_SourceFile = ${lit(fileId)}`
