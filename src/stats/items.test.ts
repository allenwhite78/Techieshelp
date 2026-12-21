import { describe, expect, it } from 'vitest'
import { itemDays, itemFromPath } from './items'

describe('site stats to item stats', () => {
  it('maps item pages to item types and slugs, and nothing else', () => {
    expect(itemFromPath('/apps/subnet-calculator')).toEqual({ type: 'app', slug: 'subnet-calculator' })
    expect(itemFromPath('/guides/configure-dkim')).toEqual({ type: 'guide', slug: 'configure-dkim' })
    expect(itemFromPath('/patch-tuesday/2026-12')).toEqual({ type: 'patch-release', slug: '2026-12' })
    expect(itemFromPath('/cheat-sheets/kql')).toEqual({ type: 'cheat-sheet', slug: 'kql' })
    for (const p of ['/', '/apps', '/apps/x/y', '/studio/documents', '/end-of-support/vcenter', '/(other)']) expect(itemFromPath(p), p).toBeNull()
  })
  it('adds up views, uses and completions per item per day', () => {
    const rows = itemDays(
      [{ day: '2026-12-21', path: '/apps/cidr', views: 10 }, { day: '2026-12-21', path: '/guides/dkim', views: 4 }, { day: '2026-12-21', path: '/', views: 50 }],
      [{ day: '2026-12-21', path: '/apps/cidr', event: 'app_use', count: 6 }, { day: '2026-12-21', path: '/apps/cidr', event: 'share', count: 2 }, { day: '2026-12-21', path: '/guides/dkim', event: 'guide_complete', count: 1 }, { day: '2026-12-20', path: '/templates/raci', event: 'template_download', count: 3 }],
    )
    expect(rows).toEqual([
      { type: 'app', slug: 'cidr', day: '2026-12-21', views: 10, uses: 6, completions: 0 },
      { type: 'guide', slug: 'dkim', day: '2026-12-21', views: 4, uses: 0, completions: 1 },
      { type: 'template', slug: 'raci', day: '2026-12-20', views: 0, uses: 3, completions: 0 },
    ])
  })
})
