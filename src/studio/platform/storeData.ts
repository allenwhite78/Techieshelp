/**
 * The per-project "Store data in this browser" switch (premium studios handoff §0.4).
 *
 * Off: a project keeps only its settings and results, and the reader's own file (a bill, a tenant export, an
 * inventory) is dropped when the tab closes, so they drop it in again next time. On: the data is kept in this
 * browser's IndexedDB with the project. Either way nothing is uploaded.
 *
 * The default comes from the studio (STUDIOS[].storeDataByDefault); a project's own choice always wins.
 */
import { STUDIOS, studioById, type StudioId, type StudioInfo } from './studios'

export type StoreDataChoice = { storeData?: boolean }

/** Whether this project keeps its data in the browser. */
export function storesData(studio: StudioId, project: StoreDataChoice, list: StudioInfo[] = STUDIOS): boolean {
  // A studio that keeps no projects never stores anything.
  if (studioById(studio, list)?.projects === false) return false
  if (typeof project.storeData === 'boolean') return project.storeData
  return studioById(studio, list)?.storeDataByDefault ?? false
}

/** What to save for a project: everything when it stores data, otherwise only the keys that aren't data. */
export function persistable<T extends Record<string, unknown>>(studio: StudioId, project: T & StoreDataChoice, dataKeys: (keyof T)[], list: StudioInfo[] = STUDIOS): T {
  if (storesData(studio, project, list)) return project
  const copy = { ...project }
  for (const k of dataKeys) delete copy[k]
  return copy
}

export const STORE_DATA_LABEL = 'Store data in this browser'
export const STORE_DATA_HELP = {
  on: 'Your data is kept in this browser with the project, so it’s here next time. It’s never uploaded.',
  off: 'Only your settings and results are kept. Your file stays in this tab and is forgotten when you close it; drop it in again next time.',
}
