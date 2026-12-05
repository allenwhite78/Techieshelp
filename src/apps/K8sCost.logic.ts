/** Split a Kubernetes cluster's cost across namespaces. Pure functions. */

export type Pool = { name: string; nodes: number; vcpu: number; memGiB: number; hourly: number }
export type Namespace = { name: string; cpu: number; memGiB: number; shared: boolean }
export type Idle = 'separate' | 'spread'
export type Spec = { currency: string; pools: Pool[]; namespaces: Namespace[]; cpuShare: number; idle: Idle; spreadShared: boolean; controlPlane: number }

export const HOURS_PER_MONTH = 730

/** Parse Kubernetes CPU (500m, 2) to cores and memory (512Mi, 2Gi, 1G, 1073741824) to GiB. */
export function parseCpu(v: string): number {
  const s = v.trim()
  if (!s) return 0
  if (s.endsWith('m')) return Number(s.slice(0, -1)) / 1000 || 0
  return Number(s) || 0
}
export function parseMem(v: string): number {
  const m = v.trim().match(/^([\d.]+)\s*(Ki|Mi|Gi|Ti|K|M|G|T|k)?$/)
  if (!m) return 0
  const n = Number(m[1])
  const f: Record<string, number> = { Ki: 2 ** 10, Mi: 2 ** 20, Gi: 2 ** 30, Ti: 2 ** 40, K: 1e3, k: 1e3, M: 1e6, G: 1e9, T: 1e12 }
  return (n * (m[2] ? f[m[2]] : 1)) / 2 ** 30
}

/** CSV or whitespace lines: namespace, cpu, memory (as Kubernetes quantities or plain numbers in cores / GiB). */
export function parseNamespaces(text: string): Namespace[] {
  const out: Namespace[] = []
  for (const line of text.split(/\r?\n/)) {
    const parts = line.split(/[,\t]|\s{2,}|\s(?=\S)/).map((p) => p.trim().replace(/^"(.*)"$/, '$1')).filter(Boolean)
    if (parts.length < 3 || /^namespace$/i.test(parts[0])) continue
    const mem = /[A-Za-z]$/.test(parts[2]) ? parseMem(parts[2]) : Number(parts[2]) || 0
    out.push({ name: parts[0], cpu: parseCpu(parts[1]), memGiB: Math.round(mem * 100) / 100, shared: isShared(parts[0]) })
  }
  return out
}
export const isShared = (ns: string) => /^(kube-|gatekeeper|calico|tigera|istio|linkerd|ingress|monitoring|prometheus|grafana|logging|cert-manager|flux|argocd|velero)/.test(ns)

export type Row = { name: string; shared: boolean; cpu: number; memGiB: number; cpuCost: number; memCost: number; sharedCost: number; idleCost: number; total: number; pct: number }
export type Result = {
  monthly: number
  capacity: { cpu: number; memGiB: number }
  requested: { cpu: number; memGiB: number }
  perCore: number
  perGiB: number
  idle: number
  rows: Row[]
  overcommitted: boolean
}

export function allocate(s: Spec): Result {
  const nodeCost = s.pools.reduce((t, p) => t + p.nodes * p.hourly * HOURS_PER_MONTH, 0)
  const monthly = nodeCost + Math.max(0, s.controlPlane)
  const capCpu = s.pools.reduce((t, p) => t + p.nodes * p.vcpu, 0)
  const capMem = s.pools.reduce((t, p) => t + p.nodes * p.memGiB, 0)
  const share = Math.min(1, Math.max(0, s.cpuShare / 100))
  const perCore = capCpu ? (monthly * share) / capCpu : 0
  const perGiB = capMem ? (monthly * (1 - share)) / capMem : 0
  const reqCpu = s.namespaces.reduce((t, n) => t + n.cpu, 0)
  const reqMem = s.namespaces.reduce((t, n) => t + n.memGiB, 0)
  let rows: Row[] = s.namespaces.map((n) => {
    const cpuCost = n.cpu * perCore
    const memCost = n.memGiB * perGiB
    return { name: n.name, shared: n.shared, cpu: n.cpu, memGiB: n.memGiB, cpuCost, memCost, sharedCost: 0, idleCost: 0, total: cpuCost + memCost, pct: 0 }
  })
  const allocated = rows.reduce((t, r) => t + r.total, 0)
  const idle = Math.max(0, monthly - allocated)

  // Shared namespaces (system, monitoring, ingress) are charged to the others in proportion to their direct cost.
  if (s.spreadShared) {
    const sharedTotal = rows.filter((r) => r.shared).reduce((t, r) => t + r.total, 0)
    const base = rows.filter((r) => !r.shared).reduce((t, r) => t + r.total, 0)
    if (base > 0) rows = rows.map((r) => (r.shared ? { ...r, total: 0, sharedCost: -r.total } : { ...r, sharedCost: (sharedTotal * r.total) / base, total: r.total + (sharedTotal * r.total) / base }))
  }
  if (s.idle === 'spread') {
    const base = rows.reduce((t, r) => t + r.total, 0)
    if (base > 0) rows = rows.map((r) => ({ ...r, idleCost: (idle * r.total) / base, total: r.total + (idle * r.total) / base }))
  }
  rows = rows.map((r) => ({ ...r, pct: monthly ? (r.total / monthly) * 100 : 0 })).sort((a, b) => b.total - a.total)
  return { monthly, capacity: { cpu: capCpu, memGiB: capMem }, requested: { cpu: reqCpu, memGiB: reqMem }, perCore, perGiB, idle: s.idle === 'spread' ? 0 : idle, rows, overcommitted: reqCpu > capCpu || reqMem > capMem }
}

const csvCell = (v: string | number) => {
  const s = String(v)
  return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""')}"` : s
}
const r2 = (n: number) => (Math.round(n * 100) / 100).toFixed(2)
export function toCsv(s: Spec): string {
  const r = allocate(s)
  const rows = [['Namespace', 'CPU requested (cores)', 'Memory requested (GiB)', `CPU cost (${s.currency})`, `Memory cost (${s.currency})`, `Shared services (${s.currency})`, `Idle share (${s.currency})`, `Total per month (${s.currency})`, 'Share of cluster (%)']]
  for (const x of r.rows) rows.push([x.name, String(x.cpu), String(x.memGiB), r2(x.cpuCost), r2(x.memCost), r2(x.sharedCost), r2(x.idleCost), r2(x.total), r2(x.pct)])
  if (r.idle > 0) rows.push(['(idle capacity)', '', '', '', '', '', '', r2(r.idle), r2((r.idle / r.monthly) * 100)])
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

/** kubectl + jq that prints namespace, CPU cores and memory GiB requested by running pods. */
export const KUBECTL = `kubectl get pods -A --field-selector=status.phase=Running -o json | jq -r '
  def cpu: if . == null then 0 elif endswith("m") then (.[:-1]|tonumber)/1000 else tonumber end;
  def mem: if . == null then 0
    elif endswith("Ki") then (.[:-2]|tonumber)/1048576
    elif endswith("Mi") then (.[:-2]|tonumber)/1024
    elif endswith("Gi") then (.[:-2]|tonumber)
    elif endswith("Ti") then (.[:-2]|tonumber)*1024
    elif endswith("k") then (.[:-1]|tonumber)*1000/1073741824
    elif endswith("M") then (.[:-1]|tonumber)*1000000/1073741824
    elif endswith("G") then (.[:-1]|tonumber)*1000000000/1073741824
    else tonumber/1073741824 end;
  [.items[] | {ns: .metadata.namespace, c: .spec.containers[]}
   | {ns, cpu: (.c.resources.requests.cpu|cpu), mem: (.c.resources.requests.memory|mem)}]
  | group_by(.ns)[] | [.[0].ns, (map(.cpu)|add*100|round/100), (map(.mem)|add*100|round/100)] | @csv'`

export const SAMPLE: Spec = {
  currency: 'GBP',
  cpuShare: 65,
  idle: 'separate',
  spreadShared: true,
  controlPlane: 0,
  pools: [
    { name: 'system', nodes: 3, vcpu: 2, memGiB: 8, hourly: 0.085 },
    { name: 'apps', nodes: 6, vcpu: 8, memGiB: 32, hourly: 0.34 },
  ],
  namespaces: [
    { name: 'kube-system', cpu: 1.8, memGiB: 3.2, shared: true },
    { name: 'monitoring', cpu: 2.5, memGiB: 9, shared: true },
    { name: 'ingress-nginx', cpu: 1, memGiB: 1.5, shared: true },
    { name: 'shop-frontend', cpu: 8, memGiB: 16, shared: false },
    { name: 'shop-api', cpu: 12, memGiB: 40, shared: false },
    { name: 'payments', cpu: 4, memGiB: 12, shared: false },
    { name: 'search', cpu: 6, memGiB: 48, shared: false },
    { name: 'batch-jobs', cpu: 3, memGiB: 6, shared: false },
  ],
}
