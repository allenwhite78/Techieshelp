'use client'
/**
 * Document Studio storage, in this browser's IndexedDB (database `th-docs`). Projects always (settings and the
 * list of files with their steps); the files' bytes only for a project with "Store data in this browser" on, which
 * is off by default because they're the reader's own documents (handoff §1). Nothing is ever uploaded. Without
 * IndexedDB, everything lives in memory for the visit.
 *
 * Stores: `projects` (DocProject, keyPath id), `files` ({ key: `${projectId}/${fileId}`, bytes }).
 */
import type { DocProject } from '../project'

export const DB_NAME = 'th-docs'
const DB_VERSION = 1

const memory = { projects: new Map<string, DocProject>(), files: new Map<string, Uint8Array>() }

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

function run<T>(d: IDBDatabase, store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const t = d.transaction(store, mode)
    const q = fn(t.objectStore(store))
    t.oncomplete = () => resolve(q ? q.result : undefined)
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error)
  })
}
const range = (projectId: string) => IDBKeyRange.bound(`${projectId}/`, `${projectId}/\uffff`)

export async function listProjects(): Promise<DocProject[]> {
  const d = await db()
  const all = d ? ((await run<DocProject[]>(d, 'projects', 'readonly', (s) => s.getAll())) ?? []) : [...memory.projects.values()]
  return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function saveProject(p: DocProject): Promise<void> {
  const d = await db()
  if (d) await run(d, 'projects', 'readwrite', (s) => s.put(p))
  else memory.projects.set(p.id, p)
}

export async function deleteProject(id: string): Promise<void> {
  const d = await db()
  if (d) { await run(d, 'projects', 'readwrite', (s) => s.delete(id)); await run(d, 'files', 'readwrite', (s) => s.delete(range(id))) }
  else { memory.projects.delete(id); for (const k of [...memory.files.keys()]) if (k.startsWith(`${id}/`)) memory.files.delete(k) }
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

/** Remove every stored file of a project (when "Store data in this browser" is switched off). */
export async function deleteProjectFiles(projectId: string): Promise<void> {
  const d = await db()
  if (d) await run(d, 'files', 'readwrite', (s) => s.delete(range(projectId)))
  else for (const k of [...memory.files.keys()]) if (k.startsWith(`${projectId}/`)) memory.files.delete(k)
}

/** "Clear everything": delete the whole database (handoff §1 settings). */
export async function clearAll(): Promise<void> {
  memory.projects.clear(); memory.files.clear()
  const d = await db()
  d?.close()
  dbp = null
  if (typeof indexedDB !== 'undefined') await new Promise<void>((resolve) => { const r = indexedDB.deleteDatabase(DB_NAME); r.onsuccess = r.onerror = r.onblocked = () => resolve() })
}
