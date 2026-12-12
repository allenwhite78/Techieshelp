import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/site', () => ({ absoluteUrl: (p: string) => `https://techieshelp.com${p}` }))
const { indexXml, urlsetXml } = await import('./xml')

describe('sitemap XML', () => {
  it('lists each section in the index', () => {
    const x = indexXml(['tools', 'guides'])
    expect(x).toContain('<sitemapindex')
    expect(x).toContain('<loc>https://techieshelp.com/sitemaps/tools.xml</loc>')
    expect(x).toContain('<loc>https://techieshelp.com/sitemaps/guides.xml</loc>')
  })

  it('writes each URL once, escaped, with its dates', () => {
    const x = urlsetXml([
      { url: 'https://techieshelp.com/topics/dns', changeFrequency: 'weekly', priority: 0.7 },
      { url: 'https://techieshelp.com/topics/dns', changeFrequency: 'weekly', priority: 0.6 },
      { url: 'https://techieshelp.com/a?b=1&c=2', lastModified: new Date('2026-12-11T00:00:00Z') },
    ])
    expect(x.match(/<loc>https:\/\/techieshelp\.com\/topics\/dns<\/loc>/g)).toHaveLength(1)
    expect(x).toContain('a?b=1&amp;c=2')
    expect(x).toContain('<lastmod>2026-12-11T00:00:00.000Z</lastmod>')
  })
})
