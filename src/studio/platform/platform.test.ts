import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { STUDIOS, appStudios, isListingOnly, liveStudios, nextStudio, projectStudios, showStudiosMenu, studioById, type StudioInfo } from './studios'
import { persistable, storesData } from './storeData'
import { filterByType, listAllProjects, typesIn, type LibraryEntry, type Lister } from './library'
import type { StudioId } from './studios'

describe('studio registry', () => {
  it('has unique ids and app paths under /studio (listing-only studios excepted), and says "Studios" never "Premium"', () => {
    expect(new Set(STUDIOS.map((s) => s.id)).size).toBe(STUDIOS.length)
    for (const s of STUDIOS) {
      if (s.projects !== false) expect(s.app.startsWith('/studio')).toBe(true)
      expect(`${s.name} ${s.tagline}`).not.toMatch(/premium/i)
    }
  })
  it('has home page card pictures, in dark and light, for every live app studio', () => {
    expect(appStudios().map((s) => s.id)).toEqual(['diagram', 'it-calendar', 'cloud-costs', 'documents'])
    for (const s of appStudios()) for (const t of ['dark', 'light']) expect(existsSync(path.join(process.cwd(), `public/images/studios/cards/${s.id}-${t}.webp`)), `${s.id}-${t}`).toBe(true)
  })
  it('labels Cloud Cost Explorer as Beta', () => {
    expect(STUDIOS.filter((s) => s.beta).map((s) => s.id)).toEqual(['cloud-costs'])
  })
  it('shows at most one studio as "In development"', () => {
    expect(STUDIOS.filter((s) => s.status === 'next').length).toBeLessThanOrEqual(1)
  })
  it('keeps the single Diagram Studio button until a second studio is live', () => {
    const one: StudioInfo[] = STUDIOS.map((s) => (s.id === 'it-calendar' ? { ...s, status: 'next' } : s.id === 'diagram' ? s : { ...s, status: 'planned' }))
    expect(liveStudios(one).map((s) => s.id)).toEqual(['diagram'])
    expect(showStudiosMenu(one)).toBe(false)
    expect(liveStudios().map((s) => s.id)).toEqual(['diagram', 'it-calendar', 'patch-tuesday', 'cloud-costs', 'documents'])
    expect(showStudiosMenu()).toBe(true)
    expect(nextStudio()).toBeUndefined()
  })
  it('keeps existing URLs: Diagram Studio at /studio and /diagram-studio', () => {
    expect(studioById('diagram')).toMatchObject({ app: '/studio', landing: '/diagram-studio' })
  })
  it('lists Patch Tuesday at its existing URL, with no projects and nothing stored', () => {
    const pt = studioById('patch-tuesday')!
    expect(pt).toMatchObject({ app: '/patch-tuesday', landing: '/patch-tuesday', status: 'live', projects: false })
    expect(isListingOnly(pt)).toBe(true)
    expect(projectStudios().map((s) => s.id)).not.toContain('patch-tuesday')
    expect(storesData('patch-tuesday', { storeData: true })).toBe(false)
  })
})

describe('store data switch', () => {
  it('defaults by studio and lets the project choose', () => {
    expect(storesData('diagram', {})).toBe(true)
    expect(storesData('cloud-costs', {})).toBe(false)
    expect(storesData('cloud-costs', { storeData: true })).toBe(true)
    expect(storesData('diagram', { storeData: false })).toBe(false)
  })
  it('drops only the data keys when off', () => {
    const p = { id: 'p1', name: 'Bill review', settings: { currency: 'GBP' }, rows: [1, 2, 3], storeData: false }
    expect(persistable('cloud-costs', p, ['rows'])).toEqual({ id: 'p1', name: 'Bill review', settings: { currency: 'GBP' }, storeData: false })
    expect(persistable('cloud-costs', { ...p, storeData: true }, ['rows'])).toHaveProperty('rows')
    expect(p).toHaveProperty('rows')
  })
})

describe('project library across studios', () => {
  const e = (studio: StudioId, id: string, updatedAt: string): LibraryEntry => ({ studio, id, name: id, updatedAt, detail: '', href: `/x/${id}` })
  it('merges listers newest first and skips one that fails', async () => {
    const from = new Map<StudioId, Lister>([
      ['it-calendar', async () => [e('it-calendar', 'stack', '2026-12-10T00:00:00Z')]],
      ['cloud-costs', async () => { throw new Error('blocked') }],
      ['diagram', async () => [e('diagram', 'c4', '2026-12-12T00:00:00Z'), e('diagram', 'old', '2026-01-01T00:00:00Z')]],
    ])
    const all = await listAllProjects(from)
    expect(all.map((x) => x.id)).toEqual(['c4', 'stack', 'old'])
    expect(typesIn(all)).toEqual(['diagram', 'it-calendar'])
    expect(filterByType(all, 'it-calendar').map((x) => x.id)).toEqual(['stack'])
    expect(filterByType(all, 'all')).toHaveLength(3)
  })
})
