import { describe, expect, it } from 'vitest'
import { announcementActive, announcementId, DEFAULT_NAV, isVisible, mergeNav, patchAnnouncement, visibleLinks, type NavData } from './nav'

const empty = (): NavData['counts'] => ({ apps: 0, walkthroughs: 0, reference: 0, cheatSheets: 0, articles: 0, topics: 0, guides: 0, templates: 0, templatesWord: 0, templatesPowerpoint: 0, patchTuesday: 0, toolkit: 0, legalTerms: 0, legalAccessibility: 0, legalSecurity: 0, legalLicences: 0 })

describe('auto-hide', () => {
  it('hides a link until its section has a published item', () => {
    const data = { counts: empty(), liveTools: [] }
    expect(isVisible({ label: 'Templates', href: '/templates', source: 'templates' }, data)).toBe(false)
    data.counts.templates = 1
    expect(isVisible({ label: 'Templates', href: '/templates', source: 'templates' }, data)).toBe(true)
  })
  it('shows always-show links and links with no source', () => {
    const data = { counts: empty(), liveTools: [] }
    expect(isVisible({ label: 'Guides', href: '/guides', source: 'guides', alwaysShow: true }, data)).toBe(true)
    expect(isVisible({ label: 'About', href: '/about' }, data)).toBe(true)
  })
  it('hides featured tools until they are live, even when always-show', () => {
    expect(isVisible({ label: 'Domain Health Check', href: '/apps/domain-health-check', requiresTool: 'domain-health-check', alwaysShow: true }, { counts: empty(), liveTools: [] })).toBe(false)
    expect(isVisible({ label: 'Domain Health Check', href: '/apps/domain-health-check', requiresTool: 'domain-health-check' }, { counts: empty(), liveTools: ['domain-health-check'] })).toBe(true)
  })
  it('hides footer links with nothing published (Diagram Studio always has a page)', () => {
    const counts = empty()
    const explore = DEFAULT_NAV.footer[0].links
    expect(visibleLinks(explore, { counts, liveTools: [] }).map((l) => l.label)).toEqual(['Diagram Studio'])
    counts.apps = 3
    expect(visibleLinks(explore, { counts, liveTools: [] }).map((l) => l.label)).toEqual(['Tools', 'Diagram Studio', 'AI assistants (MCP)'])
  })
})

describe('mergeNav', () => {
  it('moves Diagram Studio off the generator in lists and button targets saved before the landing page', () => {
    const old = '/apps/architecture-diagram-generator'
    const m = mergeNav({
      studioHref: old,
      featured: [{ label: 'Diagram Studio', href: old, requiresTool: 'architecture-diagram-generator' }, { label: 'Generator', href: old }],
      footer: [{ heading: 'Explore', links: [{ label: 'Diagram Studio', href: old }] }],
    })
    expect(m.studioHref).toBe('/studio')
    expect(m.featured.map((l) => l.href)).toEqual(['/diagram-studio', old])
    expect(m.featured[0]!.requiresTool).toBeUndefined()
    expect(m.footer[0]!.links[0]!.href).toBe('/diagram-studio')
    expect(mergeNav({ studioHref: '/diagram-studio' }).studioHref).toBe('/diagram-studio')
  })
  it('falls back to the defaults for anything left empty', () => {
    const n = mergeNav({ labels: { tools: '  ' }, featured: [], footer: null })
    expect(n.labels.tools).toBe('Tools')
    expect(n.featured).toEqual(DEFAULT_NAV.featured)
    expect(n.footer).toHaveLength(4)
  })
  it('uses edited values', () => {
    expect(mergeNav({ labels: { learn: 'Learn it' }, learn: [{ label: 'X', href: '/x' }] }).learn).toEqual([{ label: 'X', href: '/x' }])
  })
})

describe('Patch Tuesday announcement', () => {
  it('leads with exploited zero-days', () => {
    expect(patchAnnouncement('December 2026', { total: 72, critical: 5, exploited: 3 })).toBe('December 2026 Patch Tuesday: 3 exploited zero-days. See what to patch first →')
    expect(patchAnnouncement('December 2026', { total: 72, critical: 5, exploited: 1 })).toBe('December 2026 Patch Tuesday: 1 exploited zero-day. See what to patch first →')
  })
  it('falls back to fixes and critical counts', () => {
    expect(patchAnnouncement('January 2027', { total: 72, critical: 5, exploited: 0 })).toBe('January 2027 Patch Tuesday: 72 fixes, 5 critical. See what to patch first →')
  })
  it('expires', () => {
    const s = { announcementEnabled: true, announcementText: 'Hi', announcementExpiresAt: '2026-12-01T00:00:00Z' }
    expect(announcementActive(s, Date.parse('2026-11-30T00:00:00Z'))).toBe(true)
    expect(announcementActive(s, Date.parse('2026-12-02T00:00:00Z'))).toBe(false)
    expect(announcementActive({ announcementEnabled: true, announcementText: 'Hi' })).toBe(true)
    expect(announcementActive({ announcementEnabled: false, announcementText: 'Hi' })).toBe(false)
  })
  it('gives each announcement its own dismiss id', () => {
    expect(announcementId('a', '/x')).toBe(announcementId('a', '/x'))
    expect(announcementId('a', '/x')).not.toBe(announcementId('b', '/x'))
  })
})

import { buildFooter, buildMenus } from './nav'
describe('buildMenus', () => {
  const data = (over: Partial<NavData['counts']> = {}): NavData => ({
    counts: { ...empty(), walkthroughs: 30, reference: 3, ...over },
    liveTools: ['architecture-diagram-generator'],
    categories: [{ slug: 'networking', name: 'Networking & DNS', count: 27 }],
    walkthroughCategories: [{ key: 'networking', label: 'Networking', count: 30 }],
    latestPatch: null,
  })
  it('drops menus and sections with nothing published', () => {
    expect(buildMenus(DEFAULT_NAV, data()).map((m) => m.key)).toEqual(['learn'])
    const m = buildMenus(DEFAULT_NAV, { ...data({ apps: 5, templates: 2 }), templateCategories: [{ key: 'architecture', label: 'Architecture', count: 2 }] })
    expect(m.map((x) => x.key)).toEqual(['tools', 'learn', 'guides'])
    const guides = m.find((x) => x.key === 'guides')!
    expect(guides.columns.map((c) => c.heading)).toEqual(['Templates'])
    expect(guides.columns[0].links.map((l) => [l.label, l.href])).toEqual([['Architecture', '/templates?category=architecture']])
  })
  it('only features live tools', () => {
    const tools = buildMenus(DEFAULT_NAV, data({ apps: 5 })).find((x) => x.key === 'tools')!
    expect(tools.columns.find((c) => c.heading === 'Featured')!.links.map((l) => l.label)).toEqual(['Diagram Studio'])
  })
  it('builds the footer without empty columns', () => {
    const f = buildFooter(DEFAULT_NAV, data())
    expect(f.map((c) => c.heading)).toEqual(['Explore', 'Learn', 'Techies Help', 'Follow'])
    expect(f[0].links.map((l) => l.label)).toEqual(['Diagram Studio', 'Walkthroughs'])
  })
})

describe('Read menu', () => {
  const base = (over: Partial<NavData['counts']> = {}): NavData => ({
    counts: { ...empty(), walkthroughs: 3, ...over },
    liveTools: [],
    categories: [],
    walkthroughCategories: [],
    latestPatch: { slug: '2026-dec', label: 'December 2026' },
    articleTopics: [{ slug: 'networking', name: 'Networking & DNS', count: 12 }],
    latestArticles: [{ slug: 'subnets', title: 'Subnet planning' }],
  })
  it('holds articles and Patch Tuesday, between Learn and Guides', () => {
    const m = buildMenus(DEFAULT_NAV, base({ articles: 40, templates: 1 }))
    expect(m.map((x) => x.key)).toEqual(['learn', 'read', 'guides'])
    const read = m.find((x) => x.key === 'read')!
    expect(read.columns.map((c) => c.heading)).toEqual(['Articles by topic', 'Latest', 'Patch Tuesday'])
    expect(read.columns[0].more?.label).toBe('All 40 articles')
    expect(m.find((x) => x.key === 'guides')!.columns.map((c) => c.heading)).not.toContain('Patch Tuesday')
  })
  it('drops Articles from a saved Learn list', () => {
    expect(mergeNav({ learn: [{ label: 'Articles', href: '/articles' }, { label: 'Topics', href: '/topics' }] }).learn.map((l) => l.href)).toEqual(['/topics'])
  })
})


describe('legal page footer links', () => {
  it('show Terms, Accessibility, Security and Licences only once each page is published; Privacy always', () => {
    const col = DEFAULT_NAV.footer.find((c) => c.heading === 'Techies Help')!
    const labels = (counts: Partial<NavData['counts']>) => visibleLinks(col.links, { counts: { ...empty(), ...counts }, liveTools: [] }).map((l) => l.label)
    expect(labels({})).toEqual(['Roadmap', 'Vision', 'About', 'Advertise', 'Privacy & cookies'])
    expect(labels({ legalTerms: 1, legalSecurity: 1 })).toEqual(['Roadmap', 'Vision', 'About', 'Advertise', 'Terms', 'Privacy & cookies', 'Security'])
  })
})
