'use client'
/** Lists Cloud Cost Explorer projects in /studio/projects, only if this browser already has the database. */
import { registerLister } from '@/studio/platform/library'
import { libraryDetail } from '../project'
import { DB_NAME, listProjects } from './store'

async function exists(): Promise<boolean> {
  const idb = typeof indexedDB !== 'undefined' ? (indexedDB as IDBFactory & { databases?: () => Promise<{ name?: string }[]> }) : undefined
  if (!idb?.databases) return false
  try { return (await idb.databases()).some((d) => d.name === DB_NAME) } catch { return false }
}

registerLister('cloud-costs', async () => {
  if (!(await exists())) return []
  return (await listProjects()).map((p) => ({ studio: 'cloud-costs' as const, id: p.id, name: p.name, updatedAt: p.updatedAt, detail: libraryDetail(p), href: `/studio/cloud-costs?project=${encodeURIComponent(p.id)}` }))
})
