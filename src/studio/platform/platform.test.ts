import { describe, expect, it } from 'vitest'
import { STUDIOS, liveStudios, nextStudio, showStudiosMenu, studioById, type StudioInfo } from './studios'
import { persistable, storesData } from './storeData'
import { filterByType, listAllProjects, typesIn, type LibraryEntry, type Lister } from './library'
import type { StudioId } from './studios'

describe('studio registry', () => {
  it('has unique ids and app paths under /studio, and says "Studios" never "Premium"', () => {
    expect(new Set(STUDIOS.map((s) => s.id)).size).toBe(STUDIOS.length)
    for (const s of STUDIOS) {
      expect(s.app.startsWith('/studio')).toBe(true)
      expect(`${s.name} ${s.tagline}`).not.toMatch(/premium/i)
    }
  })
  it('shows at most one studio as "In development"', () => {
    expect(STUDIOS.filter((s) => s.status === 'next').length).toBeLessThanOrEqual(1)
  })
  it('keeps the single Diagram Studio button until a second studio is live', () => {
    const one: StudioInfo[] = STUDIOS.map((s) => (s.id === 'it-calendar' ? { ...s, status: 'next' } : s))
    expect(liveStudios(one).map((s) => s.id)).toEqual(['diagram'])
    expect(showStudiosMenu(one)).toBe(false)
    expect(liveStudios().map((s) => s.id)).toEqual(['diagram', 'it-calendar'])
    expect(showStudiosMenu()).toBe(true)
    expect(nextStudio()).toBeUndefined()
  })
  it('keeps existing URLs: Diagram Studio at /studio and /diagram-studio', () => {
    expect(studioById('diagram')).toMatchObject({ app: '/studio', landing: '/diagram-studio' })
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
