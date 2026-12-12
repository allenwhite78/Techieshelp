'use client'
/**
 * One project list across every studio (premium studios handoff §0.7: `/studio/projects` lists projects of all
 * studio types, with a type filter).
 *
 * Each studio keeps its projects in its own IndexedDB database, so a new studio never migrates or risks Diagram
 * Studio's data. A studio registers a lister here; the library page asks every lister and merges the results.
 * Listers read this browser only: nothing is fetched or sent.
 */
import type { StudioId } from './studios'

export type LibraryEntry = {
  studio: StudioId
  id: string
  name: string
  /** ISO time of the last change. */
  updatedAt: string
  /** A short description for the table, e.g. "12 elements in 2 views". */
  detail: string
  /** Where "Open" goes. */
  href: string
}

export type Lister = () => Promise<LibraryEntry[]>

const listers = new Map<StudioId, Lister>()

/** Register (or replace) a studio's lister. Call at module load in the studio's own code. */
export function registerLister(studio: StudioId, lister: Lister): void {
  listers.set(studio, lister)
}

/** Every project from every registered studio, newest first. A lister that fails is skipped, not fatal. */
export async function listAllProjects(from: Map<StudioId, Lister> = listers): Promise<LibraryEntry[]> {
  const parts = await Promise.all([...from.values()].map((l) => l().catch(() => [] as LibraryEntry[])))
  return parts.flat().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

/** The studio types present in a list, in first-seen order: the type filter shows only when there's more than one. */
export const typesIn = (list: LibraryEntry[]): StudioId[] => [...new Set(list.map((e) => e.studio))]

export const filterByType = (list: LibraryEntry[], type: StudioId | 'all'): LibraryEntry[] => (type === 'all' ? list : list.filter((e) => e.studio === type))
