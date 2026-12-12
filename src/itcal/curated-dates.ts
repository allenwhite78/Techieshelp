/**
 * IT Calendar: curated dates that belong in the studio but not in the IT deadline calendar tool (C2 curation, handoff
 * §4 and §11). The tool covers 2027 only; this list holds hand-checked dates for products we have guides for that
 * endoflife.date doesn't cover, in any year. Each date is copied from the vendor's own page on the day in lastChecked.
 *
 * Microsoft lifecycle pages give dates in Pacific Time; we keep that calendar day, as Microsoft's own lists do.
 */
import type { ItEvent, ProductInfo } from './model'

const CHECKED = '2026-12-12'
const BY = { type: 'curated', by: 'Techies Help' } as const
const LC = 'https://learn.microsoft.com/en-us/lifecycle/products'

const sc = (cycle: string, milestone: 'mainstream-end' | 'end-of-support', date: string, notes: string): ItEvent => ({
  id: `system-center/${cycle}/${milestone}`,
  product: 'system-center',
  cycle,
  vendor: 'Microsoft',
  category: 'windows-server',
  kind: 'ends',
  milestone,
  date,
  precision: 'day',
  certainty: 'confirmed',
  // Every System Center product of one version shares these dates; Operations Manager's page is the one we cite.
  source: `${LC}/system-center-${cycle}-operations-manager`,
  lastChecked: CHECKED,
  origin: BY,
  notes,
})

export const CURATED_DATES: ItEvent[] = [
  sc('2022', 'mainstream-end', '2027-04-13', 'The System Center 2022 products (Operations Manager, Data Protection Manager, Virtual Machine Manager, Orchestrator and Service Manager) move to extended support, which carries security updates only.'),
  sc('2019', 'end-of-support', '2029-04-09', 'The whole System Center 2019 suite reaches end of extended support. Plan the move to System Center 2025 or a cloud replacement well before.'),
  sc('2025', 'mainstream-end', '2030-01-08', 'System Center 2025 moves to extended support, which carries security updates only.'),
  sc('2022', 'end-of-support', '2032-04-13', 'The whole System Center 2022 suite reaches end of extended support.'),
  sc('2025', 'end-of-support', '2035-01-09', 'The whole System Center 2025 suite reaches end of extended support.'),
]

export const CURATED_DATE_PRODUCTS: ProductInfo[] = [
  { id: 'system-center', name: 'Microsoft System Center', vendor: 'Microsoft', category: 'windows-server', cycles: [{ id: '2025', label: '2025' }, { id: '2022', label: '2022' }, { id: '2019', label: '2019' }] },
]
