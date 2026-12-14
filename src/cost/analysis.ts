/**
 * The questions every Cost Explorer view asks of the `costs` table (cost explorer quality bar §1–2), as small
 * functions over the engine. Money comes back as exact decimal strings for totals and as numbers only for drawing.
 * Everything respects the shared filter bar and the reader's cost basis and include switches.
 */
import { ident, lit, type SqlEngine } from '../engines/sql/engine'
import { COSTS_TABLE } from './model'
import { PERIOD_EXPR, kindFilter } from './months'
import type { CostProject } from './project'

export type Dimension = 'provider' | 'account' | 'service' | 'region' | 'resource' | 'charge'
export const DIMENSION_COLUMN: Record<Dimension, string> = {
  provider: 'ProviderName',
  account: "COALESCE(SubAccountName, SubAccountId, BillingAccountName, BillingAccountId)",
  service: 'ServiceName',
  region: 'RegionId',
  resource: 'COALESCE(ResourceName, ResourceId)',
  charge: 'x_ChargeKind',
}
export const DIMENSION_LABEL: Record<Dimension, string> = { provider: 'Provider', account: 'Account', service: 'Service', region: 'Region', resource: 'Resource', charge: 'Charge type' }

/** The shared filter bar (quality bar §2). Empty lists mean "all". */
export type CostFilters = {
  providers: string[]
  accounts: string[]
  services: string[]
  regions: string[]
  /** A tag key and value, matched in the Tags text (`"key":"value"`, any spacing, key case as written). */
  tag?: { key: string; value: string }
  /** The spend map's zoom: provider → account → service, each optional. */
  zoom?: { provider?: string; account?: string; service?: string }
  /** Extra SQL built by the app itself (a budget's or team's scope); never saved or typed by the reader. */
  sql?: string
}
export const NO_FILTERS: CostFilters = { providers: [], accounts: [], services: [], regions: [] }

const inList = (expr: string, vals: string[]) => (vals.length ? `${expr} IN (${vals.map(lit).join(', ')})` : 'TRUE')
const reEscape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** WHERE for the filters and the include switches (not the period). */
export function whereFor(f: CostFilters, s: CostProject['settings']): string {
  const parts = [kindFilter(s), inList(DIMENSION_COLUMN.provider, f.providers), inList(DIMENSION_COLUMN.account, f.accounts), inList(DIMENSION_COLUMN.service, f.services), inList(DIMENSION_COLUMN.region, f.regions)]
  if (f.tag?.key) parts.push(`regexp_matches(COALESCE(Tags, ''), ${lit(`"${reEscape(f.tag.key)}"\\s*:\\s*"${reEscape(f.tag.value)}"`)})`)
  if (f.zoom?.provider) parts.push(`${DIMENSION_COLUMN.provider} = ${lit(f.zoom.provider)}`)
  if (f.zoom?.account) parts.push(`${DIMENSION_COLUMN.account} = ${lit(f.zoom.account)}`)
  if (f.zoom?.service) parts.push(`${DIMENSION_COLUMN.service} = ${lit(f.zoom.service)}`)
  if (f.sql) parts.push(`(${f.sql})`)
  return parts.filter((p) => p !== 'TRUE').join(' AND ') || 'TRUE'
}

const costCol = (s: CostProject['settings']) => (s.costBasis === 'billed' ? 'BilledCost' : 'EffectiveCost')
const periodIs = (p: string) => `${PERIOD_EXPR} = ${lit(p)}`

/** Distinct values for the filter bar, biggest spend first. */
export async function filterOptions(e: SqlEngine, dim: Dimension, s: CostProject['settings'], limit = 200): Promise<string[]> {
  const rows = await e.query<{ v: string }>(`SELECT ${DIMENSION_COLUMN[dim]} AS v FROM ${COSTS_TABLE} WHERE v IS NOT NULL GROUP BY 1 ORDER BY SUM(ABS(${costCol(s)})) DESC LIMIT ${limit}`)
  return rows.map((r) => r.v)
}

/** Tag keys in the data (from `"key":"value"` text), most spend first. */
export async function tagKeys(e: SqlEngine, limit = 100): Promise<string[]> {
  const rows = await e.query<{ k: string }>(
    `SELECT k FROM (SELECT UNNEST(regexp_extract_all(Tags, '"([^"]+)"\\s*:\\s*"[^"]*"', 1)) AS k, ABS(EffectiveCost) AS c FROM ${COSTS_TABLE} WHERE Tags IS NOT NULL) GROUP BY k ORDER BY SUM(c) DESC LIMIT ${limit}`,
  )
  return rows.map((r) => r.k)
}

export async function tagValues(e: SqlEngine, key: string, limit = 100): Promise<string[]> {
  const rows = await e.query<{ v: string }>(
    `SELECT v FROM (SELECT regexp_extract(Tags, ${lit(`"${reEscape(key)}"\\s*:\\s*"([^"]*)"`)}, 1) AS v, ABS(EffectiveCost) AS c FROM ${COSTS_TABLE} WHERE Tags IS NOT NULL) WHERE v <> '' GROUP BY v ORDER BY SUM(c) DESC LIMIT ${limit}`,
  )
  return rows.map((r) => r.v)
}

export type Day = { day: string; cost: number }

/**
 * Rows spread over the days they cover: a monthly fee or tax row (charge period longer than a day) is shared
 * evenly across its days, so daily views aren't dominated by the 1st and every total is unchanged.
 */
const spread = (where: string, s: CostProject['settings'], extra = '') => `(
  SELECT *, strftime(d, '%Y-%m-%d') AS day, ${costCol(s)} / n AS dcost FROM (
    SELECT *, GREATEST(1, date_diff('day', date_trunc('day', ChargePeriodStart), date_trunc('day', COALESCE(ChargePeriodEnd, ChargePeriodStart + INTERVAL 1 DAY)))) AS n,
      UNNEST(generate_series(date_trunc('day', ChargePeriodStart), date_trunc('day', ChargePeriodStart) + (GREATEST(1, date_diff('day', date_trunc('day', ChargePeriodStart), date_trunc('day', COALESCE(ChargePeriodEnd, ChargePeriodStart + INTERVAL 1 DAY)))) - 1) * INTERVAL 1 DAY, INTERVAL 1 DAY)) AS d
    FROM ${COSTS_TABLE} WHERE ${where} AND ChargePeriodStart IS NOT NULL ${extra}
  )
)`

/** Daily cost in a period (by charge period start; undated rows aren't in daily views). */
export async function dailySeries(e: SqlEngine, f: CostFilters, s: CostProject['settings'], period: string): Promise<Day[]> {
  return e.query<Day>(`SELECT day, SUM(dcost)::DOUBLE AS cost FROM ${spread(`${whereFor(f, s)} AND ${periodIs(period)}`, s)} GROUP BY 1 ORDER BY 1`)
}

/** Daily cost across every loaded month (the heat calendar and anomaly baselines). */
export async function allDays(e: SqlEngine, f: CostFilters, s: CostProject['settings']): Promise<Day[]> {
  return e.query<Day>(`SELECT day, SUM(dcost)::DOUBLE AS cost FROM ${spread(whereFor(f, s), s)} GROUP BY 1 ORDER BY 1`)
}

/** Exact total for a period (all rows, dated or not), per currency. */
export async function periodTotal(e: SqlEngine, f: CostFilters, s: CostProject['settings'], period: string): Promise<{ currency: string; total: string }[]> {
  return e.query(`SELECT COALESCE(BillingCurrency, '?') AS currency, SUM(${costCol(s)})::VARCHAR AS total FROM ${COSTS_TABLE} WHERE ${whereFor(f, s)} AND ${periodIs(period)} GROUP BY 1 ORDER BY 1`)
}

export type Mover = { key: string; current: number; previous: number; delta: number }

/** Cost by a dimension in two periods, biggest change first. */
export async function movers(e: SqlEngine, f: CostFilters, s: CostProject['settings'], dim: Dimension, current: string, previous: string): Promise<Mover[]> {
  const col = DIMENSION_COLUMN[dim]
  return e.query<Mover>(
    `SELECT COALESCE(${col}, '(none)') AS key,
       COALESCE(SUM(${costCol(s)}) FILTER (WHERE ${periodIs(current)}), 0)::DOUBLE AS current,
       COALESCE(SUM(${costCol(s)}) FILTER (WHERE ${periodIs(previous)}), 0)::DOUBLE AS previous,
       (current - previous) AS delta
     FROM ${COSTS_TABLE} WHERE ${whereFor(f, s)} AND ${PERIOD_EXPR} IN (${lit(current)}, ${lit(previous)})
     GROUP BY 1 HAVING current <> 0 OR previous <> 0 ORDER BY ABS(delta) DESC, key`,
  )
}

/** The biggest contributors to a period (for headline lists and the "top" table). */
export async function breakdown(e: SqlEngine, f: CostFilters, s: CostProject['settings'], dim: Dimension, period: string, limit = 20): Promise<{ key: string; cost: number }[]> {
  return e.query(
    `SELECT COALESCE(${DIMENSION_COLUMN[dim]}, '(none)') AS key, SUM(${costCol(s)})::DOUBLE AS cost FROM ${COSTS_TABLE}
     WHERE ${whereFor(f, s)} AND ${periodIs(period)} GROUP BY 1 ORDER BY cost DESC LIMIT ${limit}`,
  )
}

export type MapNode = { provider: string; account: string; service: string; cost: number }

/** Provider → account → service for the spend map (zoom levels are built from this). */
export async function spendTree(e: SqlEngine, f: CostFilters, s: CostProject['settings'], period: string): Promise<MapNode[]> {
  return e.query<MapNode>(
    `SELECT COALESCE(${DIMENSION_COLUMN.provider}, '(none)') AS provider, COALESCE(${DIMENSION_COLUMN.account}, '(none)') AS account, COALESCE(ServiceName, '(none)') AS service, SUM(${costCol(s)})::DOUBLE AS cost
     FROM ${COSTS_TABLE} WHERE ${whereFor({ ...f, zoom: undefined }, s)} AND ${periodIs(period)} GROUP BY ALL HAVING cost > 0 ORDER BY cost DESC`,
  )
}

/** Per service per day, for anomaly detection. */
export async function serviceDays(e: SqlEngine, f: CostFilters, s: CostProject['settings']): Promise<{ service: string; day: string; cost: number }[]> {
  return e.query(`SELECT COALESCE(ServiceName, '(none)') AS service, day, SUM(dcost)::DOUBLE AS cost FROM ${spread(`${whereFor(f, s)} AND x_ChargeKind = 'usage'`, s)} GROUP BY 1, 2 ORDER BY 1, 2`)
}

/** Line items behind a day (the heat calendar's drill-down), largest first. */
export async function dayItems(e: SqlEngine, f: CostFilters, s: CostProject['settings'], day: string, limit = 50): Promise<Record<string, unknown>[]> {
  return e.query(
    `SELECT ${['ProviderName', 'SubAccountName', 'ServiceName', 'RegionId', 'ResourceName', 'ChargeDescription', 'x_ChargeKind'].map(ident).join(', ')}, dcost::DOUBLE AS cost, n AS days
     FROM ${spread(whereFor(f, s), s)} WHERE day = ${lit(day)} ORDER BY ABS(cost) DESC LIMIT ${limit}`,
  )
}
