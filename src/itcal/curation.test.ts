import { describe, expect, it } from 'vitest'
import data from './data/endoflife.json'
import { CATEGORY_OVERRIDES } from './endoflife'
import type { Category } from './model'

/**
 * C2 curation (IT Calendar handoff §4 and §11): products we have guides or tools for sit in the category a reader
 * would look for them in, whatever endoflife.date's tags say. The published data must match the overrides, so a
 * changed override without a re-import fails here.
 */
const category = new Map((data as { products: { id: string; category: Category }[] }).products.map((p) => [p.id, p.category]))

describe('IT Calendar category curation', () => {
  it('puts our guide products in their reader-facing category', () => {
    const expected: Record<string, Category> = {
      'windows-server': 'windows-server',
      mssqlserver: 'databases',
      msexchange: 'email',
      'proxmox-ve': 'virtualisation',
      'proxmox-backup-server': 'virtualisation',
      'vmware-esxi': 'virtualisation',
      fortios: 'networking',
      opnsense: 'networking',
      kubernetes: 'containers',
      'docker-engine': 'containers',
      'azure-kubernetes-service': 'azure',
      'amazon-eks': 'aws',
      'aws-lambda': 'aws',
      ubuntu: 'linux',
      'veeam-backup-and-replication': 'backup',
    }
    for (const [id, cat] of Object.entries(expected)) expect(category.get(id), id).toBe(cat)
  })

  it('has re-imported the data after every override change', () => {
    const stale = Object.entries(CATEGORY_OVERRIDES).filter(([id, cat]) => category.has(id) && category.get(id) !== cat)
    expect(stale).toEqual([])
  })
})
