import { describe, expect, it } from 'vitest'
import { TOOLS } from '../seed/roadmap'
import { MCP_BACKLOG, MCP_BACKLOG_MAX, MCP_EXCLUDED } from './coverage'
import { MCP_SLUGS, MCP_TOOLS } from './tools'
import { DOCS_LANDINGS } from '../docstudio/landing'

describe('MCP coverage', () => {
  const live = TOOLS.filter((t) => t.status === 'live' || t.status === 'beta').map((t) => t.slug)
  it('accounts for every live or beta tool exactly once (new tools need an MCP entry or an exclusion reason)', () => {
    for (const slug of live) {
      const places = [MCP_SLUGS.has(slug), slug in MCP_EXCLUDED, MCP_BACKLOG.includes(slug)].filter(Boolean).length
      expect(places, `${slug}: add it to src/mcp/tools.ts, or to MCP_EXCLUDED with a reason`).toBe(1)
    }
  })
  it('only names real tools', () => {
    // Tool pages, plus Document Studio's module pages under /apps/.
    const all = new Set([...TOOLS.map((t) => t.slug), ...DOCS_LANDINGS.flatMap((l) => (l.slug ? [l.slug] : []))])
    for (const s of [...MCP_SLUGS, ...Object.keys(MCP_EXCLUDED), ...MCP_BACKLOG]) expect(all.has(s), s).toBe(true)
  })
  it('never grows the backlog', () => {
    expect(MCP_BACKLOG.length).toBeLessThanOrEqual(MCP_BACKLOG_MAX)
  })
  it('has unique snake_case tool names and descriptions', () => {
    const names = MCP_TOOLS.map((t) => t.name)
    expect(new Set(names).size).toBe(names.length)
    for (const t of MCP_TOOLS) {
      expect(t.name).toMatch(/^[a-z][a-z0-9_]{2,63}$/)
      expect(t.description.length, t.name).toBeGreaterThan(40)
    }
  })
})
