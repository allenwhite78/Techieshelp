import { describe, expect, it } from 'vitest'
import { contentHashOf, stampContentDate } from './contentDate'

const run = (data: Record<string, unknown>, originalDoc?: Record<string, unknown>, context?: Record<string, unknown>) =>
  stampContentDate({ data, originalDoc, operation: originalDoc ? 'update' : 'create', context: context ?? {} } as never) as Record<string, unknown>

describe('contentUpdatedAt', () => {
  it('ignores array row ids, bookkeeping fields and key order', () => {
    expect(contentHashOf({ a: 1, list: [{ id: 'x', t: 'a' }], updatedAt: '1' })).toBe(contentHashOf({ list: [{ id: 'y', t: 'a' }], a: 1, updatedAt: '2' }))
    expect(contentHashOf({ a: 1 })).not.toBe(contentHashOf({ a: 2 }))
  })
  it('stamps new documents', () => {
    expect(run({ title: 'x' }).contentUpdatedAt).toBeTruthy()
  })
  it('keeps the backfilled date on the first save after the migration', () => {
    const out = run({ title: 'x' }, { title: 'x', contentUpdatedAt: '2026-01-01T00:00:00.000Z', contentHash: null })
    expect(out.contentUpdatedAt).toBe('2026-01-01T00:00:00.000Z')
    expect(out.contentHash).toBe(contentHashOf({ title: 'x' }))
  })
  it('does not move the date on a no-op save (e.g. a sync)', () => {
    const doc = { title: 'x', contentUpdatedAt: '2026-01-01T00:00:00.000Z', contentHash: contentHashOf({ title: 'x' }) }
    // The hook leaves the field out, so Payload keeps the stored date.
    expect(run({ title: 'x' }, doc).contentUpdatedAt ?? doc.contentUpdatedAt).toBe('2026-01-01T00:00:00.000Z')
  })
  it('moves the date when content changes', () => {
    const doc = { title: 'x', contentUpdatedAt: '2026-01-01T00:00:00.000Z', contentHash: contentHashOf({ title: 'x' }) }
    expect(run({ title: 'y' }, doc).contentUpdatedAt).not.toBe('2026-01-01T00:00:00.000Z')
  })
  it('hashes a real document by its content, not just its id (the pre-11 Dec bug)', () => {
    const doc = { id: 7, slug: 'g', title: 'T', createdAt: '2026-01-01', costNote: 'a', related: { id: 3, slug: 'x', title: 'X', createdAt: '2026-01-01' } }
    expect(contentHashOf(doc)).not.toBe(contentHashOf({ ...doc, costNote: 'b' }))
    // Populated relationships below the top level still reduce to their id.
    expect(contentHashOf(doc)).toBe(contentHashOf({ ...doc, related: { id: 3, slug: 'x', title: 'Renamed', createdAt: '2026-01-01' } }))
    expect(contentHashOf(doc).startsWith('v2:')).toBe(true)
  })
  it('keeps the date on the first save after the v2 hash, unless the caller says content changed', () => {
    const doc = { title: 'x', contentUpdatedAt: '2026-01-01T00:00:00.000Z', contentHash: 'abc123-old-style' }
    expect(run({ title: 'x' }, doc).contentUpdatedAt).toBe('2026-01-01T00:00:00.000Z')
    expect(run({ title: 'y' }, doc, { contentChanged: true }).contentUpdatedAt).not.toBe('2026-01-01T00:00:00.000Z')
    expect(String(run({ title: 'x' }, doc).contentHash).startsWith('v2:')).toBe(true)
  })
  it('keeps the date but records the new hash when the caller marks a re-filing (keepContentDate)', () => {
    const doc = { title: 'x', category: 'endpoint', contentUpdatedAt: '2026-01-01T00:00:00.000Z', contentHash: contentHashOf({ title: 'x', category: 'endpoint' }) }
    const out = run({ category: 'windows' }, doc, { keepContentDate: true })
    expect(out.contentUpdatedAt).toBe('2026-01-01T00:00:00.000Z')
    expect(out.contentHash).toBe(contentHashOf({ title: 'x', category: 'windows' }))
  })
})
