/**
 * IT Calendar: the review gate for imported dates (handoff §4, freshness rule 1).
 *
 * The nightly import may add new products, cycles and milestones on its own. It never changes or removes a
 * published date: those wait in `pending` for a person to accept, and an accepted change gets a changelog line.
 * Events that only fall out of the archive window (older than `since`, or `gaSince` for releases) are dropped
 * without review, but never more than a tenth of the calendar at once.
 */
import type { ItEvent, ProductInfo } from './model'

export type ImportedFile = {
  schema: number
  feed: 'endoflife.date'
  revision?: string
  importedAt: string
  since: string
  products: ProductInfo[]
  events: ItEvent[]
  /** Changes waiting for review: the published event stays as it is until accepted. */
  pending: PendingChange[]
}

export type PendingChange =
  | { type: 'changed'; id: string; from: string; to: string; seen: string }
  | { type: 'removed'; id: string; from: string; seen: string }

export type ChangelogEntry = { id: string; from: string; to: string | null; accepted: string; note?: string }

export type Merge = { file: ImportedFile; added: ItEvent[]; newPending: PendingChange[]; /** Too old to keep: dropped without review. */ agedOut: ItEvent[] }

/** The first date the calendar has ever held. */
const ARCHIVE_START = '2025-01-01'

/**
 * Where the archive starts: the first of the month, three years back. Every date stays for at least the next two
 * full years, and old ones leave a month at a time. A cut at 1 January would drop a whole year in one night.
 */
export function archiveSince(now: Date): string {
  const d = new Date(Date.UTC(now.getUTCFullYear() - 3, now.getUTCMonth(), 1)).toISOString().slice(0, 10)
  return d > ARCHIVE_START ? d : ARCHIVE_START
}

/** Why an import mustn't be written: it would drop more than a tenth of the published dates at once. */
export function tooManyDropped(published: ImportedFile | undefined, m: Merge): string | undefined {
  const all = published?.events.length ?? 0
  if (m.agedOut.length <= all / 10) return undefined
  return `This import would drop ${m.agedOut.length} of ${all} published dates as too old (before ${m.file.since}). Nothing was written. Check archiveSince in src/itcal/review.ts.`
}

/**
 * Merge a fresh import into the published file. Additions go straight in; changed and removed dates become
 * pending (deduplicated, keeping the first time we saw them); unchanged events take the fresh metadata
 * (last-checked date, revision, links) so the freshness gate stays green.
 */
export function mergeImport(published: ImportedFile | undefined, fresh: Omit<ImportedFile, 'pending'>, gaSince = fresh.since): Merge {
  const old = new Map((published?.events ?? []).map((e) => [e.id, e]))
  const next = new Map(fresh.events.map((e) => [e.id, e]))
  const pendingPrev = new Map((published?.pending ?? []).map((p) => [p.id, p]))
  const events: ItEvent[] = []
  const added: ItEvent[] = []
  const pending: PendingChange[] = []
  const newPending: PendingChange[] = []
  const agedOut: ItEvent[] = []

  for (const [id, e] of next) {
    const was = old.get(id)
    if (!was) { events.push(e); added.push(e); continue }
    if (was.date === e.date) { events.push(e); continue }
    events.push({ ...e, date: was.date, precision: was.precision })
    const prev = pendingPrev.get(id)
    const p: PendingChange = prev && prev.type === 'changed' && prev.to === e.date ? prev : { type: 'changed', id, from: was.date, to: e.date, seen: fresh.importedAt.slice(0, 10) }
    pending.push(p)
    if (p !== prev) newPending.push(p)
  }
  for (const [id, was] of old) {
    if (next.has(id)) continue
    if (was.date < (was.milestone === 'ga' ? gaSince : fresh.since)) { agedOut.push(was); continue } // too old to keep: no review needed
    events.push(was)
    const prev = pendingPrev.get(id)
    const p: PendingChange = prev && prev.type === 'removed' ? prev : { type: 'removed', id, from: was.date, seen: fresh.importedAt.slice(0, 10) }
    pending.push(p)
    if (p !== prev) newPending.push(p)
  }

  // Keep every product that still has an event (a product held back by a pending removal stays listed).
  const ids = new Set(events.map((e) => e.product))
  const products = new Map<string, ProductInfo>()
  for (const p of [...(published?.products ?? []), ...fresh.products]) if (ids.has(p.id)) products.set(p.id, p)

  events.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
  pending.sort((a, b) => a.id.localeCompare(b.id))
  return {
    file: { ...fresh, products: [...products.values()].sort((a, b) => a.id.localeCompare(b.id)), events, pending },
    added,
    newPending,
    agedOut,
  }
}

/** Accept one pending change: apply it to the published events and record it in the changelog. */
export function acceptPending(file: ImportedFile, id: string, today: string, note?: string): { file: ImportedFile; entry: ChangelogEntry } {
  const p = file.pending.find((x) => x.id === id)
  if (!p) throw new Error(`No pending change for ${id}`)
  const events = p.type === 'removed' ? file.events.filter((e) => e.id !== id) : file.events.map((e) => (e.id === id ? { ...e, date: p.to, lastChecked: today } : e))
  return {
    file: { ...file, events, pending: file.pending.filter((x) => x.id !== id) },
    entry: { id, from: p.from, to: p.type === 'changed' ? p.to : null, accepted: today, ...(note ? { note } : {}) },
  }
}

/** The PR body for a nightly import: what merges safely and what needs a person. */
export function prSummary(m: Merge): string {
  const lines = [`Nightly endoflife.date import (revision ${m.file.revision?.slice(0, 7) ?? 'unknown'}).`, '']
  lines.push(`**Added (published when this PR merges):** ${m.added.length} event${m.added.length === 1 ? '' : 's'}.`)
  for (const e of m.added.slice(0, 40)) lines.push(`- \`${e.id}\` ${e.date}`)
  if (m.added.length > 40) lines.push(`- …and ${m.added.length - 40} more`)
  if (m.agedOut.length) lines.push('', `**Dropped as too old:** ${m.agedOut.length} event${m.agedOut.length === 1 ? '' : 's'}.`)
  lines.push('', `**Needs review (not published):** ${m.newPending.length} new, ${m.file.pending.length} waiting in all.`)
  for (const p of m.newPending) lines.push(p.type === 'changed' ? `- \`${p.id}\`: ${p.from} → ${p.to}` : `- \`${p.id}\`: ${p.from} removed upstream`)
  lines.push('', 'Check each against the vendor’s own page, then accept with `npm run itcal:accept -- <id> "<note>"`, which applies it and adds a changelog line.')
  return lines.join('\n')
}
