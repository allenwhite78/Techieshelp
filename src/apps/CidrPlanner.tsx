'use client'
import { useMemo, useState } from 'react'
import { track } from '../lib/track'

type Platform = 'azure' | 'aws' | 'generic'
const PLATFORM: Record<Platform, { label: string; reserved: number; minPrefix: number; note: string }> = {
  azure: { label: 'Azure VNet', reserved: 5, minPrefix: 29, note: 'Azure reserves 5 IPs per subnet (network, gateway, 2× DNS, broadcast). Smallest subnet /29.' },
  aws: { label: 'AWS VPC', reserved: 5, minPrefix: 28, note: 'AWS reserves 5 IPs per subnet (network, router, DNS, future use, broadcast). Smallest subnet /28.' },
  generic: { label: 'On-prem / generic', reserved: 2, minPrefix: 30, note: 'Network and broadcast addresses reserved. Smallest subnet /30.' },
}

const ipToInt = (ip: string) => ip.split('.').reduce((a, o) => (a << 8) + Number(o), 0) >>> 0
const intToIp = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.')
const size = (prefix: number) => 2 ** (32 - prefix)

function parseCidr(v: string): { base: number; prefix: number } | string {
  const m = v.trim().match(/^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/)
  if (!m) return 'Use CIDR notation, e.g. 10.0.0.0/16'
  if (m[1].split('.').some((o) => Number(o) > 255)) return 'Each octet must be 0–255'
  const prefix = Number(m[2])
  if (prefix < 8 || prefix > 30) return 'Prefix must be between /8 and /30'
  const ip = ipToInt(m[1])
  const base = prefix === 0 ? 0 : (ip & (~0 << (32 - prefix))) >>> 0
  return { base, prefix }
}

type Req = { id: number; name: string; hosts: number }
type Alloc = Req & { prefix: number; start: number; error?: string }

function plan(base: number, prefix: number, reqs: Req[], p: Platform): { allocs: Alloc[]; used: number } {
  const { reserved, minPrefix } = PLATFORM[p]
  const sorted = [...reqs].sort((a, b) => b.hosts - a.hosts)
  let cursor = base
  const end = base + size(prefix)
  const allocs: Alloc[] = []
  for (const r of sorted) {
    let pf = 32
    while (pf > 0 && size(pf) - reserved < r.hosts) pf--
    pf = Math.min(pf, minPrefix)
    const block = size(pf)
    const start = Math.ceil(cursor / block) * block
    if (pf < prefix || start + block > end) {
      allocs.push({ ...r, prefix: pf, start: -1, error: 'Does not fit in the address space' })
      continue
    }
    allocs.push({ ...r, prefix: pf, start })
    cursor = start + block
  }
  return { allocs: allocs.sort((a, b) => (a.start === -1 ? 1 : b.start === -1 ? -1 : a.start - b.start)), used: cursor - base }
}

export default function CidrPlanner() {
  const [cidr, setCidr] = useState('10.20.0.0/16')
  const [platform, setPlatform] = useState<Platform>('azure')
  const [reqs, setReqs] = useState<Req[]>([
    { id: 1, name: 'snet-app', hosts: 200 },
    { id: 2, name: 'snet-data', hosts: 60 },
    { id: 3, name: 'AzureBastionSubnet', hosts: 50 },
    { id: 4, name: 'GatewaySubnet', hosts: 20 },
  ])
  const [copied, setCopied] = useState('')

  const parsed = parseCidr(cidr)
  const result = useMemo(
    () => (typeof parsed === 'string' ? null : plan(parsed.base, parsed.prefix, reqs.filter((r) => r.hosts > 0), platform)),
    [parsed, reqs, platform],
  )

  const update = (id: number, patch: Partial<Req>) => setReqs((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  const add = () => setReqs((rs) => [...rs, { id: Date.now(), name: `snet-${rs.length + 1}`, hosts: 16 }])
  const remove = (id: number) => setReqs((rs) => rs.filter((r) => r.id !== id))

  const total = typeof parsed === 'string' ? 0 : size(parsed.prefix)
  const pct = result && total ? Math.min(100, (result.used / total) * 100) : 0

  const exportText = (kind: 'csv' | 'tf') => {
    if (!result) return ''
    const ok = result.allocs.filter((a) => a.start >= 0)
    if (kind === 'csv')
      return ['name,cidr,first_usable,last_usable,usable_hosts', ...ok.map((a) => {
        const r = PLATFORM[platform].reserved
        const first = a.start + (platform === 'generic' ? 1 : 4)
        return `${a.name},${intToIp(a.start)}/${a.prefix},${intToIp(first)},${intToIp(a.start + size(a.prefix) - 2)},${size(a.prefix) - r}`
      })].join('\n')
    return ok
      .map((a) =>
        platform === 'aws'
          ? `resource "aws_subnet" "${a.name.replace(/[^a-zA-Z0-9_]/g, '_')}" {\n  vpc_id     = aws_vpc.main.id\n  cidr_block = "${intToIp(a.start)}/${a.prefix}"\n  tags       = { Name = "${a.name}" }\n}`
          : `resource "azurerm_subnet" "${a.name.replace(/[^a-zA-Z0-9_]/g, '_')}" {\n  name                 = "${a.name}"\n  resource_group_name  = azurerm_resource_group.main.name\n  virtual_network_name = azurerm_virtual_network.main.name\n  address_prefixes     = ["${intToIp(a.start)}/${a.prefix}"]\n}`,
      )
      .join('\n\n')
  }

  const copy = async (kind: 'csv' | 'tf') => {
    await navigator.clipboard.writeText(exportText(kind))
    setCopied(kind)
    track('app_use', { app: 'cidr-planner', action: `export_${kind}`, platform })
    setTimeout(() => setCopied(''), 1800)
  }

  return (
    <div className="tool">
      <div className="tool-grid">
        <label className="field">
          <span>Address space</span>
          <input value={cidr} onChange={(e) => setCidr(e.target.value)} spellCheck={false} className="mono" aria-invalid={typeof parsed === 'string'} />
          {typeof parsed === 'string' ? <small className="err">{parsed}</small> : <small>{size(parsed.prefix).toLocaleString()} addresses · {intToIp(parsed.base)} – {intToIp(parsed.base + size(parsed.prefix) - 1)}</small>}
        </label>
        <label className="field">
          <span>Platform</span>
          <div className="seg" role="radiogroup">
            {(Object.keys(PLATFORM) as Platform[]).map((p) => (
              <button key={p} type="button" role="radio" aria-checked={platform === p} className={platform === p ? 'on' : ''} onClick={() => { setPlatform(p); track('app_use', { app: 'cidr-planner', action: 'platform', platform: p }) }}>
                {PLATFORM[p].label}
              </button>
            ))}
          </div>
          <small>{PLATFORM[platform].note}</small>
        </label>
      </div>

      <div className="tool-section-title">Subnets you need</div>
      <div className="req-list">
        {reqs.map((r) => (
          <div className="req" key={r.id}>
            <input aria-label="Subnet name" value={r.name} onChange={(e) => update(r.id, { name: e.target.value })} className="mono" />
            <input aria-label="Hosts needed" type="number" min={1} value={r.hosts} onChange={(e) => update(r.id, { hosts: Math.max(0, Number(e.target.value)) })} />
            <span className="muted">hosts</span>
            <button type="button" className="icon-btn" onClick={() => remove(r.id)} aria-label={`Remove ${r.name}`}>×</button>
          </div>
        ))}
        <button type="button" className="btn ghost sm" onClick={add}>+ Add subnet</button>
      </div>

      {result && (
        <>
          <div className="usage">
            <div className="usage-bar"><span style={{ width: `${pct}%` }} /></div>
            <small>{pct.toFixed(1)}% of the address space allocated · {(total - result.used).toLocaleString()} addresses free for growth</small>
          </div>
          <div className="table-wrap">
            <table className="result">
              <thead>
                <tr><th>Subnet</th><th>CIDR</th><th>Usable range</th><th>Usable</th><th>Need</th></tr>
              </thead>
              <tbody>
                {result.allocs.map((a) =>
                  a.start < 0 ? (
                    <tr key={a.id} className="bad"><td>{a.name}</td><td colSpan={4}>{a.error} (needs /{a.prefix})</td></tr>
                  ) : (
                    <tr key={a.id}>
                      <td>{a.name}</td>
                      <td className="mono accent">{intToIp(a.start)}/{a.prefix}</td>
                      <td className="mono">{intToIp(a.start + (platform === 'generic' ? 1 : 4))} – {intToIp(a.start + size(a.prefix) - 2)}</td>
                      <td>{(size(a.prefix) - PLATFORM[platform].reserved).toLocaleString()}</td>
                      <td className="muted">{a.hosts}</td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
          <div className="tool-actions">
            <button type="button" className="btn sm" onClick={() => copy('csv')}>{copied === 'csv' ? 'Copied ✓' : 'Copy CSV'}</button>
            {platform !== 'generic' && <button type="button" className="btn sm ghost" onClick={() => copy('tf')}>{copied === 'tf' ? 'Copied ✓' : 'Copy Terraform'}</button>}
          </div>
        </>
      )}
    </div>
  )
}
