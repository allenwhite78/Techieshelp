import { describe, expect, it } from 'vitest'
import { appLd, articleLd, collectionLd, faqAnchor, faqLd, howToLd, isoDuration, orgId, siteId, walkthroughLd } from './seo'
import type { App, Article } from '@/payload-types'

// One JSON-LD builder test per page type (SEO/AI standard §4).
const roundTrip = (o: unknown) => JSON.parse(JSON.stringify(o))

const app = {
  id: 1, name: 'CIDR & Subnet Planner', slug: 'cidr-subnet-planner', tagline: 'Plan subnets', summary: 'Plans subnets.', status: 'live',
  categories: [{ id: 1, slug: 'networking', name: 'Networking & DNS' }], features: [{ title: 'No overlaps', description: 'Packs subnets.' }],
  howTo: [{ step: 'Enter a range' }, { step: 'Copy the plan', detail: 'CSV or Terraform.' }],
  createdAt: '2026-11-01T00:00:00.000Z', updatedAt: '2026-12-07T09:00:00.000Z', contentUpdatedAt: '2026-11-20T00:00:00.000Z',
} as unknown as App

describe('JSON-LD builders', () => {
  it('tool: WebApplication with free offer, links into the site graph, and content date', () => {
    const ld = roundTrip(appLd(app))
    expect(ld['@type']).toBe('WebApplication')
    expect(ld.operatingSystem).toBe('Any (runs in your browser)')
    expect(ld.isAccessibleForFree).toBe(true)
    expect(ld.offers).toMatchObject({ price: '0', priceCurrency: 'GBP' })
    expect(ld.publisher['@id']).toBe(orgId)
    expect(ld.isPartOf['@id']).toBe(siteId)
    expect(ld.inLanguage).toBe('en-GB')
    expect(ld.dateModified).toBe('2026-11-20T00:00:00.000Z')
    expect(ld.applicationCategory).toBe('UtilitiesApplication')
  })
  it('tool: HowTo steps deep-link to #step-n', () => {
    const ld = roundTrip(howToLd(app))
    expect(ld.step[1]).toMatchObject({ '@type': 'HowToStep', position: 2, text: 'CSV or Terraform.' })
    expect(ld.step[0].url).toMatch(/\/apps\/cidr-subnet-planner#step-1$/)
  })
  it('article: TechArticle with content date and site links', () => {
    const a = { title: 'T', slug: 't', excerpt: 'E', publishedAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-12-07T00:00:00.000Z', contentUpdatedAt: '2026-02-01T00:00:00.000Z' } as unknown as Article
    const ld = roundTrip(articleLd(a))
    expect(ld['@type']).toBe('TechArticle')
    expect(ld.dateModified).toBe('2026-02-01T00:00:00.000Z')
    expect(ld.datePublished).toBe('2026-01-01T00:00:00.000Z')
    expect(ld.inLanguage).toBe('en-GB')
    expect(ld.isPartOf['@id']).toBe(siteId)
  })
  it('walkthrough: TechArticle + LearningResource with teaches, level and ISO duration', () => {
    const ld = roundTrip(walkthroughLd({ slug: 'dns-resolution', title: 'DNS', description: 'D', datePublished: 'a', dateModified: 'b', transcript: '1. x', teaches: ['DNS'], level: 'Beginner', timeRequiredMs: 85_000, topic: 'DNS resolution', category: 'Networking' }))
    expect(ld['@type']).toEqual(['TechArticle', 'LearningResource'])
    expect(ld.learningResourceType).toBe('Animated walkthrough')
    expect(ld.timeRequired).toBe('PT1M25S')
    expect(ld.articleBody).toBe('1. x')
    expect(ld).not.toHaveProperty('video')
  })
  it('index pages: CollectionPage with a positioned ItemList', () => {
    const ld = roundTrip(collectionLd({ path: '/apps', name: 'Tools', items: [{ name: 'A', path: '/apps/a' }, { name: 'B', path: '/apps/b' }] }))
    expect(ld['@type']).toBe('CollectionPage')
    expect(ld.mainEntity['@type']).toBe('ItemList')
    expect(ld.mainEntity.itemListElement[1]).toMatchObject({ position: 2, name: 'B' })
  })
  it('FAQPage: questions deep-link to stable anchors; none when empty', () => {
    const ld = roundTrip(faqLd([{ question: 'Does Kerberos send the password?', answer: 'No.' }], 'https://x/w'))
    expect(ld.mainEntity[0].url).toBe('https://x/w#faq-does-kerberos-send-the-password')
    expect(faqLd([])).toBeNull()
  })
  it('anchors and durations are deterministic', () => {
    expect(faqAnchor('What is the difference between recursive and iterative DNS queries?')).toBe('faq-what-is-the-difference-between-recursive-and-iterative-dns')
    expect(faqAnchor('Same?')).toBe(faqAnchor('Same?'))
    expect(isoDuration(60_000)).toBe('PT1M')
  })
})
