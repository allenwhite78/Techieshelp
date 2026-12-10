import { describe, expect, it } from 'vitest'
import { AUDIENCE_VALUES } from './audiences'
import { ROLES, roleBySlug, roleHref } from './roles'
import { ROLE_LINKS } from './nav'

describe('role hubs', () => {
  it('cover every audience once, with the handoff’s slugs', () => {
    expect(ROLES.map((r) => r.audience).sort()).toEqual([...AUDIENCE_VALUES].sort())
    expect(ROLES.map((r) => r.slug)).toEqual(['architects', 'administrators', 'engineers', 'security', 'developers', 'managers'])
    expect(roleBySlug('security')?.audience).toBe('security')
    expect(roleHref('manager')).toBe('/for/managers')
  })
  it('meet the SEO standard', () => {
    for (const r of ROLES) {
      expect(r.description.length, r.slug).toBeGreaterThanOrEqual(140)
      expect(r.description.length, r.slug).toBeLessThanOrEqual(160)
      expect(r.inShort.length, r.slug).toBeGreaterThanOrEqual(120)
      expect(r.inShort.length, r.slug).toBeLessThanOrEqual(400)
      expect(r.title.length, r.slug).toBeLessThanOrEqual(60)
    }
  })
  it('the Tools menu links to the hubs', () => expect(ROLE_LINKS.map((l) => l.href)).toEqual(ROLES.map((r) => `/for/${r.slug}`)))
})
