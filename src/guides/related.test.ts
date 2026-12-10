import { readdirSync } from 'fs'
import { join } from 'path'
import { describe, expect, it } from 'vitest'
import { GUIDE_SEEDS } from '../seed/guides'
import { TOOLS } from '../seed/roadmap'
import { WALKTHROUGHS } from '../walkthroughs/catalogue'
import { CHEATSHEETS } from '../cheatsheets/catalogue'
import { GUIDE_PLAN } from './catalogue'

/**
 * Every guide links to the rest of the site: tools, walkthroughs and articles fill its sidebar and "See how it
 * works" / "Related reading". Slugs and internal links must point at something that exists and is live.
 */
const tools = new Set(TOOLS.filter((t) => t.status === 'live' || t.status === 'beta').map((t) => t.slug))
const walks = new Set(WALKTHROUGHS.filter((w) => w.status !== 'planned').map((w) => w.slug))
const sheets = new Set(CHEATSHEETS.filter((c) => c.status === 'live').map((c) => c.slug))
const articles = new Set(readdirSync(join(__dirname, '../seed/articles')).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, '')))
const guides = new Set(GUIDE_PLAN.map((g) => g.slug))

const internal = (href: string): string | null => {
  const m = /^\/(apps|walkthroughs|cheat-sheets|articles|guides)\/([a-z0-9-]+)$/.exec(href)
  if (!m) return href.startsWith('/') ? `unrecognised internal link ${href}` : null
  const [, kind, slug] = m
  const set = { apps: tools, walkthroughs: walks, 'cheat-sheets': sheets, articles, guides }[kind as 'apps']
  return set.has(slug!) ? null : `${href} doesn't exist`
}

describe('guide related content', () => {
  for (const g of GUIDE_SEEDS) {
    it(`${g.slug} links to related tools, walkthroughs and articles that exist`, () => {
      const r = g.related
      expect(r.tools.length, 'at least 2 related tools').toBeGreaterThanOrEqual(2)
      expect(r.walkthroughs.length, 'at least 1 walkthrough').toBeGreaterThanOrEqual(1)
      expect(r.articles.length, 'at least 1 article').toBeGreaterThanOrEqual(1)
      const bad = [
        ...r.tools.filter((s) => !tools.has(s)).map((s) => `tool ${s}`),
        ...r.walkthroughs.filter((s) => !walks.has(s)).map((s) => `walkthrough ${s}`),
        ...r.articles.filter((s) => !articles.has(s)).map((s) => `article ${s}`),
        ...(r.cheatSheets ?? []).filter((s) => !sheets.has(s)).map((s) => `cheat sheet ${s}`),
        ...(r.guides ?? []).filter((s) => !guides.has(s) || s === g.slug).map((s) => `guide ${s}`),
        ...(g.nextSteps ?? []).map((n) => internal(n.href)).filter((x): x is string => !!x),
      ]
      expect(bad).toEqual([])
    })
  }
})
