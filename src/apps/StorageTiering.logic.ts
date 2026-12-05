/**
 * Storage lifecycle tiering savings for Azure Blob and Amazon S3, and the lifecycle policy JSON.
 * Prices are example list prices (USD, per GB-month and per GB retrieved), last checked Dec 2026; edit for your region.
 */

export type Cloud = 'azure' | 'aws'
export type TierKey = 'hot' | 'cool' | 'cold' | 'archive'
export type Tier = { key: TierKey; name: string; store: number; retrieve: number; minDays: number }

export const PRICES: Record<Cloud, Tier[]> = {
  azure: [
    { key: 'hot', name: 'Hot', store: 0.018, retrieve: 0, minDays: 0 },
    { key: 'cool', name: 'Cool', store: 0.01, retrieve: 0.01, minDays: 30 },
    { key: 'cold', name: 'Cold', store: 0.0036, retrieve: 0.03, minDays: 90 },
    { key: 'archive', name: 'Archive', store: 0.00099, retrieve: 0.02, minDays: 180 },
  ],
  aws: [
    { key: 'hot', name: 'S3 Standard', store: 0.023, retrieve: 0, minDays: 0 },
    { key: 'cool', name: 'S3 Standard-IA', store: 0.0125, retrieve: 0.01, minDays: 30 },
    { key: 'cold', name: 'S3 Glacier Instant Retrieval', store: 0.004, retrieve: 0.03, minDays: 90 },
    { key: 'archive', name: 'S3 Glacier Deep Archive', store: 0.00099, retrieve: 0.02, minDays: 180 },
  ],
}

export type Inputs = {
  cloud: Cloud
  totalTB: number
  // share of data by age (must add up to 100)
  pct0_30: number; pct30_90: number; pct90_180: number; pct180: number
  readPctCold: number // % of tiered data read back each month
  coolAfter: number; coldAfter: number; archiveAfter: number; deleteAfter: number // days; 0 = never
  prefix: string
}

export const DEFAULTS: Inputs = { cloud: 'azure', totalTB: 200, pct0_30: 10, pct30_90: 15, pct90_180: 15, pct180: 60, readPctCold: 2, coolAfter: 30, coldAfter: 90, archiveAfter: 180, deleteAfter: 0, prefix: 'logs/' }

export type Issue = { field: keyof Inputs; msg: string }

export function check(i: Inputs): Issue[] {
  const out: Issue[] = []
  const sum = i.pct0_30 + i.pct30_90 + i.pct90_180 + i.pct180
  if (Math.abs(sum - 100) > 0.5) out.push({ field: 'pct180', msg: `The age split adds up to ${sum}%; it must be 100%.` })
  const steps = [i.coolAfter, i.coldAfter, i.archiveAfter].filter((d) => d > 0)
  if (steps.some((d, k) => k > 0 && d <= steps[k - 1])) out.push({ field: 'coldAfter', msg: 'Each tier must start later than the one before it.' })
  if (i.coldAfter && i.coolAfter && i.coldAfter - i.coolAfter < 30) out.push({ field: 'coldAfter', msg: 'Moving out of cool within 30 days triggers an early-deletion charge.' })
  if (i.archiveAfter && i.coldAfter && i.archiveAfter - i.coldAfter < 90) out.push({ field: 'archiveAfter', msg: 'Moving out of cold within 90 days triggers an early-deletion charge.' })
  if (i.deleteAfter && i.deleteAfter <= Math.max(...steps, 0)) out.push({ field: 'deleteAfter', msg: 'Delete after the last tier move, not before.' })
  if (!(i.totalTB > 0)) out.push({ field: 'totalTB', msg: 'Enter the amount of data stored.' })
  return out
}

/** Which tier data of a given age sits in under the policy. */
export function tierAt(age: number, i: Inputs): TierKey {
  if (i.archiveAfter && age >= i.archiveAfter) return 'archive'
  if (i.coldAfter && age >= i.coldAfter) return 'cold'
  if (i.coolAfter && age >= i.coolAfter) return 'cool'
  return 'hot'
}

export function calc(i: Inputs) {
  const t = PRICES[i.cloud]
  const price = (k: TierKey) => t.find((x) => x.key === k)!
  const gb = i.totalTB * 1024
  // representative age for each bucket
  const buckets: { pct: number; age: number }[] = [
    { pct: i.pct0_30, age: 15 }, { pct: i.pct30_90, age: 60 }, { pct: i.pct90_180, age: 135 }, { pct: i.pct180, age: 365 },
  ]
  const byTier: Record<TierKey, number> = { hot: 0, cool: 0, cold: 0, archive: 0 }
  for (const b of buckets) {
    const g = (gb * b.pct) / 100
    if (i.deleteAfter && b.age >= i.deleteAfter) continue
    byTier[tierAt(b.age, i)] += g
  }
  const before = gb * price('hot').store
  const storage = (Object.keys(byTier) as TierKey[]).reduce((a, k) => a + byTier[k] * price(k).store, 0)
  const retrieval = (Object.keys(byTier) as TierKey[]).filter((k) => k !== 'hot').reduce((a, k) => a + byTier[k] * (i.readPctCold / 100) * price(k).retrieve, 0)
  const after = storage + retrieval
  return { byTier, before, storage, retrieval, after, monthlySaving: before - after, annualSaving: (before - after) * 12, pct: before ? ((before - after) / before) * 100 : 0, tiers: t }
}

export function policy(i: Inputs): string {
  const p = i.prefix.trim()
  if (i.cloud === 'azure') {
    const base: Record<string, unknown> = {}
    if (i.coolAfter) base.tierToCool = { daysAfterModificationGreaterThan: i.coolAfter }
    if (i.coldAfter) base.tierToCold = { daysAfterModificationGreaterThan: i.coldAfter }
    if (i.archiveAfter) base.tierToArchive = { daysAfterModificationGreaterThan: i.archiveAfter }
    if (i.deleteAfter) base.delete = { daysAfterModificationGreaterThan: i.deleteAfter }
    return JSON.stringify({ rules: [{ enabled: true, name: 'tiering', type: 'Lifecycle', definition: { actions: { baseBlob: base }, filters: { blobTypes: ['blockBlob'], ...(p ? { prefixMatch: [p.replace(/^\//, '')] } : {}) } } }] }, null, 2)
  }
  const tr: { Days: number; StorageClass: string }[] = []
  if (i.coolAfter) tr.push({ Days: i.coolAfter, StorageClass: 'STANDARD_IA' })
  if (i.coldAfter) tr.push({ Days: i.coldAfter, StorageClass: 'GLACIER_IR' })
  if (i.archiveAfter) tr.push({ Days: i.archiveAfter, StorageClass: 'DEEP_ARCHIVE' })
  return JSON.stringify({ Rules: [{ ID: 'tiering', Status: 'Enabled', Filter: { Prefix: p }, Transitions: tr, ...(i.deleteAfter ? { Expiration: { Days: i.deleteAfter } } : {}), AbortIncompleteMultipartUpload: { DaysAfterInitiation: 7 } }] }, null, 2)
}

export function applyCommand(i: Inputs): string {
  return i.cloud === 'azure'
    ? 'az storage account management-policy create --account-name mystorageacct --resource-group rg-storage --policy @policy.json'
    : 'aws s3api put-bucket-lifecycle-configuration --bucket my-bucket --lifecycle-configuration file://policy.json'
}
