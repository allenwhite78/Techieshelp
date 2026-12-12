import { describe, expect, it } from 'vitest'
import { artLayout } from './ArticleArt'

describe('artLayout', () => {
  it('is stable for a slug and differs between slugs', () => {
    expect(artLayout('kerberos-explained')).toEqual(artLayout('kerberos-explained'))
    expect(artLayout('kerberos-explained')).not.toEqual(artLayout('dns-ttl-explained'))
  })
  it('keeps 6–8 nodes inside the frame and clear of the icon tile, all linked', () => {
    for (const slug of ['a', 'subnet-planning', 'why-is-https-slow', 'x'.repeat(40), 'raid-zfs']) {
      const { nodes, edges } = artLayout(slug)
      expect(nodes.length).toBeGreaterThanOrEqual(6)
      expect(nodes.length).toBeLessThanOrEqual(8)
      for (const n of nodes) {
        expect(n.x - 23).toBeGreaterThanOrEqual(0)
        expect(n.x + 23).toBeLessThanOrEqual(320)
        expect(n.y - 11).toBeGreaterThanOrEqual(0)
        expect(n.y + 11).toBeLessThanOrEqual(180)
        expect(n.x - 23 < 72 && n.y - 11 < 72).toBe(false)
      }
      expect(edges.length).toBe(nodes.length - 1)
    }
  })
})
