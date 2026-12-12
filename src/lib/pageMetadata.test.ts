import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Every public page sets its own metadata (Search Console week 1, B.2). A page without it silently inherits the
 * root layout's title, description and canonical, so search engines see it as a copy of the home page.
 */
const root = join(__dirname, '../app/(frontend)')
const pages: string[] = []
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else if (name === 'page.tsx') pages.push(p)
  }
}
walk(root)

describe('frontend page metadata', () => {
  it('finds the pages', () => {
    expect(pages.length).toBeGreaterThan(30)
  })

  it('every page.tsx exports metadata or generateMetadata', () => {
    const missing = pages.filter((p) => !/export\s+(const\s+metadata\b|(async\s+)?function\s+generateMetadata\b|const\s+generateMetadata\b|\{[^}]*\bgenerateMetadata\b)/.test(readFileSync(p, 'utf8')))
    expect(missing.map((p) => relative(root, p))).toEqual([])
  })
})
