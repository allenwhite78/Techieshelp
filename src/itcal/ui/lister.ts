'use client'
/**
 * Lists the IT Calendar's stacks in the cross-studio project library (/studio/projects). Read from this browser
 * only. Imported by the library page; it only opens the `th-itcal` database if it already exists, so visiting the
 * library never creates IT Calendar storage for someone who hasn't used it.
 */
import { registerLister } from '@/studio/platform/library'
import { listStacks } from './store'

async function exists(): Promise<boolean> {
  const idb = typeof indexedDB !== 'undefined' ? (indexedDB as IDBFactory & { databases?: () => Promise<{ name?: string }[]> }) : undefined
  if (!idb?.databases) return false
  try { return (await idb.databases()).some((d) => d.name === 'th-itcal') } catch { return false }
}

registerLister('it-calendar', async () => {
  if (!(await exists())) return []
  return (await listStacks()).map((s) => ({
    studio: 'it-calendar' as const,
    id: s.id,
    name: s.name,
    updatedAt: s.updatedAt,
    detail: `Stack of ${s.items.length} product${s.items.length === 1 ? '' : 's'}`,
    href: `/studio/it-calendar?stack=${encodeURIComponent(s.id)}`,
  }))
})
