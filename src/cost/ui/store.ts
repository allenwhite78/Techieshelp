'use client'
/**
 * Cloud Cost Explorer storage, in this browser's IndexedDB (database `th-costs`). Projects always; the bill files
 * themselves only for a project with "Store data in this browser" on (off by default here: a bill is the reader's
 * own data). Nothing is ever uploaded. If IndexedDB isn't available, everything lives in memory for the visit.
 *
 * Stores: `projects` (CostProject, keyPath id), `files` ({ key: `${projectId}/${fileId}`, bytes }).
 */
import type { CostProject } from '../project'

export const DB_NAME = 'th-costs'
const DB_VERSION = 1

const memory = { projects: new Map<string, CostProject>(), files: new Map<string, Uint8Array>() }

function open(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const r = indexedDB.open(DB_NAME, DB_VERSION)
      r.onupgradeneeded = () => {
        const d = r.result
        if (!d.objectStoreNames.contains('projects')) d.createObjectStore('projects', { keyPath: 'id' })
        if (!d.objectStoreNames.contains('files')) d.createObjectStore('files', { keyPath: 'key' })
      }
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => resolve(null)
      r.onblocked = () => resolve(null)
    } catch { resolve(null) }
  })
}
let dbp: Promise<IDBDatabase | null> | null = null
const db = () => (dbp ??= open())
export const isPersistent = async () => Boolean(await db())

function run<T>(d: IDBDatabase, store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const t = d.transaction(store, mode)
    const q = fn(t.objectStore(store))
    t.oncomplete = () => resolve(q ? q.result : undefined)
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error)
  })
}

export async function listProjects(): Promise<CostProject[]> {
  const d = await db()
  const all = d ? ((await run<CostProject[]>(d, 'projects', 'readonly', (s) => s.getAll())) ?? []) : [...memory.projects.values()]
  return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function saveProject(p: CostProject): Promise<void> {
  const d = await db()
  if (d) await run(d, 'projects', 'readwrite', (s) => s.put(p))
  else memory.projects.set(p.id, p)
}

export async function deleteProject(id: string): Promise<void> {
  const d = await db()
  if (d) {
    await run(d, 'projects', 'readwrite', (s) => s.delete(id))
    await run(d, 'files', 'readwrite', (s) => s.delete(IDBKeyRange.bound(`${id}/`, `${id}/￿`)))
  } else {
    memory.projects.delete(id)
    for (const k of [...memory.files.keys()]) if (k.startsWith(`${id}/`)) memory.files.delete(k)
  }
}

export async function saveFile(projectId: string, fileId: string, bytes: Uint8Array): Promise<void> {
  const key = `${projectId}/${fileId}`
  const d = await db()
  if (d) await run(d, 'files', 'readwrite', (s) => s.put({ key, bytes }))
  else memory.files.set(key, bytes)
}

export async function loadFile(projectId: string, fileId: string): Promise<Uint8Array | undefined> {
  const key = `${projectId}/${fileId}`
  const d = await db()
  if (!d) return memory.files.get(key)
  const r = await run<{ key: string; bytes: Uint8Array } | undefined>(d, 'files', 'readonly', (s) => s.get(key))
  return r?.bytes
}

export async function deleteFile(projectId: string, fileId: string): Promise<void> {
  const key = `${projectId}/${fileId}`
  const d = await db()
  if (d) await run(d, 'files', 'readwrite', (s) => s.delete(key))
  else memory.files.delete(key)
}

/** Remove every stored file of a project (the reader turned "Store data" off). */
export async function deleteProjectFiles(projectId: string): Promise<void> {
  const d = await db()
  if (d) await run(d, 'files', 'readwrite', (s) => s.delete(IDBKeyRange.bound(`${projectId}/`, `${projectId}/￿`)))
  else for (const k of [...memory.files.keys()]) if (k.startsWith(`${projectId}/`)) memory.files.delete(k)
}

export async function clearAll(): Promise<void> {
  const d = await db()
  if (d) { d.close(); dbp = null; await new Promise<void>((res) => { const r = indexedDB.deleteDatabase(DB_NAME); r.onsuccess = r.onerror = r.onblocked = () => res() }) }
  memory.projects.clear(); memory.files.clear()
}
