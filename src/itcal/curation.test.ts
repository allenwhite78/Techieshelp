import { describe, expect, it } from 'vitest'
import data from './data/endoflife.json'
import { CATEGORY_OVERRIDES } from './endoflife'
import type { Category } from './model'
import { eventProblems, lifecycleNoteProblems } from './model'
import { CURATED_DATES, CURATED_DATE_PRODUCTS } from './curated-dates'
import { calendarData } from './data'
import { awsServices } from '../reference/data/aws-services'
import { azureServices } from '../reference/data/azure-services'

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


describe('IT Calendar curated dates (C2)', () => {
  it('pass the accuracy gate, have unique ids and a catalogue entry', () => {
    expect(CURATED_DATES.flatMap((e) => eventProblems(e).map((p) => `${e.id}: ${p}`))).toEqual([])
    expect(new Set(CURATED_DATES.map((e) => e.id)).size).toBe(CURATED_DATES.length)
    // A curated date may belong to a curated product or to one the endoflife.date import already lists.
    const products = new Set([...CURATED_DATE_PRODUCTS, ...calendarData(new Date('2026-12-12T12:00:00Z')).products].map((p) => p.id))
    expect(CURATED_DATES.filter((e) => !products.has(e.product)).map((e) => e.id)).toEqual([])
  })

  it('give every curated product dates or a lifecycle note that passes the accuracy gate', () => {
    const data = calendarData(new Date('2026-12-12T12:00:00Z'))
    const dated = new Set(data.events.map((e) => e.product))
    expect(CURATED_DATE_PRODUCTS.filter((p) => !p.lifecycleNote && !dated.has(p.id)).map((p) => p.id)).toEqual([])
    expect(data.products.flatMap((p) => (p.lifecycleNote ? lifecycleNoteProblems(p.lifecycleNote).map((x) => `${p.id}: ${x}`) : []))).toEqual([])
    // A note never makes a product appear twice.
    const noted = data.products.filter((p) => p.lifecycleNote).map((p) => p.id)
    expect(noted.filter((id) => data.products.filter((p) => p.id === id).length > 1)).toEqual([])
  })

  it('reach the published calendar without clashing with imported events', () => {
    const data = calendarData(new Date('2026-12-12T12:00:00Z'))
    const ids = new Set(data.events.map((e) => e.id))
    for (const e of CURATED_DATES) expect(ids.has(e.id), e.id).toBe(true)
    expect(data.conflicts).toEqual([])
  })

  it('link every AWS retirement to a row of the AWS services reference (R4a)', () => {
    const rows = new Set(awsServices.items.map((i) => i.id))
    const links = CURATED_DATES.flatMap((e) => (e.help ?? []).map((h) => h.href)).filter((h) => h.startsWith('/reference/aws-services#'))
    expect(links.length).toBeGreaterThan(10)
    expect(links.filter((h) => !rows.has(h.split('#')[1]!))).toEqual([])
  })

  it('link every Azure retirement to a row of the Azure services reference (R4b)', () => {
    const rows = new Set(azureServices.items.map((i) => i.id))
    const links = CURATED_DATES.flatMap((e) => (e.help ?? []).map((h) => h.href)).filter((h) => h.startsWith('/reference/azure-services#'))
    expect(links.length).toBeGreaterThan(10)
    expect(links.filter((h) => !rows.has(h.split('#')[1]!))).toEqual([])
  })
})
