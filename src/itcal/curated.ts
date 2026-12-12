/**
 * IT Calendar: curated dates (handoff §4). These are the IT deadline calendar tool's dates, checked by hand
 * against the vendor's or regulator's own page; the tool's data file stays the one place to edit them.
 *
 * Where a curated date is the same milestone as an imported one (Windows Server 2016, SQL Server 2017…), it takes
 * the imported event's id, so a reader's stack matches either way, and replaces it. If the two dates ever
 * disagree, the merge reports a conflict and the accuracy test fails until someone checks the vendor's page
 * (handoff §12: show the vendor's own date, note the conflict).
 */
import { CHECKED_ON, DEADLINES, type Deadline, type DeadlineKind } from '../apps/DeadlineCalendar.data'
import type { Category, EventKind, ItEvent, Milestone, ProductInfo } from './model'

type Placement = { category: Category; same?: { product: string; cycle: string; milestone: Milestone } }

/** Where each curated deadline sits, and which imported event it replaces. Every DEADLINES id must be here. */
export const PLACEMENT: Record<string, Placement> = {
  'exo-smtp-auth-basic': { category: 'email' },
  'system-center-2016': { category: 'windows-server' },
  'biztalk-2016': { category: 'enterprise-apps' },
  'his-2016': { category: 'enterprise-apps' },
  'dynamics-nav-2017': { category: 'enterprise-apps' },
  'tfs-2017': { category: 'dev-tools' },
  'windows-server-2016': { category: 'windows-server', same: { product: 'windows-server', cycle: '2016', milestone: 'end-of-support' } },
  'windows-storage-server-2016': { category: 'windows-server' },
  'windows-10-ltsc-2021': { category: 'windows', same: { product: 'windows', cycle: '10-21h2-e-lts', milestone: 'end-of-support' } },
  'dotnet-462': { category: 'runtimes', same: { product: 'dotnetfx', cycle: '4.6.2', milestone: 'end-of-support' } },
  'hpc-pack-2016': { category: 'windows-server' },
  'azure-pack': { category: 'windows-server' },
  'sccm-ltsb-1606': { category: 'windows' },
  'uk-pstn': { category: 'networking' },
  'le-64-days': { category: 'certificates' },
  'tls-100-days': { category: 'certificates' },
  'entra-connect-sync-aba': { category: 'identity' },
  'aks-ws2022': { category: 'azure' },
  'content-moderator': { category: 'azure' },
  'afd-classic': { category: 'azure' },
  'adf-memory-optimized': { category: 'azure' },
  'apim-built-in-analytics': { category: 'azure' },
  'vs-2017': { category: 'dev-tools', same: { product: 'visual-studio', cycle: '15.9', milestone: 'end-of-support' } },
  'sql-2014-esu': { category: 'databases', same: { product: 'mssqlserver', cycle: '12.0-sp3', milestone: 'esu-end' } },
  'teams-displays': { category: 'microsoft-365' },
  automanage: { category: 'azure' },
  'vsphere-8': { category: 'virtualisation', same: { product: 'vmware-esxi', cycle: '8.0', milestone: 'end-of-support' } },
  'sql-2017': { category: 'databases', same: { product: 'mssqlserver', cycle: '14.0', milestone: 'end-of-support' } },
  'win11-24h2-enterprise': { category: 'windows', same: { product: 'windows', cycle: '11-24h2-e', milestone: 'end-of-support' } },
  'eu-cra': { category: 'regulation' },
}

const KIND: Record<DeadlineKind, { kind: EventKind; milestone: Milestone }> = {
  'end-of-support': { kind: 'ends', milestone: 'end-of-support' },
  'end-of-servicing': { kind: 'ends', milestone: 'end-of-servicing' },
  'esu-end': { kind: 'ends', milestone: 'esu-end' },
  retirement: { kind: 'ends', milestone: 'retirement' },
  change: { kind: 'changes', milestone: 'change' },
  regulation: { kind: 'changes', milestone: 'regulation' },
}

export function curatedEvent(d: Deadline, checkedOn = CHECKED_ON): ItEvent {
  const place = PLACEMENT[d.id]
  if (!place) throw new Error(`No IT Calendar placement for deadline ${d.id}`)
  const { kind, milestone } = KIND[d.kind]
  return {
    id: place.same ? `${place.same.product}/${place.same.cycle}/${place.same.milestone}` : `curated/${d.id}`,
    product: place.same?.product ?? d.id,
    cycle: place.same?.cycle,
    vendor: d.vendor,
    category: place.category,
    kind,
    milestone: place.same ? place.same.milestone : milestone,
    date: d.date,
    precision: d.precision ?? 'day',
    certainty: 'confirmed',
    source: d.source.url,
    lastChecked: checkedOn,
    origin: { type: 'curated', by: 'Techies Help' },
    help: d.help,
    notes: d.extension ? `${d.note} ${d.extension}` : d.note,
  }
}

export function curatedEvents(list: Deadline[] = DEADLINES): ItEvent[] {
  return list.map((d) => curatedEvent(d))
}

/** Catalogue entries for curated products that have no imported product. */
export function curatedProducts(list: Deadline[] = DEADLINES): ProductInfo[] {
  return list.filter((d) => !PLACEMENT[d.id]?.same).map((d) => ({ id: d.id, name: d.product, vendor: d.vendor, category: PLACEMENT[d.id]!.category, cycles: [] }))
}
