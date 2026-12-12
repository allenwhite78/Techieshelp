import { afterEach, describe, expect, it } from 'vitest'
import { BACKUP_DAYS, DAY_MS, backupDue, persistState, requestPersistence, resetPersistenceRequest, saveErrorMessage } from './safeguards'

const now = Date.parse('2026-12-12T10:00:00Z')
const ago = (days: number) => new Date(now - days * DAY_MS).toISOString()
const base = { elements: 12, createdAt: ago(30), updatedAt: ago(0), persist: 'persisted' as const, now }

describe('backup reminder', () => {
  it('never for small projects', () => expect(backupDue({ ...base, elements: 4 })).toBe(false))
  it('asks when no copy has ever been downloaded and the project is old enough', () => {
    expect(backupDue(base)).toEqual({ lastBackupAt: null })
    expect(backupDue({ ...base, createdAt: ago(BACKUP_DAYS.persisted - 1) })).toBe(false)
  })
  it('sooner when the browser has not promised to keep the data', () => {
    const b = { ...base, createdAt: ago(BACKUP_DAYS.other) }
    expect(backupDue({ ...b, persist: 'persisted' })).toBe(false)
    expect(backupDue({ ...b, persist: 'not-persisted' })).toEqual({ lastBackupAt: null })
    expect(backupDue({ ...b, persist: 'unsupported' })).toEqual({ lastBackupAt: null })
  })
  it('counts from the last copy, and not at all if nothing changed since', () => {
    expect(backupDue({ ...base, lastBackupAt: ago(20) })).toEqual({ lastBackupAt: ago(20) })
    expect(backupDue({ ...base, lastBackupAt: ago(3) })).toBe(false)
    expect(backupDue({ ...base, lastBackupAt: ago(20), updatedAt: ago(21) })).toBe(false)
  })
  it('respects "remind me in a week"', () => {
    expect(backupDue({ ...base, snoozedUntil: new Date(now + DAY_MS).toISOString() })).toBe(false)
    expect(backupDue({ ...base, snoozedUntil: ago(1) })).toEqual({ lastBackupAt: null })
  })
})

describe('persistent storage', () => {
  afterEach(resetPersistenceRequest)
  it('reports what the browser says without asking', async () => {
    expect(await persistState(undefined)).toBe('unsupported')
    expect(await persistState({ persisted: async () => true })).toBe('persisted')
    expect(await persistState({ persisted: async () => false })).toBe('not-persisted')
  })
  it('asks once per visit, only when not already persisted', async () => {
    let calls = 0
    const s = { persisted: async () => false, persist: async () => (calls++, true) }
    expect(await requestPersistence(s)).toBe('persisted')
    expect(await requestPersistence(s)).toBe('persisted')
    expect(calls).toBe(1)
  })
  it('a refusal or an error leaves it not persisted', async () => {
    expect(await requestPersistence({ persisted: async () => false, persist: async () => false })).toBe('not-persisted')
    resetPersistenceRequest()
    expect(await requestPersistence({ persisted: async () => false, persist: async () => { throw new Error('x') } })).toBe('not-persisted')
  })
})

describe('save error message', () => {
  it('names the cause and always says to download', () => {
    const quota = saveErrorMessage(Object.assign(new Error('q'), { name: 'QuotaExceededError' }))
    expect(quota).toMatch(/out of storage space/)
    for (const m of [quota, saveErrorMessage(new Error('x')), saveErrorMessage({ name: 'InvalidStateError' }), saveErrorMessage(null)]) expect(m).toMatch(/^Not saved: .*Download the project file/)
  })
})
