import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { aboutMarkdown, aboutTool, withAbout, type About } from './index'
import { TOOL_STANDARDS } from '../standards-index'
import history from './about.generated.json'
import { plainTitle } from '../../../scripts/about/titles.mjs'

const none: About = { standards: [], changes: [] }

describe('About panel data', () => {
  it('has a release date for the tools and studios, and never a made-up review date', () => {
    expect(aboutTool('cidr-planner').released).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(aboutTool('studio:diagram').released).toMatch(/^2026-/)
    expect(aboutTool('regex-tester').reviewed).toBeUndefined()
    expect(aboutTool('data-contract-generator').reviewed).toMatch(/2026/)
    expect(aboutTool('no-such-tool')).toEqual({ ...none, released: undefined, reviewed: undefined, tested: undefined, historyUrl: undefined })
    expect(aboutTool(null).released).toBeUndefined()
  })
  it('links to the history only while the repository is public', () => {
    expect(aboutTool('cidr-planner', new Date('2026-12-31T12:00:00Z')).historyUrl).toContain('/commits/main/src/apps/CidrPlanner.tsx')
    expect(aboutTool('cidr-planner', new Date('2027-01-01T00:00:00Z')).historyUrl).toBeUndefined()
  })
  it('only lists standards for real tools and studios', () => {
    for (const k of Object.keys(TOOL_STANDARDS)) expect(k in history, k).toBe(true)
  })
  it('shows at most three changes, newest first, with no PR numbers or internal codes', () => {
    for (const [k, h] of Object.entries(history as Record<string, { changes: { date: string; text: string }[] }>)) {
      expect(h.changes.length, k).toBeLessThanOrEqual(3)
      expect([...h.changes].sort((a, b) => b.date.localeCompare(a.date)).map((c) => c.date), k).toEqual(h.changes.map((c) => c.date))
      for (const c of h.changes) expect(c.text, k).not.toMatch(/#\d+|\bbatch\b|\b[A-Z]{1,2}\d[ab]?:|Chalk|\bmcp batch\b/i)
    }
  })
})

describe('change titles', () => {
  it('leaves out chores and content', () => {
    for (const t of ['CI: reload once on the known hydration flake (#274)', '[Guides] Batch D: EKS (#362)', 'MCP batch 4: document builders (#384)', 'IT Calendar: nightly endoflife.date import (#332)', 'Merge pull request #46 from x', 'Bump sharp (#1)', '2026-12-06 Wave 7 batch 5: PSTI']) expect(plainTitle(t), t).toBeNull()
  })
  it('drops PR numbers and planning codes', () => {
    expect(plainTitle('Cloud Cost Explorer C6: OCI cost reports (#318)')).toBe('OCI cost reports')
    expect(plainTitle('Home Assistant YAML Generator: configuration blocks and packages (H5b) (#305)')).toBe('Configuration blocks and packages')
  })
})

describe('Markdown twin', () => {
  it('has the same rows, and hides those without data', () => {
    expect(aboutMarkdown(none)).toBe('')
    const md = aboutMarkdown({ released: '2026-12-06', standards: ['CVSS v4.0'], tested: '2026-12-22', changes: [{ date: '2026-12-20', text: 'Clearer tables' }] })
    expect(md).toBe('## About this tool\n- **Released:** December 2026\n- **Standards and versions:** CVSS v4.0\n- **Tested:** Checked by automated tests on every change. Last passed: 22 December 2026.\n- **Recent changes:**\n  - 20 December 2026: Clearer tables')
  })
  it('goes above the footer on studio pages', () => {
    expect(withAbout('# X\n\n---\n\nUpdated', 'studio:documents')).toMatch(/^# X\n\n## About this studio\n[\s\S]+\n---\n\nUpdated$/)
  })
})

it('has no row for limitations (Chalks, 22 Dec 2026)', () => {
  expect(readFileSync(`${__dirname}/AboutPanel.tsx`, 'utf8').match(/<dt>[^<]*<\/dt>/g)).toEqual(['<dt>Released</dt>', '<dt>Last reviewed</dt>', '<dt>Standards and versions</dt>', '<dt>Tested</dt>', '<dt>Recent changes</dt>', '<dt>Something wrong?</dt>'])
})
