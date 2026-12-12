/**
 * Safeguards against losing work in Diagram Studio (launch readiness, item 5). Projects live only in this
 * browser's IndexedDB, so:
 * - ask the browser to keep that storage (navigator.storage.persist), once, after the visitor starts work;
 * - say plainly when a save fails, and why;
 * - remind people to download a copy now and then, more often when the browser hasn't promised to keep it.
 * Pure helpers here; the UI wiring is in StudioApp and ProjectsLibrary. Nothing leaves the browser.
 */

export type PersistState = 'persisted' | 'not-persisted' | 'unsupported'

type StorageLike = { persisted?: () => Promise<boolean>; persist?: () => Promise<boolean> }
const storage = (): StorageLike | undefined => (typeof navigator !== 'undefined' ? (navigator.storage as StorageLike | undefined) : undefined)

/** Whether the browser has promised to keep our storage, without asking. */
export async function persistState(s: StorageLike | undefined = storage()): Promise<PersistState> {
  if (!s?.persisted) return 'unsupported'
  try {
    return (await s.persisted()) ? 'persisted' : 'not-persisted'
  } catch {
    return 'unsupported'
  }
}

let asked: Promise<PersistState> | null = null
/**
 * Ask once per visit. Chrome and Edge decide silently; Firefox shows its own prompt, so this is only called
 * after the visitor has created a project or made an edit, never on page load.
 */
export function requestPersistence(s: StorageLike | undefined = storage()): Promise<PersistState> {
  asked ??= (async () => {
    const now = await persistState(s)
    if (now !== 'not-persisted' || !s?.persist) return now
    try {
      return (await s.persist()) ? 'persisted' : 'not-persisted'
    } catch {
      return 'not-persisted'
    }
  })()
  return asked
}
/** Tests only. */
export const resetPersistenceRequest = () => { asked = null }

/** What to tell the visitor when a save fails. */
export function saveErrorMessage(err: unknown): string {
  const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : ''
  if (name === 'QuotaExceededError') return 'Not saved: this browser has run out of storage space for this site. Download the project file now so you don’t lose your changes, then free some space or delete old projects.'
  if (name === 'InvalidStateError' || name === 'UnknownError') return 'Not saved: the browser closed its storage (this can happen after an update or in a private window). Download the project file now so you don’t lose your changes, then reload.'
  return 'Not saved: the browser refused to store this change. Download the project file now so you don’t lose your changes.'
}

export const DAY_MS = 24 * 60 * 60 * 1000
/** Days between backup reminders: shorter when the browser hasn't promised to keep the data. */
export const BACKUP_DAYS = { persisted: 14, other: 7 } as const
/** Projects this small aren't worth nagging about. */
export const BACKUP_MIN_ELEMENTS = 5

export type BackupInput = {
  elements: number
  createdAt: string
  updatedAt: string
  lastBackupAt?: string | null
  snoozedUntil?: string | null
  persist: PersistState
  now?: number
}

/** Should Studio suggest downloading a copy? Returns when the last copy was made (null for never), or false. */
export function backupDue(b: BackupInput): { lastBackupAt: string | null } | false {
  const now = b.now ?? Date.now()
  if (b.elements < BACKUP_MIN_ELEMENTS) return false
  if (b.snoozedUntil && Date.parse(b.snoozedUntil) > now) return false
  const last = b.lastBackupAt ? Date.parse(b.lastBackupAt) : NaN
  // Nothing changed since the last copy.
  if (!Number.isNaN(last) && Date.parse(b.updatedAt) <= last) return false
  const since = Number.isNaN(last) ? Date.parse(b.createdAt) : last
  const days = b.persist === 'persisted' ? BACKUP_DAYS.persisted : BACKUP_DAYS.other
  return now - since >= days * DAY_MS ? { lastBackupAt: Number.isNaN(last) ? null : b.lastBackupAt! } : false
}

/** Plain-English note for the library when the browser hasn't promised to keep projects. */
export const NOT_PERSISTED_NOTE =
  'This browser hasn’t promised to keep your projects. It may clear them if the device runs low on space, and Safari clears site data after 7 days without a visit. Download a copy of anything you need to keep.'
