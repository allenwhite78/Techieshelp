'use client'
/**
 * Diagram Studio's project library, kept in this browser's IndexedDB (database `th-studio`). Nothing is sent to
 * our server. If IndexedDB isn't available (private browsing in some browsers, or storage blocked), everything
 * works in memory for the session and the app shows a “download your project” banner.
 *
 * Stores: `projects` (one record per project), `snapshots` (version history, newest 30 per project),
 * `meta` (the last opened project id).
 */
import type { StudioProject } from './model'

export const DB_NAME = 'th-studio'
const DB_VERSION = 1
export const SNAPSHOT_LIMIT = 30

export type Snapshot = { projectId: string; at: string; label: string; project: StudioProject }
export type ProjectSummary = Pick<StudioProject, 'id' | 'name' | 'notation' | 'updatedAt' | 'createdAt' | 'template'> & { elements: number; views: number }

const memory = { projects: new Map<string, StudioProject>(), snapshots: [] as Snapshot[], last: '' }
let persistent: boolean | null = null

function open(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('snapshots')) db.createObjectStore('snapshots', { keyPath: ['projectId', 'at'] }).createIndex('byProject', 'projectId')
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

/** True when projects are saved in the browser; false when they only live in memory for this visit. */
export async function isPersistent(): Promise<boolean> {
  await db()
  return Boolean(persistent)
}

function tx<T>(d: IDBDatabase, store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const t = d.transaction(store, mode)
    const req = run(t.objectStore(store))
    t.oncomplete = () => resolve(req ? req.result : undefined)
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error)
  })
}

const summary = (p: StudioProject): ProjectSummary => ({ id: p.id, name: p.name, notation: p.notation, updatedAt: p.updatedAt, createdAt: p.createdAt, template: p.template, elements: p.elements.length, views: p.views.length })

export async function listProjects(): Promise<ProjectSummary[]> {
  const d = await db()
  const all = d ? ((await tx<StudioProject[]>(d, 'projects', 'readonly', (s) => s.getAll())) ?? []) : [...memory.projects.values()]
  return all.map(summary).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function getProject(id: string): Promise<StudioProject | undefined> {
  const d = await db()
  return d ? tx<StudioProject>(d, 'projects', 'readonly', (s) => s.get(id)) : memory.projects.get(id)
}

export async function saveProject(p: StudioProject): Promise<void> {
  const d = await db()
  if (d) await tx(d, 'projects', 'readwrite', (s) => { s.put(p) })
  else memory.projects.set(p.id, structuredClone(p))
}

export async function deleteProject(id: string): Promise<void> {
  const d = await db()
  if (!d) { memory.projects.delete(id); memory.snapshots = memory.snapshots.filter((s) => s.projectId !== id); return }
  await tx(d, 'projects', 'readwrite', (s) => { s.delete(id) })
  for (const s of await listSnapshots(id)) await tx(d, 'snapshots', 'readwrite', (st) => { st.delete([s.projectId, s.at]) })
}

export async function listSnapshots(projectId: string): Promise<Snapshot[]> {
  const d = await db()
  const all = d ? ((await tx<Snapshot[]>(d, 'snapshots', 'readonly', (s) => s.index('byProject').getAll(projectId))) ?? []) : memory.snapshots.filter((s) => s.projectId === projectId)
  return all.sort((a, b) => b.at.localeCompare(a.at))
}

/** Save a version-history snapshot, keeping the newest 30 for the project. */
export async function saveSnapshot(p: StudioProject, label: string, now = new Date()): Promise<void> {
  const snap: Snapshot = { projectId: p.id, at: now.toISOString(), label, project: structuredClone(p) }
  const d = await db()
  if (d) await tx(d, 'snapshots', 'readwrite', (s) => { s.put(snap) })
  else memory.snapshots.push(snap)
  const old = (await listSnapshots(p.id)).slice(SNAPSHOT_LIMIT)
  for (const s of old) {
    if (d) await tx(d, 'snapshots', 'readwrite', (st) => { st.delete([s.projectId, s.at]) })
    else memory.snapshots = memory.snapshots.filter((x) => x !== s)
  }
}

export async function getLastOpened(): Promise<string | undefined> {
  const d = await db()
  return d ? tx<string>(d, 'meta', 'readonly', (s) => s.get('last')) : memory.last || undefined
}
export async function setLastOpened(id: string): Promise<void> {
  const d = await db()
  if (d) await tx(d, 'meta', 'readwrite', (s) => { s.put(id, 'last') })
  else memory.last = id
}
