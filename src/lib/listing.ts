/**
 * Sort and audience filter for index pages (engagement handoff §9). Stage 1 sorts: Recommended (Editor's picks
 * first, then the usual order), Newest and, on download types, Most downloaded. Sorted or filtered views are noindex.
 */
import { isAudience, type Audience } from './audiences'

export type SortKey = 'recommended' | 'newest' | 'downloads'
export const SORT_LABELS: Record<SortKey, string> = { recommended: 'Recommended', newest: 'Newest', downloads: 'Most downloaded' }

export type ListParams = { sort: SortKey; audience: Audience | null; isDefault: boolean }

export function readListParams(sp: { sort?: string; for?: string }, allowed: readonly SortKey[]): ListParams {
  const sort = (allowed as string[]).includes(sp.sort ?? '') ? (sp.sort as SortKey) : 'recommended'
  const audience = isAudience(sp.for) ? sp.for : null
  return { sort, audience, isDefault: sort === 'recommended' && !audience && !sp.sort && !sp.for }
}

type Sortable = { editorsPick?: boolean | null; editorsPickOrder?: number | null; audiences?: string[] | null }

/** Stable: items keep their incoming order within equal keys. */
export function applyList<T extends Sortable>(items: T[], p: ListParams, opts: { date: (t: T) => string | null | undefined; downloads?: (t: T) => number }): T[] {
  const list = p.audience ? items.filter((i) => i.audiences?.includes(p.audience!)) : [...items]
  const idx = new Map(list.map((x, i) => [x, i]))
  const byIndex = (a: T, b: T) => idx.get(a)! - idx.get(b)!
  if (p.sort === 'newest') return list.sort((a, b) => (opts.date(b) ?? '').localeCompare(opts.date(a) ?? '') || byIndex(a, b))
  if (p.sort === 'downloads' && opts.downloads) return list.sort((a, b) => opts.downloads!(b) - opts.downloads!(a) || byIndex(a, b))
  return list.sort(
    (a, b) => Number(Boolean(b.editorsPick)) - Number(Boolean(a.editorsPick)) || (a.editorsPick && b.editorsPick ? (a.editorsPickOrder ?? 9999) - (b.editorsPickOrder ?? 9999) : 0) || byIndex(a, b),
  )
}

/** A URL for the same index with one parameter changed; default values are dropped. */
export function listHref(base: string, current: Record<string, string | undefined>, change: Record<string, string | null>): string {
  const q = new URLSearchParams()
  const merged = { ...current, ...change }
  for (const [k, v] of Object.entries(merged)) if (v && !(k === 'sort' && v === 'recommended')) q.set(k, v)
  const s = q.toString()
  return s ? `${base}?${s}` : base
}

/** Index pages show this many cards at first, then "Load more" adds the same again (`?show=48`). */
export const PAGE_SIZE = 24
export function readShow(v?: string): number {
  const n = Number(v)
  return Number.isFinite(n) && n > PAGE_SIZE ? Math.min(2000, Math.ceil(n / PAGE_SIZE) * PAGE_SIZE) : PAGE_SIZE
}
