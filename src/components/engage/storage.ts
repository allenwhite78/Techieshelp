'use client'
/**
 * Browser-only memory for engagement (handoff §10): votes, My toolkit and Recently used live in localStorage.
 * Every access is wrapped: if storage is blocked, the features hide quietly.
 */
import type { ItemType } from '@/lib/engage'

export type SavedItem = { type: ItemType; id: string; slug: string; title: string; savedAt: number }
export type RecentItem = { type: ItemType; slug: string; title: string; at: number }

export const TOOLKIT_KEY = 'th:toolkit'
export const RECENT_KEY = 'th:recent'
const TOOLKIT_MAX = 100
const RECENT_MAX = 12
const EVENT = 'th:engage-storage'

export function storageOk(): boolean {
  try {
    const k = '__th_probe'
    localStorage.setItem(k, '1')
    localStorage.removeItem(k)
    return true
  } catch {
    return false
  }
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    window.dispatchEvent(new Event(EVENT))
  } catch {
    // storage full or blocked: ignore
  }
}

export function onStorageChange(fn: () => void): () => void {
  const h = () => fn()
  window.addEventListener(EVENT, h)
  window.addEventListener('storage', h)
  return () => {
    window.removeEventListener(EVENT, h)
    window.removeEventListener('storage', h)
  }
}

const valid = (x: unknown): x is SavedItem =>
  Boolean(x) && typeof (x as SavedItem).slug === 'string' && typeof (x as SavedItem).type === 'string' && typeof (x as SavedItem).title === 'string'

export const getToolkit = (): SavedItem[] => read<unknown[]>(TOOLKIT_KEY, []).filter(valid)
export const isSaved = (type: ItemType, slug: string) => getToolkit().some((s) => s.type === type && s.slug === slug)
export function setToolkit(items: SavedItem[]) {
  write(TOOLKIT_KEY, items.filter(valid).slice(0, TOOLKIT_MAX))
}
export function toggleSaved(item: Omit<SavedItem, 'savedAt' | 'id'>): boolean {
  const list = getToolkit()
  const i = list.findIndex((s) => s.type === item.type && s.slug === item.slug)
  if (i >= 0) {
    list.splice(i, 1)
    setToolkit(list)
    return false
  }
  setToolkit([{ ...item, id: `${item.type}:${item.slug}`, savedAt: Date.now() }, ...list])
  return true
}

export const getRecent = (): RecentItem[] => read<RecentItem[]>(RECENT_KEY, []).filter((r) => r && typeof r.slug === 'string')
export function addRecent(item: Omit<RecentItem, 'at'>) {
  const list = getRecent().filter((r) => !(r.type === item.type && r.slug === item.slug))
  write(RECENT_KEY, [{ ...item, at: Date.now() }, ...list].slice(0, RECENT_MAX))
}
export function clearRecent() {
  write(RECENT_KEY, [])
}

export const voteKey = (type: ItemType, slug: string) => `th:vote:${type}:${slug}`
export function getVote(type: ItemType, slug: string): { value: 1 | -1; changed?: boolean } | null {
  return read<{ value: 1 | -1; changed?: boolean } | null>(voteKey(type, slug), null)
}
export function setVote(type: ItemType, slug: string, v: { value: 1 | -1; changed?: boolean }) {
  write(voteKey(type, slug), v)
}
