import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseArticle } from './article-markdown'

const ref = {
  categories: [{ id: 7, slug: 'microsoft-365', name: 'Microsoft 365 & Endpoint' }, { id: 8, slug: 'security', name: 'Security & Compliance' }],
  tags: [{ id: 1, slug: 'identity', name: 'Identity' }, { id: 2, slug: 'powershell', name: 'PowerShell' }, { id: 3, slug: 'microsoft-365', name: 'Microsoft 365' }],
  apps: ['conditional-access-planner', 'powershell-admin-builder'],
}

describe('Markdown article import', () => {
  it('parses the Conditional Access article', () => {
    const a = parseArticle(readFileSync('content/articles/conditional-access-planning-automation.md', 'utf8'), ref)
    expect(a.slug).toBe('conditional-access-planning-automation')
    expect(a.body.startsWith('Most identity admins')).toBe(true)
    expect(a.body).toContain('](/apps/conditional-access-planner)')
    expect(a.body).not.toContain('https://techieshelp.com')
    expect(a.categoryIds).toEqual([7])
    expect(a.tagIds.sort()).toEqual([1, 2, 3])
    expect(a.metaTitle).toBe('Conditional Access Without the Lockout | Techies Help')
    expect(a.metaDescription.length).toBeLessThanOrEqual(155)
    expect(a.relatedApps).toEqual(['conditional-access-planner', 'powershell-admin-builder'])
    expect(a.featured).toBe(true)
    expect(a.warnings).toEqual([])
  })
  it('warns about unknown taxonomy and long meta, and needs a title', () => {
    const a = parseArticle('---\ntitle: X\nmeta_description: "' + 'a'.repeat(170) + '"\ncategory: Gardening\ntags: [Roses]\n---\nBody', ref)
    expect(a.slug).toBe('x')
    expect(a.warnings.join(' ')).toMatch(/170 characters[\s\S]*Gardening[\s\S]*Roses/)
    expect(() => parseArticle('no front matter', ref)).toThrow()
  })
})
