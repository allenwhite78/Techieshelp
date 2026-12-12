'use client'
/**
 * IT Calendar: the reader's stacks, saved views and settings, in this browser's IndexedDB (database `th-itcal`).
 * Nothing is sent to our server (handoff §7). Versioned and with stable ids, so it can be uploaded to an account
 * unchanged when memberships come (§10). If IndexedDB isn't available, everything lives in memory for the visit
 * and the app says so.
 *
 * Stores: `stacks` (one record per stack), `views` (saved views), `meta` (settings, active stack, filters, the last
 * backup time).
 */
import { DEFAULT_FILTERS, DEFAULT_SETTINGS, STORE_SCHEMA, type Filters, type SavedView, type Settings, type Stack } from '../logic'

export const DB_NAME = 'th-itcal'
const DB_VERSION = 1

const memory = { stacks: new Map<string, Stack>(), views: new Map<string, SavedView>(), meta: new Map<string, unknown>() }
let persistent: boolean | null = null

function open(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains('stacks')) db.createObjectStore('stacks', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('views')) db.createObjectStore('views', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta')
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch { resolve(null) }
  })
}
let dbPromise: Promise<IDBDatabase | null> | null = null
const db = () => (dbPromise ??= open().then((d) => { persistent = Boolean(d); return d }))

export async function isPersistent(): Promise<boolean> { await db(); return Boolean(persistent) }

function req<T>(d: IDBDatabase, store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const t = d.transaction(store, mode)
    const r = run(t.objectStore(store))
    t.oncomplete = () => resolve(r ? r.result : undefined)
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error)
  })
}

async function all<T>(store: 'stacks' | 'views'): Promise<T[]> {
  const d = await db()
  return d ? ((await req<T[]>(d, store, 'readonly', (s) => s.getAll())) ?? []) : ([...memory[store].values()] as T[])
}
async function put<T extends { id: string }>(store: 'stacks' | 'views', v: T): Promise<void> {
  const d = await db()
  if (d) await req(d, store, 'readwrite', (s) => { s.put(v) })
  else (memory[store] as unknown as Map<string, T>).set(v.id, structuredClone(v))
}
async function del(store: 'stacks' | 'views', id: string): Promise<void> {
  const d = await db()
  if (d) await req(d, store, 'readwrite', (s) => { s.delete(id) })
  else memory[store].delete(id)
}

export const listStacks = async () => (await all<Stack>('stacks')).sort((a, b) => a.name.localeCompare(b.name))
export const saveStack = (s: Stack) => put('stacks', s)
export const deleteStack = (id: string) => del('stacks', id)
export const listViews = async () => (await all<SavedView>('views')).sort((a, b) => a.name.localeCompare(b.name))
export const saveView = (v: SavedView) => put('views', v)
export const deleteView = (id: string) => del('views', id)

export async function getMeta<T>(key: string): Promise<T | undefined> {
  const d = await db()
  return d ? req<T>(d, 'meta', 'readonly', (s) => s.get(key)) : (memory.meta.get(key) as T | undefined)
}
export async function setMeta(key: string, value: unknown): Promise<void> {
  const d = await db()
  if (d) await req(d, 'meta', 'readwrite', (s) => { s.put(value, key) })
  else memory.meta.set(key, value)
}

export type Prefs = { schema: number; settings: Settings; filters: Filters; activeStack?: string; lastBackupAt?: string; changesSinceBackup?: number }
export async function getPrefs(): Promise<Prefs> {
  const p = await getMeta<Prefs>('prefs')
  return { schema: STORE_SCHEMA, ...p, settings: { ...DEFAULT_SETTINGS, ...(p?.settings ?? {}) }, filters: { ...DEFAULT_FILTERS, ...(p?.filters ?? {}) } }
}
export const setPrefs = (p: Prefs) => setMeta('prefs', p)

/** "Clear all data": delete the database (and the in-memory copy). */
export async function clearAll(): Promise<void> {
  memory.stacks.clear(); memory.views.clear(); memory.meta.clear()
  const d = await db()
  if (!d) return
  d.close()
  dbPromise = null
  await new Promise<void>((resolve) => {
    const r = indexedDB.deleteDatabase(DB_NAME)
    r.onsuccess = r.onerror = r.onblocked = () => resolve()
  })
}
