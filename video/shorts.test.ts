import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHEATSHEETS } from '../src/cheatsheets/catalogue'
import { relAllowed, type ArchiVersion } from '../src/notation/archimate'
import { FRAMEWORKS } from '../src/reference/pages'
import { TEMPLATES, projectFromTemplate } from '../src/studio/templates'
import { WALKTHROUGHS } from '../src/walkthroughs/catalogue'

type El = { id: string; type: string; name: string }
type Rel = { source: string; target: string; type: string }
type Focus = { at?: string; elements?: string[]; relations?: string[] }
type Line = { id: string; say: string; source: string[]; floor?: string; show?: Record<string, string>; hide?: Record<string, string>; draw?: Record<string, string>; focus?: 'square' | 'rounded' | Focus[] }
type Short = {
  slug: string; title: string[]; model: { version?: ArchiVersion; template?: string; elements?: El[]; relationships?: Rel[] }; skipRelations?: string[]
  floors: { id: string; label: string; slots: (string | null)[] }[]; lines: Line[]; endCard: { kicker: string; title: string[] }
  upload: { title: string; description: string; links: { label: string; path: string }[]; hashtags: string[]; tags: string[] }
}

const dir = join(__dirname, 'shorts')
const shorts = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(join(dir, f), 'utf8')) as Short] as const)

/** Is this a page of ours, or `studio:` and a template? Articles, guides and tools live in the database, so only their form is checked. */
function pageExists(s: string): boolean {
  const [, area, slug] = s.split('#')[0].split('/')
  if (s.startsWith('studio:')) return TEMPLATES.some((t) => t.id === s.slice(7))
  if (area === 'cheat-sheets') return !slug || CHEATSHEETS.some((c) => c.slug === slug && c.status === 'live')
  if (area === 'walkthroughs') return !slug || WALKTHROUGHS.some((w) => w.slug === slug && w.status !== 'planned')
  if (area === 'reference') return !slug || FRAMEWORKS.some((f) => f.id === slug)
  return ['articles', 'guides', 'apps'].includes(area) ? Boolean(slug) : ['diagram-studio', 'templates'].includes(area)
}
const cueWorks = (say: string, word: string) => { const [w, n] = word.split('#'); return say.toLowerCase().split(w.toLowerCase()).length - 1 >= Number(n ?? 1) }

describe.each(shorts)('Short: %s', (file, s) => {
  const t = s.model.template ? TEMPLATES.find((x) => x.id === s.model.template) : undefined
  const p = t ? projectFromTemplate(t) : undefined
  const extra = s.model.elements ?? []
  const els = new Map<string, El>([...(p?.elements ?? []), ...extra].map((e) => [e.id, e]))
  const placed = s.floors.flatMap((f) => f.slots).filter((x): x is string => x !== null)
  const rels = [...(p?.relationships ?? []), ...(s.model.relationships ?? [])].filter((r) => placed.includes(r.source) && placed.includes(r.target))
  const keys = rels.map((r) => `${r.source}>${r.target}`).filter((k) => !s.skipRelations?.includes(k))

  it('has a matching file name and the basics', () => {
    expect(s.slug).toBe(file)
    expect(s.title.length).toBeGreaterThan(0)
    expect(s.upload.title.length).toBeLessThanOrEqual(100)
    expect(s.lines.length).toBeGreaterThan(2)
    expect(s.floors.length).toBeLessThanOrEqual(4)
    for (const f of s.floors) expect(f.slots.length, f.id).toBeLessThanOrEqual(4)
  })
  it('names a page of ours for every line and link', () => {
    for (const l of s.lines) {
      expect(l.source.length, l.id).toBeGreaterThan(0)
      for (const x of l.source) expect(pageExists(x), `${l.id}: ${x}`).toBe(true)
    }
    for (const l of s.upload.links) expect(pageExists(l.path), l.path).toBe(true)
  })
  it('cues words that are spoken, for things that exist', () => {
    expect(new Set(s.lines.map((l) => l.id)).size).toBe(s.lines.length)
    for (const l of s.lines) {
      if (l.floor) expect(s.floors.map((f) => f.id), l.id).toContain(l.floor)
      for (const [id, w] of Object.entries({ ...l.show, ...l.hide })) { expect(placed, l.id).toContain(id); expect(cueWorks(l.say, w), `${l.id}: ${w}`).toBe(true) }
      for (const [k, w] of Object.entries(l.draw ?? {})) { expect(keys, l.id).toContain(k); expect(cueWorks(l.say, w), `${l.id}: ${w}`).toBe(true) }
      if (Array.isArray(l.focus)) for (const f of l.focus) {
        if (f.at) expect(cueWorks(l.say, f.at), `${l.id}: ${f.at}`).toBe(true)
        for (const e of f.elements ?? []) expect(placed, l.id).toContain(e)
        for (const r of f.relations ?? []) expect(keys, l.id).toContain(r)
      }
    }
  })
  it('shows every floor and element', () => {
    for (const id of placed) expect(els.has(id), id).toBe(true)
    const shown = s.lines.flatMap((l) => Object.keys(l.show ?? {}))
    expect(placed.filter((id) => !shown.includes(id))).toEqual([])
    expect(s.floors.map((f) => f.id).filter((id) => !s.lines.some((l) => l.floor === id))).toEqual([])
  })
  it('only draws relationships ArchiMate allows', () => {
    const plain = (id: string) => ['box', 'rounded-box'].includes(els.get(id)!.type)
    for (const r of rels) if (!plain(r.source) && !plain(r.target)) {
      expect(relAllowed(s.model.version ?? '3.2', r.type, els.get(r.source)!.type, els.get(r.target)!.type), `${r.source} ${r.type} ${r.target}`).toBe(true)
    }
  })
  it('uses no vendor shapes', () => {
    expect(t ? t.notation : 'archimate').toBe('archimate')
    expect(JSON.stringify(s)).not.toMatch(/orbus/i)
  })
})
