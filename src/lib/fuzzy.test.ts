import { describe, expect, it } from 'vitest'
import { editDistance, groupHits, prepare, queryTerms, searchIndex, type IndexItem } from './fuzzy'

const items: IndexItem[] = [
  { t: 'tool', n: 'CIDR & Subnet Planner', u: '/apps/cidr-subnet-planner', s: 'Plan Azure, AWS and on-prem subnets in seconds', k: 'Networking & DNS Cloud & FinOps', p: 1 },
  { t: 'tool', n: 'Certificate Decoder', u: '/apps/certificate-decoder', s: 'Read a PEM certificate chain', k: 'Security & Compliance' },
  { t: 'tool', n: 'Conditional Access Policy Planner', u: '/apps/ca-planner', s: 'Plan Entra ID Conditional Access policies', k: 'Microsoft 365 & Endpoint Security' },
  { t: 'walkthrough', n: 'DNS resolution, step by step', u: '/walkthroughs/dns-resolution', s: 'How a name becomes an address', k: 'Networking' },
  { t: 'article', n: 'What changed in Entra ID this month', u: '/articles/entra-news', s: 'Identity news', k: 'Identity' },
  { t: 'topic', n: 'Networking & DNS', u: '/topics/networking', k: 'topic' },
]
const P = prepare(items)
const titles = (q: string) => searchIndex(P, q).map((h) => h.item.n)

describe('fuzzy search', () => {
  it('bounds edit distance', () => {
    expect(editDistance('subnet', 'sbnet', 1)).toBe(1)
    expect(editDistance('subnet', 'planner', 1)).toBe(2)
  })
  it('ranks title matches first', () => {
    expect(titles('subnet')[0]).toBe('CIDR & Subnet Planner')
    expect(titles('planner').slice(0, 2).sort()).toEqual(['CIDR & Subnet Planner', 'Conditional Access Policy Planner'])
  })
  it('tolerates typos', () => {
    expect(titles('certifcate')[0]).toBe('Certificate Decoder')
    expect(titles('condtional acess')[0]).toBe('Conditional Access Policy Planner')
  })
  it('matches prefixes as you type', () => {
    expect(titles('cert')[0]).toBe('Certificate Decoder')
    expect(titles('subn')[0]).toBe('CIDR & Subnet Planner')
  })
  it('uses synonyms', () => {
    expect(titles('aad')).toContain('What changed in Entra ID this month')
    expect(titles('azure ad')).toContain('Conditional Access Policy Planner')
    expect(titles('ssl')[0]).toBe('Certificate Decoder')
    expect(queryTerms('azure ad')[0]).toContain('entra')
  })
  it('requires every word to match', () => {
    expect(titles('subnet decoder')).toEqual([])
    expect(titles('zzzz')).toEqual([])
  })
  it('groups by type, best group first, five per group', () => {
    const g = groupHits(searchIndex(P, 'dns'))
    expect(g[0].type).toBe('walkthrough')
    expect(g.map((x) => x.type)).toContain('topic')
    const many = prepare(Array.from({ length: 9 }, (_, i) => ({ t: 'tool' as const, n: `Tool ${i}`, u: `/apps/t${i}` })))
    expect(groupHits(searchIndex(many, 'tool'))[0].items).toHaveLength(5)
  })
})
