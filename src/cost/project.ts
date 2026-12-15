/**
 * A Cloud Cost Explorer project (premium studios handoff amendment A, "build the monthly loop first"): the files
 * imported, what each reconciled to, and the reader's settings and rules. Bills themselves are kept only when the
 * reader turns on "Store data in this browser" (off by default for this studio); otherwise next month they drop the
 * files in again and everything regenerates.
 *
 * Pure functions here; storage is ./ui/store.ts. Versioned with stable ids so it can move to an account later.
 */
import type { CostFormat } from './model'
import type { Reconciliation } from './import/import'
import type { CostFilters } from './analysis'
import type { Sensitivity } from './insights'
import type { Annotation, Budget, BusinessMap, Metric, TagRules } from './business'

export const PROJECT_SCHEMA = 1

export type ProjectFile = {
  id: string
  name: string
  size: number
  format: CostFormat
  version?: string
  /** Billing periods (YYYY-MM) the file covers. */
  periods: string[]
  /** The billing account(s) it covers, for spotting a re-export of the same month. */
  accounts: string[]
  importedAt: string
  reconciliation: Reconciliation
  /** The fictional sample: regenerated on open, never stored. */
  sample?: boolean
}

export type CostProject = {
  schema: number
  id: string
  name: string
  createdAt: string
  updatedAt: string
  storeData?: boolean
  files: ProjectFile[]
  /** Reader settings shared by every view (C2 fills these in). */
  settings: { costBasis: 'billed' | 'effective'; includeCredits: boolean; includeRefunds: boolean; includeTax: boolean }
  /** The month the reader last reviewed, to say "new since last time". */
  lastReviewed?: string
  /** The shared filter bar's current state (C2). */
  filters?: CostFilters
  /** Named filter sets (quality bar §2: saved views). */
  views?: SavedCostView[]
  /** Review boards: pinned cards that regenerate each month and that the board pack is built from (C4b). */
  boards?: import('./review').Board[]
  /** The board shown in the Boards view. */
  activeBoard?: string
  /** SQL console queries saved in this project. */
  queries?: { id: string; name: string; sql: string }[]
  /** How readily a day is flagged as unusual. */
  sensitivity?: Sensitivity
  /** Compare with the month before (default) or the same month a year earlier. */
  compareTo?: 'previous' | 'year'
  /** Tag key and value merge rules (C3). */
  tagRules?: TagRules
  /** Business mappings: accounts, services and tags to teams, products or cost centres, with sharing rules (C3). */
  maps?: BusinessMap[]
  /** The mapping the Teams view shows. */
  activeMap?: string
  budgets?: Budget[]
  metrics?: Metric[]
  annotations?: Annotation[]
  /** End dates the reader typed for commitments whose bill doesn't carry one, by commitment id. */
  commitmentEnds?: Record<string, string>
  /** Per-service unusual-day sensitivity, overriding the project's. Highlight only; nothing is sent anywhere. */
  serviceSensitivity?: Record<string, Sensitivity>
}

export type SavedCostView = { id: string; name: string; filters: CostFilters; tab?: string }

/** The period to compare with, if the project has it. */
export function comparePeriod(period: string, mode: 'previous' | 'year', available: string[]): string | undefined {
  const want = mode === 'year' ? `${Number(period.slice(0, 4)) - 1}${period.slice(4)}` : monthBefore(period)
  return available.includes(want) ? want : undefined
}

export const DEFAULT_SETTINGS: CostProject['settings'] = { costBasis: 'effective', includeCredits: true, includeRefunds: true, includeTax: true }

export function newProject(name: string, now = new Date(), id = cryptoId()): CostProject {
  const t = now.toISOString()
  return { schema: PROJECT_SCHEMA, id, name: name.trim() || 'My cloud costs', createdAt: t, updatedAt: t, files: [], settings: { ...DEFAULT_SETTINGS } }
}

export function cryptoId(): string {
  const c = globalThis.crypto
  return c && 'randomUUID' in c ? c.randomUUID() : `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

/** A short, SQL-safe id for a file's rows. */
export const fileId = (existing: { id: string }[]) => {
  let n = existing.length + 1
  while (existing.some((f) => f.id === `f${n}`)) n++
  return `f${n}`
}

/**
 * Which existing files a new one replaces: the same format (Azure's two datasets count as different formats)
 * covering the same billing account and an overlapping period. Providers re-export the open month every day,
 * so next month's drop often includes an updated copy of this month.
 */
export function replacedBy(existing: ProjectFile[], incoming: Pick<ProjectFile, 'format' | 'periods' | 'accounts'>): ProjectFile[] {
  return existing.filter((f) => f.format === incoming.format && f.periods.some((p) => incoming.periods.includes(p)) && (f.accounts.length === 0 || incoming.accounts.length === 0 || f.accounts.some((a) => incoming.accounts.includes(a))))
}

/** Every billing period in the project, oldest first. */
export const projectPeriods = (p: Pick<CostProject, 'files'>) => [...new Set(p.files.flatMap((f) => f.periods))].sort()

/** The latest period and the one before it: "this month" and "last month" for every comparison. */
export function currentAndPrevious(periods: string[]): { current?: string; previous?: string } {
  const s = [...periods].sort()
  return { current: s.at(-1), previous: s.at(-2) }
}

/** The month before a YYYY-MM period. */
export function monthBefore(period: string): string {
  const [y, m] = period.split('-').map(Number) as [number, number]
  const d = new Date(Date.UTC(y, m - 2, 1))
  return d.toISOString().slice(0, 7)
}

/** Periods missing between the first and last: a gap the reader should fill for fair comparisons. */
export function gaps(periods: string[]): string[] {
  const s = [...new Set(periods)].sort()
  if (s.length < 2) return []
  const out: string[] = []
  let p = s.at(-1)!
  while (p > s[0]!) { p = monthBefore(p); if (!s.includes(p) && p > s[0]!) out.push(p) }
  return out.sort()
}

export function touch(p: CostProject, now = new Date()): CostProject {
  return { ...p, updatedAt: now.toISOString() }
}

/** What's saved: everything except bills unless the reader chose to keep them (handled by the store). */
export function libraryDetail(p: CostProject): string {
  const periods = projectPeriods(p)
  if (!periods.length) return 'No bills yet'
  const first = periods[0]!
  const last = periods.at(-1)!
  return `${p.files.length} file${p.files.length === 1 ? '' : 's'}, ${first === last ? first : `${first} to ${last}`}`
}
