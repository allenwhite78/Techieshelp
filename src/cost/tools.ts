/**
 * Cost Explorer C4a: the SQL console's read-only guard and query library, CSV export, the monthly reminder `.ics`
 * and commitment end dates for the IT Calendar. Pure functions, unit-tested; nothing here touches the network.
 */
import { buildIcs } from '../lib/ics'
import type { Commitment } from './business'

// ─── SQL console ─────────────────────────────────────────────────────────────────────────────────────────────────

/** Remove comments and string literals so keywords inside them don't count (for checking, not for running). */
function code(sql: string): string {
  return sql
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/'(?:[^']|'')*'/g, "''")
    .replace(/"(?:[^"]|"")*"/g, '""')
}

const STARTS = /^\s*\(?\s*(select|with|from|describe|summarize|show|pivot|unpivot|values|table|explain)\b/i
const WRITES = /\b(insert|update|delete|drop|create|alter|attach|detach|copy|install|load|set|reset|pragma|call|export|import|checkpoint|vacuum|truncate|merge|grant|revoke|begin|commit|rollback|use)\b/i

/**
 * The console only reads: one statement that starts like a query and has no statement that changes anything.
 * The engine is also locked (no files outside the bills, no network, no extensions, settings fixed), so this is
 * the second line of defence; its job is a clear message rather than a cryptic engine error.
 */
export function checkReadOnly(sql: string): string | null {
  const c = code(sql).trim().replace(/;\s*$/, '')
  if (!c) return 'Type a query first.'
  if (c.includes(';')) return 'Run one query at a time.'
  if (!STARTS.test(c)) return 'The console only reads: start with SELECT, WITH, FROM, DESCRIBE or SUMMARIZE.'
  const w = WRITES.exec(c)
  if (w) return `The console only reads, so “${w[1]!.toUpperCase()}” isn’t allowed.`
  return null
}

export type SavedQuery = { id: string; name: string; sql: string }

/** The query library: starting points over the normalised `costs` table (FOCUS column names). */
export const QUERY_LIBRARY: (SavedQuery & { about: string })[] = [
  { id: 'lib-services', name: 'Top services this month', about: 'Effective cost by service for the latest month.', sql: `SELECT ServiceName, ROUND(SUM(EffectiveCost), 2) AS cost
FROM costs
WHERE strftime(BillingPeriodStart, '%Y-%m') = (SELECT MAX(strftime(BillingPeriodStart, '%Y-%m')) FROM costs)
GROUP BY ALL ORDER BY cost DESC LIMIT 20` },
  { id: 'lib-months', name: 'Month by month', about: 'Billed and effective cost for every loaded month.', sql: `SELECT strftime(BillingPeriodStart, '%Y-%m') AS month, ROUND(SUM(BilledCost), 2) AS billed, ROUND(SUM(EffectiveCost), 2) AS effective
FROM costs GROUP BY ALL ORDER BY month` },
  { id: 'lib-untagged', name: 'Untagged usage by account', about: 'Usage with no tags at all, by account: where to start tagging.', sql: `SELECT SubAccountName, ROUND(SUM(EffectiveCost), 2) AS untagged
FROM costs WHERE x_ChargeKind = 'usage' AND (Tags IS NULL OR Tags IN ('', '{}'))
GROUP BY ALL ORDER BY untagged DESC` },
  { id: 'lib-resources', name: 'Most expensive resources', about: 'The 25 resources that cost most across all months.', sql: `SELECT ResourceId, ANY_VALUE(ServiceName) AS service, ROUND(SUM(EffectiveCost), 2) AS cost
FROM costs WHERE ResourceId IS NOT NULL
GROUP BY ResourceId ORDER BY cost DESC LIMIT 25` },
  { id: 'lib-regions', name: 'Spend by region and month', about: 'Effective cost per region per month.', sql: `PIVOT (SELECT strftime(BillingPeriodStart, '%Y-%m') AS month, COALESCE(RegionId, '(none)') AS region, EffectiveCost FROM costs)
ON month USING ROUND(SUM(EffectiveCost), 2) GROUP BY region ORDER BY region` },
  { id: 'lib-commitments', name: 'Commitments: used and unused', about: 'Effective cost covered by each reservation or savings plan, and what went unused.', sql: `SELECT CommitmentDiscountId, ANY_VALUE(CommitmentDiscountType) AS type,
  ROUND(SUM(EffectiveCost) FILTER (WHERE CommitmentDiscountStatus = 'Used'), 2) AS used,
  ROUND(SUM(EffectiveCost) FILTER (WHERE CommitmentDiscountStatus = 'Unused'), 2) AS unused
FROM costs WHERE CommitmentDiscountId IS NOT NULL GROUP BY ALL ORDER BY used DESC` },
  { id: 'lib-charges', name: 'Credits, refunds and tax', about: 'Everything that isn’t usage, by kind and month.', sql: `SELECT strftime(BillingPeriodStart, '%Y-%m') AS month, x_ChargeKind AS kind, ROUND(SUM(BilledCost), 2) AS billed
FROM costs WHERE x_ChargeKind <> 'usage' GROUP BY ALL ORDER BY month, kind` },
  { id: 'lib-columns', name: 'What columns are there?', about: 'The columns of the normalised table, with types.', sql: 'DESCRIBE costs' },
]

// ─── CSV ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * RFC 4180 CSV with a byte-order mark (so Excel reads UTF-8). Text that a spreadsheet would treat as a formula
 * (starting =, +, - or @) gets a leading apostrophe; numbers are written as numbers.
 */
export function toCsv(rows: Record<string, unknown>[], columns?: string[]): string {
  const cols = columns ?? [...new Set(rows.flatMap((r) => Object.keys(r)))]
  const cell = (v: unknown): string => {
    if (v === null || v === undefined) return ''
    if (typeof v === 'number' || typeof v === 'bigint') return String(v)
    if (v instanceof Date) return v.toISOString()
    let s = typeof v === 'object' ? JSON.stringify(v) : String(v)
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return '﻿' + [cols.map(cell).join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n') + '\r\n'
}

export const csvName = (project: string, what: string, period?: string) =>
  `${(project || 'cloud-costs').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'cloud-costs'}-${what}${period ? `-${period}` : ''}.csv`

// ─── Calendar ────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * A repeating monthly reminder to import last month's bills (handoff amendment A). `day` is the day of the month
 * (1–28, so every month has it); providers finalise most bills in the first few days.
 */
export function monthlyReminderIcs(projectName: string, day: number, from: Date = new Date()): string {
  const d = Math.min(28, Math.max(1, Math.round(day)))
  const y = from.getUTCFullYear()
  const m = from.getUTCMonth()
  const first = from.getUTCDate() < d ? new Date(Date.UTC(y, m, d)) : new Date(Date.UTC(y, m + 1, d))
  return buildIcs([{
    uid: `cost-reminder-${projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'project'}@techieshelp.com`,
    title: `Import last month’s cloud bills: ${projectName || 'Cloud Cost Explorer'}`,
    date: first.toISOString().slice(0, 10),
    description: 'Export last month’s bill (FOCUS, AWS CUR 2.0 or Azure cost details) and drop it into your Cloud Cost Explorer project to see what changed. Your bills stay in your browser.',
    url: 'https://techieshelp.com/studio/cloud-costs',
    repeat: { freq: 'MONTHLY', count: 12 },
    reminders: [{ daysBefore: 0 }],
  }], { calendarName: 'Cloud Cost Explorer', now: from })
}

/** The IT Calendar's own-date record (`src/itcal/register.ts` CustomEvent), built from a commitment's end date. */
export type CalendarDate = { id: string; title: string; date: string; type: 'contract'; repeat: 'none'; notes: string }

/**
 * Commitments with an end date, as IT Calendar dates. The id is stable per project and commitment, so adding again
 * updates the same entries instead of duplicating them.
 */
export function commitmentDates(projectId: string, projectName: string, items: Commitment[]): CalendarDate[] {
  return items.filter((c) => c.ends).map((c) => ({
    id: `cost-${projectId}-${c.id}`.replace(/[^A-Za-z0-9_.-]+/g, '-').slice(0, 120),
    title: `${c.type} ends: ${c.name}`.slice(0, 120),
    date: c.ends!,
    type: 'contract',
    repeat: 'none',
    notes: `From Cloud Cost Explorer (${projectName || 'project'}).${c.utilisation != null ? ` Utilisation in the latest month: ${Math.round(c.utilisation * 100)}%.` : ''} Decide whether to renew, resize or let it end before this date.`,
  }))
}

/** The same dates as an `.ics` file, for any calendar app. */
export function commitmentIcs(projectName: string, dates: CalendarDate[], now: Date = new Date()): string {
  return buildIcs(dates.map((d) => ({ uid: `${d.id}@techieshelp.com`, title: d.title, date: d.date, description: d.notes, url: 'https://techieshelp.com/studio/cloud-costs', reminders: [{ daysBefore: 90 }, { daysBefore: 30 }] })), { calendarName: `Commitments: ${projectName || 'Cloud Cost Explorer'}`, now })
}
