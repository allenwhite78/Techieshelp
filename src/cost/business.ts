/**
 * Cost Explorer C3, the business layer (cost explorer quality bar §1–2): tag health and merge rules, business mapping
 * (accounts, services and tags to teams, products or cost centres) with a live preview, shared-cost allocation (even,
 * proportional or fixed %), commitments, budgets and unit costs. Pure functions build the SQL and do the maths; the
 * `costs` table is only ever read.
 *
 * Money in allocation is split in pence (integer minor units) with the largest-remainder method, so every split adds
 * back to exactly what was shared.
 */
import { lit, type SqlEngine } from '../engines/sql/engine'
import { DIMENSION_COLUMN, whereFor, type CostFilters, type Dimension } from './analysis'
import { COSTS_TABLE } from './model'
import { PERIOD_EXPR } from './months'
import type { CostProject } from './project'

const reEscape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const costCol = (s: CostProject['settings']) => (s.costBasis === 'billed' ? 'BilledCost' : 'EffectiveCost')

// ─── Tags: merge rules and health ────────────────────────────────────────────────────────────────────────────────

/** Treat several keys as one ("Env", "env", "environment" → "Environment"). */
export type KeyMergeRule = { id: string; to: string; from: string[] }
/** Treat several values of one (merged) key as one ("prod", "Prod", "production" → "production"). */
export type ValueMergeRule = { id: string; key: string; to: string; from: string[] }
export type TagRules = { keys: KeyMergeRule[]; values: ValueMergeRule[] }
export const NO_TAG_RULES: TagRules = { keys: [], values: [] }

/** The raw keys that make up a (possibly merged) key. */
export function keyVariants(key: string, rules: TagRules): string[] {
  const rule = rules.keys.find((r) => r.to === key)
  return [...new Set([key, ...(rule?.from ?? [])])]
}

/** The keys the reader sees: raw keys, with merged variants folded into their rule's name. */
export function canonicalKeys(raw: string[], rules: TagRules): string[] {
  const merged = new Set(rules.keys.flatMap((r) => r.from.filter((f) => f !== r.to)))
  return [...new Set([...rules.keys.map((r) => r.to), ...raw.filter((k) => !merged.has(k))])]
}

/** SQL for a tag's value with key and value merges applied; NULL when the row doesn't have it. */
export function tagValueExpr(key: string, rules: TagRules): string {
  const parts = keyVariants(key, rules).map((k) => `NULLIF(regexp_extract(COALESCE(Tags, ''), ${lit(`"${reEscape(k)}"\\s*:\\s*"([^"]*)"`)}, 1), '')`)
  const raw = parts.length === 1 ? parts[0]! : `COALESCE(${parts.join(', ')})`
  const vrules = rules.values.filter((r) => r.key === key && r.from.length)
  if (!vrules.length) return raw
  return `(CASE ${vrules.map((r) => `WHEN ${raw} IN (${r.from.map(lit).join(', ')}) THEN ${lit(r.to)}`).join(' ')} ELSE ${raw} END)`
}

/** Words that usually mean the same thing in tag keys and values. */
const KEY_SYNONYMS: Record<string, string> = { env: 'environment', envname: 'environment', stage: 'environment', app: 'application', appname: 'application', costcenter: 'costcentre', cc: 'costcentre', proj: 'project', projectname: 'project', team: 'team', squad: 'team', owner: 'owner', createdby: 'owner' }
const VALUE_SYNONYMS: Record<string, string> = { prod: 'production', prd: 'production', live: 'production', dev: 'development', develop: 'development', stg: 'staging', stage: 'staging', uat: 'test', tst: 'test', testing: 'test', qa: 'test' }
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
export const keyStem = (k: string) => KEY_SYNONYMS[norm(k)] ?? norm(k)
export const valueStem = (v: string) => VALUE_SYNONYMS[norm(v)] ?? norm(v)

export type MergeSuggestion = { stem: string; to: string; from: { name: string; cost: number }[] }

/**
 * Groups of spellings that look like one thing. The suggested merged name is the plain full word if one of the
 * spellings is exactly that ("production", "environment"), else the spelling with the most spend.
 */
export function suggestMerges(items: { name: string; cost: number }[], stem: (s: string) => string): MergeSuggestion[] {
  const by = new Map<string, { name: string; cost: number }[]>()
  for (const it of items) { if (!it.name) continue; const k = stem(it.name); by.set(k, [...(by.get(k) ?? []), it]) }
  return [...by.entries()]
    .filter(([, v]) => v.length > 1)
    .map(([k, v]) => { const sorted = [...v].sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name)); return { stem: k, to: sorted.find((x) => x.name === k)?.name ?? sorted[0]!.name, from: sorted } })
    .sort((a, b) => b.from.reduce((t, x) => t + x.cost, 0) - a.from.reduce((t, x) => t + x.cost, 0))
}

/** Usage spend per raw tag key (rows that carry the key), for coverage and hygiene. */
export async function rawKeySpend(e: SqlEngine, f: CostFilters, s: CostProject['settings'], period: string): Promise<{ name: string; cost: number }[]> {
  return e.query(
    `SELECT k AS name, SUM(c)::DOUBLE AS cost FROM (
       SELECT UNNEST(regexp_extract_all(Tags, '"([^"]+)"\\s*:\\s*"[^"]+"', 1)) AS k, ${costCol(s)} AS c FROM ${COSTS_TABLE}
       WHERE ${whereFor(f, s)} AND x_ChargeKind = 'usage' AND ${PERIOD_EXPR} = ${lit(period)} AND Tags IS NOT NULL
     ) GROUP BY 1 ORDER BY cost DESC, name`,
  )
}

/** Usage spend per value of one (merged) key, before value merges, for the value hygiene view. */
export async function rawValueSpend(e: SqlEngine, f: CostFilters, s: CostProject['settings'], period: string, key: string, rules: TagRules): Promise<{ name: string; cost: number }[]> {
  const expr = tagValueExpr(key, { keys: rules.keys, values: [] })
  return e.query(
    `SELECT ${expr} AS name, SUM(${costCol(s)})::DOUBLE AS cost FROM ${COSTS_TABLE}
     WHERE ${whereFor(f, s)} AND x_ChargeKind = 'usage' AND ${PERIOD_EXPR} = ${lit(period)} AND name IS NOT NULL GROUP BY 1 ORDER BY cost DESC, name`,
  )
}

export type Coverage = { key: string; tagged: number; total: number; share: number }

/**
 * The share of usage spend carrying each key (after merges). Usage only: tax, credits and commitment fees usually
 * can't be tagged, so counting them would make every key look worse than it is.
 */
export async function tagCoverage(e: SqlEngine, f: CostFilters, s: CostProject['settings'], period: string, keys: string[], rules: TagRules): Promise<Coverage[]> {
  if (!keys.length) return []
  const c = costCol(s)
  const cols = keys.map((k, i) => `SUM(${c}) FILTER (WHERE ${tagValueExpr(k, rules)} IS NOT NULL)::DOUBLE AS k${i}`)
  const [row] = await e.query<Record<string, number>>(
    `SELECT SUM(${c})::DOUBLE AS total, ${cols.join(', ')} FROM ${COSTS_TABLE} WHERE ${whereFor(f, s)} AND x_ChargeKind = 'usage' AND ${PERIOD_EXPR} = ${lit(period)}`,
  )
  const total = Number(row?.total ?? 0)
  return keys
    .map((key, i) => { const tagged = Number(row?.[`k${i}`] ?? 0); return { key, tagged, total, share: total > 0 ? tagged / total : 0 } })
    .sort((a, b) => b.share - a.share || a.key.localeCompare(b.key))
}

// ─── Business mapping ────────────────────────────────────────────────────────────────────────────────────────────

export type MatchField = Exclude<Dimension, 'charge'> | 'tag'
export type MatchOp = 'is' | 'contains' | 'starts'
export type MapRule = { id: string; target: string; field: MatchField; tagKey?: string; op: MatchOp; value: string }
export type SplitMethod = 'even' | 'proportional' | 'fixed'
/**
 * Share a pool of spend among the other targets. `source` is a target name (e.g. "Shared platform") or '' for the
 * spend no rule caught. `to` lists recipients (empty: every target that isn't itself shared); `percents` is for fixed.
 */
export type ShareRule = { id: string; source: string; method: SplitMethod; to: string[]; percents?: Record<string, number> }
export type BusinessMap = { id: string; name: string; rules: MapRule[]; shares: ShareRule[] }

export const FIELD_LABEL: Record<MatchField, string> = { provider: 'Provider', account: 'Account', service: 'Service', region: 'Region', resource: 'Resource', tag: 'Tag' }
export const UNMAPPED = 'Not mapped'

function fieldExpr(r: MapRule, tags: TagRules): string {
  return r.field === 'tag' ? tagValueExpr(r.tagKey ?? '', tags) : DIMENSION_COLUMN[r.field]
}

/** One rule's condition (case-insensitive). A rule with no value or no tag key matches nothing. */
export function ruleCondition(r: MapRule, tags: TagRules): string {
  if (!r.value.trim() || (r.field === 'tag' && !r.tagKey)) return 'FALSE'
  const x = `LOWER(COALESCE(${fieldExpr(r, tags)}, ''))`
  const v = lit(r.value.trim().toLowerCase())
  return r.op === 'is' ? `${x} = ${v}` : r.op === 'starts' ? `starts_with(${x}, ${v})` : `contains(${x}, ${v})`
}

/** The mapping as a column: the first rule that matches wins; NULL when none does. */
export function mappingExpr(map: BusinessMap, tags: TagRules): string {
  const live = map.rules.filter((r) => r.target.trim())
  if (!live.length) return 'NULL::VARCHAR'
  return `(CASE ${live.map((r) => `WHEN ${ruleCondition(r, tags)} THEN ${lit(r.target.trim())}`).join(' ')} END)`
}

/** Which rule (by index in `map.rules`) caught each row first, for the live preview. */
function ruleIndexExpr(map: BusinessMap, tags: TagRules): string {
  const parts = map.rules.map((r, i) => (r.target.trim() ? `WHEN ${ruleCondition(r, tags)} THEN ${i}` : '')).filter(Boolean)
  return parts.length ? `(CASE ${parts.join(' ')} END)` : 'NULL::INTEGER'
}

export type RulePreview = { byRule: number[]; unmapped: number; total: number }

/** Live preview: how much spend each rule catches (first match wins) and what's left unmapped. */
export async function previewRules(e: SqlEngine, f: CostFilters, s: CostProject['settings'], period: string, map: BusinessMap, tags: TagRules): Promise<RulePreview> {
  const rows = await e.query<{ r: number | null; cost: number }>(
    `SELECT ${ruleIndexExpr(map, tags)} AS r, SUM(${costCol(s)})::DOUBLE AS cost FROM ${COSTS_TABLE} WHERE ${whereFor(f, s)} AND ${PERIOD_EXPR} = ${lit(period)} GROUP BY 1`,
  )
  const byRule = map.rules.map(() => 0)
  let unmapped = 0
  let total = 0
  for (const row of rows) {
    total += row.cost
    if (row.r === null || row.r === undefined) unmapped += row.cost
    else byRule[Number(row.r)] = row.cost
  }
  return { byRule, unmapped, total }
}

/** Spend by source (a dimension, biggest few named, the rest as "Other") and mapped target, for the allocation flow. */
export async function mappedFlows(e: SqlEngine, f: CostFilters, s: CostProject['settings'], period: string, map: BusinessMap, tags: TagRules, by: Dimension = 'service', top = 6): Promise<{ source: string; target: string; cost: number }[]> {
  return e.query(
    `WITH m AS (
       SELECT COALESCE(${DIMENSION_COLUMN[by]}, '(none)') AS src, COALESCE(${mappingExpr(map, tags)}, ${lit(UNMAPPED)}) AS target, ${costCol(s)} AS c
       FROM ${COSTS_TABLE} WHERE ${whereFor(f, s)} AND ${PERIOD_EXPR} = ${lit(period)}
     ), ranked AS (SELECT src, ROW_NUMBER() OVER (ORDER BY SUM(c) DESC, src) AS n FROM m GROUP BY src)
     SELECT CASE WHEN ranked.n <= ${top} THEN m.src ELSE 'Other' END AS source, m.target, SUM(m.c)::DOUBLE AS cost
     FROM m JOIN ranked USING (src) GROUP BY ALL ORDER BY cost DESC`,
  )
}

// ─── Allocation ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Split `total` (integer pence) by weights, largest remainder; the parts always add back to `total`. */
export function splitPence(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + Math.max(0, b), 0)
  if (!weights.length) return []
  const w = sum > 0 ? weights.map((x) => Math.max(0, x)) : weights.map(() => 1)
  const ws = w.reduce((a, b) => a + b, 0)
  const sign = total < 0 ? -1 : 1
  const abs = Math.abs(total)
  const exact = w.map((x) => (abs * x) / ws)
  const parts = exact.map(Math.floor)
  let left = abs - parts.reduce((a, b) => a + b, 0)
  const order = exact.map((x, i) => ({ i, r: x - Math.floor(x) })).sort((a, b) => b.r - a.r || a.i - b.i)
  for (const o of order) { if (left <= 0) break; if (w[o.i]! > 0) { parts[o.i]!++; left-- } }
  return parts.map((p) => p * sign)
}

export const toPence = (n: number) => Math.round(n * 100)

export type Allocation = {
  /** Every move of money: a target to itself (direct), or a pool to a recipient. Pence. */
  flows: { from: string; to: string; pence: number }[]
  /** What each recipient ends up with, pence, biggest first. */
  totals: { target: string; pence: number; direct: number; shared: number }[]
  /** Rules that couldn't be applied, in plain words. */
  problems: string[]
}

/**
 * Apply share rules to directly mapped spend. Pools are shared once (a pool's recipients can't themselves be pools);
 * a pool without a rule stays as it is. Proportional splits use each recipient's direct spend.
 */
export function allocate(direct: { target: string; cost: number }[], shares: ShareRule[]): Allocation {
  const amount = new Map<string, number>()
  for (const d of direct) amount.set(d.target, (amount.get(d.target) ?? 0) + toPence(d.cost))
  const poolName = (r: ShareRule) => r.source || UNMAPPED
  const pools = new Set(shares.map(poolName))
  const recipientsAll = [...amount.keys()].filter((t) => !pools.has(t) && t !== UNMAPPED)
  const flows: Allocation['flows'] = []
  const problems: string[] = []
  const got = new Map<string, { direct: number; shared: number }>()
  const add = (t: string, k: 'direct' | 'shared', p: number) => { const g = got.get(t) ?? { direct: 0, shared: 0 }; g[k] += p; got.set(t, g) }
  for (const t of recipientsAll) { const p = amount.get(t) ?? 0; flows.push({ from: t, to: t, pence: p }); add(t, 'direct', p) }
  const applied = new Set<string>()
  for (const r of shares) {
    const pool = poolName(r)
    if (applied.has(pool)) { problems.push(`${pool} has more than one sharing rule; only the first is used.`); continue }
    const p = amount.get(pool) ?? 0
    const to = (r.to.length ? r.to : recipientsAll).filter((t) => !pools.has(t) && t !== UNMAPPED)
    if (!to.length) { problems.push(`${pool} has no one to share with.`); continue }
    let weights: number[]
    if (r.method === 'fixed') {
      const pct = to.map((t) => Number(r.percents?.[t] ?? 0))
      const sum = pct.reduce((a, b) => a + b, 0)
      if (Math.abs(sum - 100) > 0.001) { problems.push(`${pool}: the fixed percentages add up to ${Math.round(sum * 100) / 100}%, not 100%.`); continue }
      weights = pct
    } else if (r.method === 'proportional') weights = to.map((t) => Math.max(0, amount.get(t) ?? 0))
    else weights = to.map(() => 1)
    applied.add(pool)
    splitPence(p, weights).forEach((part, i) => { flows.push({ from: pool, to: to[i]!, pence: part }); add(to[i]!, 'shared', part) })
  }
  // Pools without a usable rule, and unmapped spend nobody shares, stay as they are.
  for (const [t, p] of amount) if ((pools.has(t) || t === UNMAPPED) && !applied.has(t)) { flows.push({ from: t, to: t, pence: p }); add(t, 'direct', p) }
  const totals = [...got.entries()].map(([target, g]) => ({ target, pence: g.direct + g.shared, ...g })).sort((a, b) => b.pence - a.pence || a.target.localeCompare(b.target))
  return { flows, totals, problems }
}

/** Fixed-% helper for the editor: do the percentages total 100? */
export const percentTotal = (r: ShareRule, to: string[]) => to.reduce((t, k) => t + Number(r.percents?.[k] ?? 0), 0)

// ─── Commitments ─────────────────────────────────────────────────────────────────────────────────────────────────

export type Commitment = {
  id: string
  name: string
  type: string
  provider: string
  /** From the bill (AWS CUR 2.0, or our FOCUS custom column), else what the reader typed. */
  ends?: string
  endsFromBill: boolean
  used: number
  unused: number
  utilisation: number | null
  firstSeen: string
}

/**
 * Commitments seen in a period, with utilisation = used / (used + unused) effective cost. Rows marked Used are
 * covered usage; rows marked Unused (or the commitment's own fee rows) carry what wasn't used.
 */
export async function commitments(e: SqlEngine, f: CostFilters, s: CostProject['settings'], period: string, typed: Record<string, string> = {}): Promise<Commitment[]> {
  const rows = await e.query<{ id: string; name: string | null; type: string | null; provider: string | null; ends: string | null; used: number; unused: number; first: string | null }>(
    `SELECT CommitmentDiscountId AS id, ANY_VALUE(CommitmentDiscountName) AS name, ANY_VALUE(CommitmentDiscountType) AS type, ANY_VALUE(ProviderName) AS provider,
       strftime(MAX(x_CommitmentEndDate), '%Y-%m-%d') AS ends,
       COALESCE(SUM(EffectiveCost) FILTER (WHERE LOWER(COALESCE(CommitmentDiscountStatus, '')) = 'used'), 0)::DOUBLE AS used,
       COALESCE(SUM(EffectiveCost) FILTER (WHERE LOWER(COALESCE(CommitmentDiscountStatus, '')) = 'unused'), 0)::DOUBLE AS unused,
       (SELECT strftime(MIN(c2.ChargePeriodStart), '%Y-%m-%d') FROM ${COSTS_TABLE} c2 WHERE c2.CommitmentDiscountId = ${COSTS_TABLE}.CommitmentDiscountId) AS first
     FROM ${COSTS_TABLE} WHERE ${whereFor(f, s)} AND ${PERIOD_EXPR} = ${lit(period)} AND CommitmentDiscountId IS NOT NULL
     GROUP BY CommitmentDiscountId ORDER BY used + unused DESC, id`,
  )
  return rows.map((r) => {
    const ends = r.ends ?? typed[r.id]
    const both = r.used + r.unused
    return { id: r.id, name: r.name || r.id, type: r.type || 'Commitment', provider: r.provider || '', ends: ends || undefined, endsFromBill: !!r.ends, used: r.used, unused: r.unused, utilisation: both > 0 ? r.used / both : null, firstSeen: r.first ?? `${period}-01` }
  })
}

/**
 * Coverage: of usage on services that have any commitment use this period, the share the commitments covered.
 * Billing data can't say what *could* have been covered, so this is labelled as covered share, not a target.
 */
export async function commitmentCoverage(e: SqlEngine, f: CostFilters, s: CostProject['settings'], period: string): Promise<{ covered: number; onDemand: number; share: number | null }> {
  const [row] = await e.query<{ covered: number; od: number }>(
    `WITH u AS (SELECT ServiceName, CommitmentDiscountId, CommitmentDiscountStatus, EffectiveCost FROM ${COSTS_TABLE} WHERE ${whereFor(f, s)} AND ${PERIOD_EXPR} = ${lit(period)} AND x_ChargeKind = 'usage'),
     svc AS (SELECT DISTINCT ServiceName FROM u WHERE CommitmentDiscountId IS NOT NULL AND LOWER(COALESCE(CommitmentDiscountStatus, '')) = 'used')
     SELECT COALESCE(SUM(EffectiveCost) FILTER (WHERE CommitmentDiscountId IS NOT NULL), 0)::DOUBLE AS covered,
            COALESCE(SUM(EffectiveCost) FILTER (WHERE CommitmentDiscountId IS NULL), 0)::DOUBLE AS od
     FROM u WHERE ServiceName IN (SELECT ServiceName FROM svc)`,
  )
  const covered = Number(row?.covered ?? 0)
  const onDemand = Number(row?.od ?? 0)
  return { covered, onDemand, share: covered + onDemand > 0 ? covered / (covered + onDemand) : null }
}

/** Days from `today` to an end date (negative once it has passed). */
export function daysUntil(end: string, today: string): number {
  return Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
}

// ─── Budgets ─────────────────────────────────────────────────────────────────────────────────────────────────────

export type BudgetScope = { kind: 'all' } | { kind: 'dimension'; dim: Dimension; value: string } | { kind: 'map'; mapId: string; value: string }
export type Budget = { id: string; name: string; monthly: number; scope: BudgetScope; amber: number; red: number }
export type BudgetStatus = 'good' | 'warning' | 'critical'

/** The extra WHERE for a budget's scope. */
export function scopeWhere(scope: BudgetScope, maps: BusinessMap[], tags: TagRules): string {
  if (scope.kind === 'dimension') return `${DIMENSION_COLUMN[scope.dim]} = ${lit(scope.value)}`
  if (scope.kind === 'map') {
    const map = maps.find((m) => m.id === scope.mapId)
    if (!map) return 'FALSE'
    return scope.value === UNMAPPED ? `${mappingExpr(map, tags)} IS NULL` : `${mappingExpr(map, tags)} = ${lit(scope.value)}`
  }
  return 'TRUE'
}

/** Status by the reader's amber and red levels (percent of budget), on the month-end estimate. */
export function budgetStatus(spent: number, forecast: number, b: Pick<Budget, 'monthly' | 'amber' | 'red'>): { status: BudgetStatus; used: number; projected: number } {
  const used = b.monthly > 0 ? (spent / b.monthly) * 100 : 0
  const projected = b.monthly > 0 ? (Math.max(spent, forecast) / b.monthly) * 100 : 0
  const status: BudgetStatus = projected >= b.red ? 'critical' : projected >= b.amber ? 'warning' : 'good'
  return { status, used, projected }
}

/** Running total by day, for the budget burn chart. */
export function cumulative(days: { day: string; cost: number }[]): { day: string; cost: number }[] {
  let t = 0
  return days.map((d) => ({ day: d.day, cost: (t += d.cost) }))
}

// ─── Unit costs ──────────────────────────────────────────────────────────────────────────────────────────────────

/** A business metric by month (orders, active users), typed in or imported from a CSV. Not billing data. */
export type Metric = { id: string; name: string; unit: string; values: Record<string, number> }

/**
 * Read a two-column CSV (a date or month, then a number). Daily rows are added up per month. Returns the months and
 * any lines it couldn't read.
 */
export function parseMetricCsv(text: string): { values: Record<string, number>; skipped: number } {
  const values: Record<string, number> = {}
  let skipped = 0
  text.split(/\r?\n/).filter((l) => l.trim()).forEach((line, i) => {
    const cells = cellsOf(line)
    const iso = /^(\d{4})-(\d{2})(?:-\d{2})?/.exec(cells[0] ?? '')
    const uk = /^\d{2}\/(\d{2})\/(\d{4})$/.exec(cells[0] ?? '')
    const raw = (cells[1] ?? '').replace(/[£$€,\s]/g, '')
    const n = Number(raw)
    const month = iso ? `${iso[1]}-${iso[2]}` : uk ? `${uk[2]}-${uk[1]}` : null
    if (!month || raw === '' || !Number.isFinite(n)) { if (i > 0) skipped++; return }
    values[month] = (values[month] ?? 0) + n
  })
  return { values, skipped }
}

/** One CSV line's cells (comma, semicolon or tab; double quotes respected). */
function cellsOf(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let q = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!
    if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++ } else if (ch === '"') q = false; else cur += ch }
    else if (ch === '"') q = true
    else if (ch === ',' || ch === ';' || ch === '\t') { out.push(cur.trim()); cur = '' }
    else cur += ch
  }
  out.push(cur.trim())
  return out
}

/** Cost per unit by month, where both are known and the metric isn't zero. */
export function unitCosts(costs: { period: string; cost: number }[], metric: Metric): { period: string; cost: number; units: number; perUnit: number }[] {
  return costs.filter((c) => (metric.values[c.period] ?? 0) > 0).map((c) => ({ ...c, units: metric.values[c.period]!, perUnit: c.cost / metric.values[c.period]! }))
}

/** Monthly totals for every loaded month (the unit cost chart's cost side). */
export async function monthlyTotals(e: SqlEngine, f: CostFilters, s: CostProject['settings']): Promise<{ period: string; cost: number }[]> {
  return e.query(`SELECT ${PERIOD_EXPR} AS period, SUM(${costCol(s)})::DOUBLE AS cost FROM ${COSTS_TABLE} WHERE ${whereFor(f, s)} AND period IS NOT NULL GROUP BY 1 ORDER BY 1`)
}

// ─── Annotations ─────────────────────────────────────────────────────────────────────────────────────────────────

/** A note on the timeline ("Migration to Graviton started"), kept in the project and carried into exports. */
export type Annotation = { id: string; day: string; text: string }

export const notesIn = (notes: Annotation[] | undefined, period: string) => (notes ?? []).filter((n) => n.day.startsWith(period)).sort((a, b) => a.day.localeCompare(b.day))
