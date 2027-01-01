/**
 * HA & DR planner: picks the cheapest disaster-recovery strategy that meets each workload's RTO/RPO,
 * and works out composite availability for a chain of components.
 */

export type StrategyKey = 'backup' | 'pilot' | 'warm' | 'active'
export type Strategy = {
  key: StrategyKey
  name: string
  cost: 1 | 2 | 3 | 4
  bestRtoMin: number // fastest realistic recovery, minutes
  bestRpoMin: number // smallest realistic data loss, minutes
  what: string
  aws: string
  azure: string
  test: string
}

export const STRATEGIES: Strategy[] = [
  {
    key: 'backup', name: 'Backup and restore', cost: 1, bestRtoMin: 240, bestRpoMin: 60,
    what: 'Back up data (and infrastructure as code) to another region or site. Rebuild everything after a disaster.',
    aws: 'AWS Backup with cross-region copy, S3 replication, CloudFormation/Terraform to rebuild',
    azure: 'Azure Backup with cross-region restore, geo-redundant storage, Bicep/Terraform to rebuild',
    test: 'Restore test every quarter; full rebuild drill once a year',
  },
  {
    key: 'pilot', name: 'Pilot light', cost: 2, bestRtoMin: 30, bestRpoMin: 1,
    what: 'Keep data continuously replicated to the recovery site with the core pieces ready but switched off. Scale up and switch over when needed.',
    aws: 'RDS/Aurora cross-region replica, AWS Elastic Disaster Recovery, AMIs + Auto Scaling at zero',
    azure: 'Azure Site Recovery, Azure SQL geo-replication, VM images + scale sets at zero',
    test: 'Failover drill twice a year; check replication lag weekly',
  },
  {
    key: 'warm', name: 'Warm standby', cost: 3, bestRtoMin: 5, bestRpoMin: 0.25,
    what: 'Run a smaller, fully working copy of the system in the recovery site all the time. Scale it up and redirect traffic.',
    aws: 'Aurora Global Database, scaled-down Auto Scaling group, Route 53 failover records',
    azure: 'Azure SQL failover groups, scaled-down App Service/AKS in the paired region, Front Door or Traffic Manager',
    test: 'Failover drill every quarter; keep the standby on the same release as production',
  },
  {
    key: 'active', name: 'Multi-site active/active', cost: 4, bestRtoMin: 0, bestRpoMin: 0,
    what: 'Serve traffic from two or more regions at once, each able to take the full load. Losing one is a non-event.',
    aws: 'Route 53 latency/health routing, DynamoDB global tables, Aurora Global with write forwarding',
    azure: 'Front Door, Cosmos DB multi-region writes, zone-redundant services in two regions',
    test: 'Regularly drain a region in production (game days); chaos testing',
  },
]

export const TIERS = [
  { key: 't0', name: 'Tier 0: mission critical', rto: 15, rpo: 0 },
  { key: 't1', name: 'Tier 1: business critical', rto: 60, rpo: 15 },
  { key: 't2', name: 'Tier 2: important', rto: 480, rpo: 240 },
  { key: 't3', name: 'Tier 3: can wait', rto: 2880, rpo: 1440 },
] as const

export type Workload = { name: string; rto: number; rpo: number } // minutes

/** The cheapest strategy that can meet both targets. */
export function pickStrategy(w: Workload): Strategy {
  return STRATEGIES.find((s) => s.bestRtoMin <= w.rto && s.bestRpoMin <= w.rpo) ?? STRATEGIES[STRATEGIES.length - 1]
}

/** Why the next-cheaper strategy isn't enough (for the explanation). */
export function whyNotCheaper(w: Workload): string | null {
  const chosen = pickStrategy(w)
  const cheaper = STRATEGIES.find((s) => s.cost === chosen.cost - 1)
  if (!cheaper) return null
  const r: string[] = []
  if (cheaper.bestRtoMin > w.rto) r.push(`it takes about ${fmtMinutes(cheaper.bestRtoMin)} or more to recover (you need ${fmtMinutes(w.rto)})`)
  if (cheaper.bestRpoMin > w.rpo) r.push(`it can lose ${fmtMinutes(cheaper.bestRpoMin)} or more of data (you can lose ${fmtMinutes(w.rpo)})`)
  return r.length ? `${cheaper.name} isn’t enough: ${r.join(', and ')}.` : null
}

export function fmtMinutes(m: number): string {
  if (m <= 0) return 'zero'
  if (m < 1) return `${Math.round(m * 60)} seconds`
  if (m < 60) return `${Math.round(m)} min`
  if (m < 1440) { const h = m / 60; return `${Number.isInteger(h) ? h : h.toFixed(1)} h` }
  const d = m / 1440
  return d === 1 ? '1 day' : `${Number.isInteger(d) ? d : d.toFixed(1)} days`
}

/** Parse "15m", "4h", "2d", "30s", "0" or a plain number of minutes. */
export function parseDuration(s: string): number | null {
  const m = String(s).trim().toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(s|sec|secs|seconds?|m|min|mins|minutes?|h|hr|hrs|hours?|d|days?)?$/)
  if (!m) return null
  const n = Number(m[1])
  const u = (m[2] ?? 'm')[0]
  return u === 's' ? n / 60 : u === 'h' ? n * 60 : u === 'd' ? n * 1440 : n
}

// ───── Composite availability ─────
export type Component = { name: string; sla: number; instances: number } // sla in %, instances in parallel

export function componentAvailability(c: Component): number {
  const a = Math.min(100, Math.max(0, c.sla)) / 100
  const n = Math.max(1, Math.floor(c.instances) || 1)
  return 1 - Math.pow(1 - a, n)
}

/** Components in series (every one is needed); each may have parallel redundant instances. */
export function composite(components: Component[]): number {
  return components.reduce((acc, c) => acc * componentAvailability(c), 1)
}

export function downtime(availability: number): { year: number; month: number; week: number } {
  const down = 1 - availability
  return { year: down * 525_600, month: down * 43_800, week: down * 10_080 } // minutes
}

export const nines = (a: number) => (a >= 1 ? '∞' : (Math.floor(-Math.log10(1 - a) * 10 + 1e-6) / 10).toFixed(1))
