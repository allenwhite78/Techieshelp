import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * APP_PRINCIPLES 4.3: a tool that shows "last checked" also links its official sources (SOURCES, shown with
 * <SourceLinks />). Raised by the tool audit of 11 Dec 2026 (claude/tool-audit-2026-12-11.md).
 * SOURCES_BACKLOG lists the tools that had a date but no links then. It may only shrink: never add a tool to it.
 */
const SOURCES_BACKLOG = [
  'AiModel', 'AiPolicy', 'AiRoi', 'CertPath', 'Compliance', 'DataProduct',
  'DataQuality',
  'ObsCost',
  'RagPlanner', 'Synthetic',
]

const DIR = join(__dirname)
const files = readdirSync(DIR).filter((f) => /\.(ts|tsx)$/.test(f) && !f.includes('.test.'))
const byTool = new Map<string, string[]>()
for (const f of files) {
  const tool = f.split('.')[0]!
  byTool.set(tool, [...(byTool.get(tool) ?? []), readFileSync(join(DIR, f), 'utf8')])
}
const has = (tool: string, re: RegExp) => (byTool.get(tool) ?? []).some((src) => re.test(src))
const dated = [...byTool.keys()].filter((t) => has(t, /export const LAST_CHECKED\b/)).sort()

describe('official sources next to "last checked" (APP_PRINCIPLES 4.3)', () => {
  it('every dated tool exports SOURCES with https links, unless it is in the backlog', () => {
    const missing = dated.filter((t) => !SOURCES_BACKLOG.includes(t) && !has(t, /export const SOURCES\b[\s\S]*?url: '(https:\/\/[^']+)'/))
    expect(missing, 'Add export const SOURCES (label + https url) and render <SourceLinks sources={SOURCES} />').toEqual([])
  })
  it('every tool with SOURCES shows them on the page', () => {
    const unshown = dated.filter((t) => has(t, /export const SOURCES\b/) && !(byTool.get(t) ?? []).some((src) => /SOURCES/.test(src) && /<SourceLinks|SOURCES\.map\(/.test(src)))
    expect(unshown).toEqual([])
  })
  it('the backlog only shrinks: remove a tool from it once it has SOURCES', () => {
    const done = SOURCES_BACKLOG.filter((t) => has(t, /export const SOURCES\b/))
    const unknown = SOURCES_BACKLOG.filter((t) => !dated.includes(t))
    expect(done, 'These now have SOURCES: remove them from SOURCES_BACKLOG').toEqual([])
    expect(unknown, 'Not a dated tool: remove from SOURCES_BACKLOG').toEqual([])
    expect(SOURCES_BACKLOG.length).toBeLessThanOrEqual(10)
  })
})

describe('machine-readable sources (/data/tool-sources.json)', () => {
  const registry = readFileSync(join(DIR, 'registry.tsx'), 'utf8')
  const keyFor = new Map([...registry.matchAll(/'([a-z0-9-]+)':\s*dynamic\(\(\) => import\('\.\/([A-Za-z0-9]+)'\)\)/g)].map((m) => [m[2]!, m[1]!]))
  it('indexes every dated tool, under its registry key, with a date that parses', async () => {
    const { TOOL_SOURCES, isoMonth } = await import('./sources-index')
    for (const t of dated) {
      const key = keyFor.get(t)
      expect(key, `${t} isn't in registry.tsx`).toBeTruthy()
      expect(TOOL_SOURCES[key!], `${t} (${key}) is missing from src/apps/sources-index.ts`).toBeTruthy()
      expect(isoMonth(TOOL_SOURCES[key!]!.lastChecked), `${t}: "${TOOL_SOURCES[key!]!.lastChecked}"`).toMatch(/^\d{4}-\d{2}$/)
    }
    expect(Object.keys(TOOL_SOURCES).sort()).toEqual(dated.map((t) => keyFor.get(t)!).sort())
  })
  it('lists the sources of every tool that has them, so the weekly freshness check covers them', async () => {
    const { TOOL_SOURCES } = await import('./sources-index')
    const empty = dated.filter((t) => has(t, /export const SOURCES\b/) && !TOOL_SOURCES[keyFor.get(t)!]!.sources.length)
    expect(empty, 'Import SOURCES in src/apps/sources-index.ts').toEqual([])
  })
  it('reads month names', async () => {
    const { isoMonth } = await import('./sources-index')
    expect(isoMonth('December 2026')).toBe('2026-12')
    expect(isoMonth('Dec 2026')).toBe('2026-12')
    expect(isoMonth('sometime')).toBeNull()
  })
})
