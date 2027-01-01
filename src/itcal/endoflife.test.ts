import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { categoryOf, cycleLabel, importProduct, isMajor, parseProductFile, releaseLink } from './endoflife'
import { acceptPending, archiveSince, mergeImport, prSummary, tooManyDropped, type ImportedFile } from './review'

/** Pins the endoflife.date front-matter shape we rely on (a trimmed copy of products/windows-server.md). */
const FIXTURE = `---
title: Microsoft Windows Server
addedAt: 2020-01-07
category: os
tags: microsoft windows
permalink: /windows-server
versionCommand: winver
releasePolicyLink: https://learn.microsoft.com/lifecycle/products/?terms=Windows%20Server
releaseLabel: "Windows Server __RELEASE_CYCLE__"
eoasColumn: true
eoesColumn: Extended Security Updates

releases:
  - releaseCycle: "2025"
    releaseDate: 2024-11-01
    eoas: 2029-11-13
    eol: 2034-11-14
    link: https://learn.microsoft.com/windows/release-health/windows-server-release-info

  - releaseCycle: "2016"
    releaseDate: 2016-10-15
    eoas: 2022-01-11
    eol: 2027-01-12
    eoes: 2030-01-12

  - releaseCycle: "2008"
    releaseDate: 2008-02-27
    eoas: 2015-01-13
    eol: true
---

> Windows Server is ...
`
const OPTS = { since: '2025-01-01', gaSince: '2024-06-01', checkedOn: '2026-12-12', revision: 'abc1234' }

describe('endoflife.date import', () => {
  const p = parseProductFile('windows-server', FIXTURE)!
  it('reads the front matter', () => {
    expect(p).toMatchObject({ name: 'windows-server', title: 'Microsoft Windows Server', category: 'os', versionCommand: 'winver' })
    expect(p.releases).toHaveLength(3)
    expect(String(p.releases[0]!.eol)).toBe('2034-11-14')
  })
  it('turns dates into events, skipping booleans, old dates and duplicates', () => {
    const r = importProduct(p, OPTS)!
    expect(r.product).toMatchObject({ id: 'windows-server', vendor: 'Microsoft', category: 'windows-server', eolPage: 'https://endoflife.date/windows-server' })
    expect(r.product.cycles.map((c) => c.label)).toEqual(['2025', '2016'])
    expect(r.events.map((e) => `${e.id} ${e.date}`).sort()).toEqual([
      'windows-server/2016/end-of-support 2027-01-12',
      'windows-server/2016/esu-end 2030-01-12',
      'windows-server/2025/end-of-support 2034-11-14',
      'windows-server/2025/ga 2024-11-01',
      'windows-server/2025/mainstream-end 2029-11-13',
    ])
    const ga = r.events.find((e) => e.milestone === 'ga')!
    expect(ga).toMatchObject({ kind: 'arrives', certainty: 'confirmed', vendorSource: 'https://learn.microsoft.com/windows/release-health/windows-server-release-info', source: 'https://endoflife.date/windows-server', lastChecked: '2026-12-12' })
  })
  it('ignores files without front matter and skips consumer devices', () => {
    expect(parseProductFile('x', 'no front matter')).toBeUndefined()
    expect(importProduct({ ...p, category: 'device' }, OPTS)).toBeUndefined()
  })
  it('places products in our categories', () => {
    expect(categoryOf({ name: 'ubuntu', title: 'Ubuntu', category: 'os', tags: 'linux-distribution' })).toBe('linux')
    expect(categoryOf({ name: 'aws-lambda', title: 'AWS Lambda', category: 'service', tags: 'amazon' })).toBe('aws')
    expect(categoryOf({ name: 'postgresql', title: 'PostgreSQL', category: 'database' })).toBe('databases')
    expect(categoryOf({ name: 'msexchange', title: 'Microsoft Exchange', category: 'server-app', tags: 'microsoft' })).toBe('email')
    expect(categoryOf({ name: 'kubernetes', title: 'Kubernetes', category: 'server-app', tags: 'cncf' })).toBe('containers')
  })
  it('keeps GA dates for major versions only', () => {
    expect(['2025', '24.04', '9', '9.0', '2025.1'].every(isMajor)).toBe(true)
    expect(['9.3', '18.13', '1.29'].some(isMajor)).toBe(false)
  })
  it('cleans cycle labels', () => {
    expect(cycleLabel({ ...p, releaseLabel: "__RELEASE_CYCLE__ '__CODENAME__'" }, { releaseCycle: '15.0' })).toBe('15.0')
    expect(cycleLabel(p, { releaseCycle: '2022', releaseLabel: 'Microsoft Windows Server 2022' })).toBe('2022')
    expect(cycleLabel({ ...p, releaseLabel: '__RELEASE_CYCLE__{%if r.codename %} ({{r.codename}}){%endif%}' }, { releaseCycle: '7.0' })).toBe('7.0')
  })
  it('fills in the placeholders in vendor links, and drops a link it can’t fill', () => {
    const link = (l: string, latest?: string) => releaseLink({ releaseCycle: '9.6', latest, link: l })
    expect(link('https://example.com/v__LATEST__', '9.6.0')).toBe('https://example.com/v9.6.0')
    expect(link("https://example.com/x-{{'__LATEST__'|replace:'.','-'}}.html", '9.6.0')).toBe('https://example.com/x-9-6-0.html')
    expect(link("https://example.com/x-0{{'__LATEST__'|split:'.'|last}}", '9.6.4')).toBe('https://example.com/x-04')
    expect(link('https://example.com/__LATEST__')).toBeUndefined()
    expect(link('https://example.com/__CODENAME__/x', '1')).toBeUndefined()
  })
  it('publishes no template code or unfilled placeholders', () => {
    const file = readFileSync('src/itcal/data/endoflife.json', 'utf8')
    const data = JSON.parse(file) as ImportedFile
    const bad = /\{\{|\{%|__[A-Z_]+__/
    expect(data.products.flatMap((x) => x.cycles.map((c) => c.label)).filter((l) => bad.test(l))).toEqual([])
    expect(data.events.map((e) => e.vendorSource ?? '').filter((l) => bad.test(l))).toEqual([])
  })
})

describe('review gate', () => {
  const ev = (id: string, date: string) => ({ id, product: 'p', vendor: 'V', category: 'linux' as const, kind: 'ends' as const, milestone: 'end-of-support' as const, date, precision: 'day' as const, certainty: 'confirmed' as const, source: 'https://endoflife.date/p', lastChecked: '2026-12-01', origin: { type: 'imported' as const, feed: 'endoflife.date' as const } })
  const base = (events: ReturnType<typeof ev>[], pending: ImportedFile['pending'] = []): ImportedFile => ({ schema: 1, feed: 'endoflife.date', importedAt: '2026-12-01T00:00:00Z', since: '2025-01-01', products: [{ id: 'p', name: 'P', vendor: 'V', category: 'linux', cycles: [] }], events, pending })
  const fresh = (events: ReturnType<typeof ev>[]) => ({ schema: 1, feed: 'endoflife.date' as const, importedAt: '2026-12-12T03:00:00Z', since: '2025-01-01', products: [{ id: 'p', name: 'P', vendor: 'V', category: 'linux' as const, cycles: [] }], events })

  it('publishes additions, holds changed and removed dates for review, drops aged-out ones', () => {
    const published = base([ev('p/1/eol', '2027-01-01'), ev('p/2/eol', '2027-06-01'), ev('p/old/eol', '2024-06-01'), ev('p/3/eol', '2028-01-01')])
    const m = mergeImport(published, fresh([ev('p/1/eol', '2027-01-01'), ev('p/2/eol', '2027-09-01'), ev('p/4/eol', '2029-01-01')]))
    const byId = Object.fromEntries(m.file.events.map((e) => [e.id, e.date]))
    expect(byId).toEqual({ 'p/1/eol': '2027-01-01', 'p/2/eol': '2027-06-01', 'p/3/eol': '2028-01-01', 'p/4/eol': '2029-01-01' })
    expect(m.added.map((e) => e.id)).toEqual(['p/4/eol'])
    expect(m.file.pending).toEqual([
      { type: 'changed', id: 'p/2/eol', from: '2027-06-01', to: '2027-09-01', seen: '2026-12-12' },
      { type: 'removed', id: 'p/3/eol', from: '2028-01-01', seen: '2026-12-12' },
    ])
    expect(prSummary(m)).toContain('`p/2/eol`: 2027-06-01 → 2027-09-01')
  })
  it('doesn’t re-raise a change already waiting, and accepting applies it with a changelog line', () => {
    const published = base([ev('p/2/eol', '2027-06-01')], [{ type: 'changed', id: 'p/2/eol', from: '2027-06-01', to: '2027-09-01', seen: '2026-12-10' }])
    const m = mergeImport(published, fresh([ev('p/2/eol', '2027-09-01')]))
    expect(m.newPending).toEqual([])
    expect(m.file.pending[0]!.seen).toBe('2026-12-10')
    const a = acceptPending(m.file, 'p/2/eol', '2026-12-13', 'Vendor page confirms')
    expect(a.file.events[0]!.date).toBe('2027-09-01')
    expect(a.file.pending).toEqual([])
    expect(a.entry).toEqual({ id: 'p/2/eol', from: '2027-06-01', to: '2027-09-01', accepted: '2026-12-13', note: 'Vendor page confirms' })
  })
  it('keeps dates for at least two full years, and never drops a whole year in one night', () => {
    expect(archiveSince(new Date('2026-12-31T03:00:00Z'))).toBe('2025-01-01')
    expect(archiveSince(new Date('2027-01-01T03:00:00Z'))).toBe('2025-01-01')
    expect(archiveSince(new Date('2028-01-31T03:00:00Z'))).toBe('2025-01-01')
    expect(archiveSince(new Date('2028-02-01T03:00:00Z'))).toBe('2025-02-01')
  })
  it('drops year-old releases without review', () => {
    const ga = { ...ev('p/1/ga', '2025-12-20'), milestone: 'ga' as const }
    const m = mergeImport(base([ga as never, ev('p/1/eol', '2028-01-01')]), fresh([ev('p/1/eol', '2028-01-01')]), '2026-01-01')
    expect(m.agedOut.map((e) => e.id)).toEqual(['p/1/ga'])
    expect(m.file.pending).toEqual([])
  })
  it('refuses an import that drops more than a tenth of the dates', () => {
    const keep = Array.from({ length: 9 }, (_, i) => ev(`p/${i}/eol`, '2028-01-01'))
    const one = base([...keep, ev('p/old/eol', '2024-06-01')])
    expect(tooManyDropped(one, mergeImport(one, fresh(keep)))).toBeUndefined()
    const two = base([...keep, ev('p/old/eol', '2024-06-01'), ev('p/older/eol', '2024-05-01')])
    expect(tooManyDropped(two, mergeImport(two, fresh(keep)))).toMatch(/drop 2 of 11/)
    expect(tooManyDropped(undefined, mergeImport(undefined, fresh(keep)))).toBeUndefined()
  })
})
