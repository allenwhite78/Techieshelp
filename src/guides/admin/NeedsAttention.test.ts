import { describe, expect, it } from 'vitest'
import { taskHref } from './NeedsAttention'

describe('taskHref (dashboard widget links)', () => {
  const base = { id: 9, createdAt: '2026-12-12' }
  it('opens the guide for guide tasks, at the steps when a step is named', () => {
    expect(taskHref({ ...base, guide: 4, step: 'rotate' })).toBe('/admin/collections/guides/4#field-steps')
    expect(taskHref({ ...base, guide: { id: 5 } })).toBe('/admin/collections/guides/5')
  })
  it('opens the item’s collection filtered to its slug for other content', () => {
    expect(taskHref({ ...base, itemType: 'cheat-sheet', itemId: 'dns-record-types' })).toBe('/admin/collections/cheat-sheets?where[slug][equals]=dns-record-types')
    expect(taskHref({ ...base, itemType: 'app', itemId: 'cidr-subnet-planner' })).toBe('/admin/collections/apps?where[slug][equals]=cidr-subnet-planner')
  })
  it('falls back to the task itself', () => {
    expect(taskHref({ ...base, itemType: 'reference', itemId: 'c4' })).toBe('/admin/collections/improvement-tasks/9')
  })
})
