import { SIZES, type Arch, type Cloud, type Family, type Size } from './VmSizes.data'

export type Query = { vcpu: number; mem: number; family: Family | 'any'; arch: Arch | 'any'; burstable: boolean }
export type Match = Size & { fits: boolean; delta: string }

/** Lower is better. Sizes that meet both vCPU and memory always rank above those that don't. */
function cost(s: Size, q: Query) {
  const over = s.vcpu / q.vcpu - 1 + (s.mem / q.mem - 1)
  const fits = s.vcpu >= q.vcpu && s.mem >= q.mem
  const under = Math.max(0, 1 - s.vcpu / q.vcpu) + Math.max(0, 1 - s.mem / q.mem)
  return fits ? over : 100 + under * 10 + Math.abs(over)
}

export function matches(q: Query, cloud: Cloud, n = 3): Match[] {
  if (!(q.vcpu > 0) || !(q.mem > 0)) return []
  const familyOk = (s: Size) => (q.family === 'any' ? q.burstable || s.family !== 'burstable' : s.family === q.family || (q.burstable && s.family === 'burstable'))
  return SIZES.filter((s) => s.cloud === cloud && (q.arch === 'any' || s.arch === q.arch) && familyOk(s))
    .map((s) => ({ s, c: cost(s, q) }))
    .sort((a, b) => a.c - b.c || a.s.vcpu - b.s.vcpu)
    .slice(0, n)
    .map(({ s }) => ({ ...s, fits: s.vcpu >= q.vcpu && s.mem >= q.mem, delta: delta(s, q) }))
}

function delta(s: Size, q: Query) {
  const parts: string[] = []
  if (s.vcpu !== q.vcpu) parts.push(`${s.vcpu > q.vcpu ? '+' : '−'}${Math.abs(s.vcpu - q.vcpu)} vCPU`)
  if (s.mem !== q.mem) parts.push(`${s.mem > q.mem ? '+' : '−'}${trim(Math.abs(s.mem - q.mem))} GiB`)
  return parts.join(', ') || 'Exact'
}
const trim = (n: number) => String(Math.round(n * 10) / 10)

export type Parsed = { vcpu: number; mem: number; family: Family; arch: Arch; cloud: Cloud; name: string; exact: boolean }

/** Look an instance name up, or estimate it from the naming scheme (older generations). */
export function parseName(raw: string): Parsed | null {
  const name = raw.trim()
  if (!name) return null
  const hit = SIZES.find((s) => s.name.toLowerCase() === name.toLowerCase() || s.name.toLowerCase() === `standard_${name.toLowerCase()}`)
  if (hit) return { ...hit, exact: true }
  // AWS: m5.xlarge, c6g.2xlarge, r6i.large, t2.medium
  let m = name.toLowerCase().match(/^([a-z]+)(\d+)([a-z-]*)\.(nano|micro|small|medium|large|xlarge|(\d+)xlarge)$/)
  if (m) {
    const [, fam, , attrs, size, n] = m
    const sizes: Record<string, number> = { nano: 2, micro: 2, small: 2, medium: 2, large: 2, xlarge: 4 }
    const vcpu = n ? Number(n) * 4 : sizes[size]
    const family: Family = fam === 't' ? 'burstable' : fam === 'c' ? 'compute' : fam === 'r' || fam === 'x' ? 'memory' : 'general'
    const burstMem: Record<string, number> = { nano: 0.5, micro: 1, small: 2, medium: 4, large: 8, xlarge: 16 }
    const mem = family === 'burstable' ? burstMem[size] ?? vcpu * 4 : vcpu * (family === 'compute' ? 2 : family === 'memory' ? 8 : 4)
    return { vcpu, mem, family, arch: attrs.includes('g') ? 'arm' : 'x86', cloud: 'aws', name, exact: false }
  }
  // Azure: Standard_D4s_v3, D8as_v4, E16ds_v5, F8s_v2, B2ms
  m = name.match(/^(?:standard_)?([A-Za-z])(\d+)([a-z]*)(?:_v(\d))?$/i)
  if (m) {
    const [, letter, n, attrs] = m
    const vcpu = Number(n)
    const L = letter.toUpperCase()
    const family: Family = L === 'B' ? 'burstable' : L === 'F' ? 'compute' : L === 'E' || L === 'M' ? 'memory' : 'general'
    const mem = vcpu * (family === 'compute' ? 2 : family === 'memory' ? 8 : 4)
    if (!'BDEFM'.includes(L)) return null
    return { vcpu, mem, family, arch: attrs.toLowerCase().includes('p') ? 'arm' : 'x86', cloud: 'azure', name, exact: false }
  }
  // Google Cloud: n1-standard-4, n2d-highmem-8, c2-standard-16, e2-highcpu-8
  m = name.toLowerCase().match(/^([a-z]\d[a-z]?)-(standard|highmem|highcpu)-(\d+)$/)
  if (m) {
    const [, series, kind, n] = m
    const vcpu = Number(n)
    const per = kind === 'highmem' ? (series === 'n1' ? 6.5 : 8) : kind === 'highcpu' ? (series === 'n1' ? 0.9 : 1) : series === 'n1' ? 3.75 : 4
    const family: Family = kind === 'highmem' ? 'memory' : kind === 'highcpu' || series.startsWith('c') ? 'compute' : 'general'
    return { vcpu, mem: Math.round(vcpu * per * 100) / 100, family, arch: series.startsWith('t2a') || series === 'c4a' ? 'arm' : 'x86', cloud: 'gcp', name, exact: false }
  }
  return null
}

export function familyFor(vcpu: number, mem: number): Family {
  const r = mem / vcpu
  if (r <= 2.5) return 'compute'
  if (r >= 6) return 'memory'
  return 'general'
}
