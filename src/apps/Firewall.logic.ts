/** Translate one firewall rule (and optional port-forward NAT) into several platforms’ syntax. */

export type Rule = {
  name: string
  action: 'allow' | 'deny'
  direction: 'in' | 'out'
  scope: 'host' | 'gateway' // host firewall vs traffic passing through a router/firewall
  proto: 'tcp' | 'udp' | 'icmp' | 'any'
  src: string // comma-separated IPv4 / CIDR / any
  dst: string
  ports: string // e.g. "443, 8000-8100"
  log: boolean
  nat: boolean
  natPublicIp: string
  natPublicPort: string
  natPrivateIp: string
  natPrivatePort: string
}

export const DEFAULTS: Rule = { name: 'allow-https-to-web', action: 'allow', direction: 'in', scope: 'host', proto: 'tcp', src: 'any', dst: '10.0.1.10', ports: '443, 8443', log: false, nat: false, natPublicIp: '203.0.113.10', natPublicPort: '443', natPrivateIp: '10.0.1.10', natPrivatePort: '443' }

export type Addr = { any: true } | { any: false; ip: string; prefix: number }
export type PortRange = { from: number; to: number }

export function parseAddrs(s: string): { ok: Addr[]; bad: string[] } {
  const parts = s.split(/[,\s]+/).map((x) => x.trim()).filter(Boolean)
  if (!parts.length || parts.some((p) => /^(any|\*|0\.0\.0\.0\/0)$/i.test(p))) return { ok: [{ any: true }], bad: [] }
  const ok: Addr[] = [], bad: string[] = []
  for (const p of parts) {
    const m = p.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/)
    if (!m || m.slice(1, 5).some((o) => +o > 255) || (m[5] !== undefined && +m[5] > 32)) { bad.push(p); continue }
    ok.push({ any: false, ip: m.slice(1, 5).join('.'), prefix: m[5] === undefined ? 32 : +m[5] })
  }
  return { ok, bad }
}

export function parsePorts(s: string): { ok: PortRange[]; bad: string[] } {
  const parts = s.split(/[,\s]+/).map((x) => x.trim()).filter(Boolean)
  const ok: PortRange[] = [], bad: string[] = []
  for (const p of parts) {
    const m = p.match(/^(\d{1,5})(?:\s*[-:]\s*(\d{1,5}))?$/)
    const from = m ? +m[1] : NaN, to = m && m[2] ? +m[2] : from
    if (!m || from < 1 || to > 65535 || to < from) { bad.push(p); continue }
    ok.push({ from, to })
  }
  return { ok, bad }
}

export const cidr = (a: Addr) => (a.any ? 'any' : a.prefix === 32 ? a.ip : `${a.ip}/${a.prefix}`)
const mask = (prefix: number) => [24, 16, 8, 0].map((sh) => ((prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0) >>> sh) & 255).join('.')
const pr = (p: PortRange, sep = '-') => (p.from === p.to ? String(p.from) : `${p.from}${sep}${p.to}`)
const safeName = (s: string) => s.trim().replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'rule'

export function validate(r: Rule): Record<string, string> {
  const e: Record<string, string> = {}
  const s = parseAddrs(r.src), d = parseAddrs(r.dst), p = parsePorts(r.ports)
  if (s.bad.length) e.src = `Not IPv4 addresses or CIDR: ${s.bad.join(', ')}`
  if (d.bad.length) e.dst = `Not IPv4 addresses or CIDR: ${d.bad.join(', ')}`
  if ((r.proto === 'tcp' || r.proto === 'udp') && p.bad.length) e.ports = `Not valid ports: ${p.bad.join(', ')}`
  if (r.nat) {
    if (parseAddrs(r.natPublicIp).bad.length || /\//.test(r.natPublicIp)) e.natPublicIp = 'A single public IPv4 address'
    if (parseAddrs(r.natPrivateIp).bad.length || /\//.test(r.natPrivateIp)) e.natPrivateIp = 'A single private IPv4 address'
    if (parsePorts(r.natPublicPort).ok.length !== 1 || parsePorts(r.natPublicPort).bad.length) e.natPublicPort = 'One port'
    if (parsePorts(r.natPrivatePort).ok.length !== 1 || parsePorts(r.natPrivatePort).bad.length) e.natPrivatePort = 'One port'
  }
  return e
}

type Ctx = { r: Rule; src: Addr[]; dst: Addr[]; ports: PortRange[]; hasPorts: boolean; name: string }
const ctx = (r: Rule): Ctx => {
  const ports = parsePorts(r.ports).ok
  return { r, src: parseAddrs(r.src).ok, dst: parseAddrs(r.dst).ok, ports, hasPorts: (r.proto === 'tcp' || r.proto === 'udp') && ports.length > 0, name: safeName(r.name) }
}
const each = <T, U>(a: T[], b: U[]) => a.flatMap((x) => b.map((y) => [x, y] as const))

export function iptables(r: Rule): string {
  const c = ctx(r)
  const chain = r.scope === 'gateway' ? 'FORWARD' : r.direction === 'in' ? 'INPUT' : 'OUTPUT'
  const target = r.action === 'allow' ? 'ACCEPT' : 'DROP'
  const proto = r.proto === 'any' ? '' : ` -p ${r.proto}`
  const ports = c.hasPorts ? (c.ports.length === 1 && c.ports[0].from === c.ports[0].to ? ` --dport ${c.ports[0].from}` : ` -m multiport --dports ${c.ports.map((p) => pr(p, ':')).join(',')}`) : ''
  const lines = each(c.src, c.dst).flatMap(([s, d]) => {
    const base = `iptables -A ${chain}${proto}${s.any ? '' : ` -s ${cidr(s)}`}${d.any ? '' : ` -d ${cidr(d)}`}${ports}${r.proto === 'tcp' ? ' -m conntrack --ctstate NEW' : ''}`
    return [...(r.log ? [`${base} -j LOG --log-prefix "${c.name}: "`] : []), `${base} -m comment --comment "${c.name}" -j ${target}`]
  })
  if (r.nat) lines.push('', '# Port forward', `iptables -t nat -A PREROUTING -p ${r.proto === 'udp' ? 'udp' : 'tcp'} -d ${r.natPublicIp} --dport ${r.natPublicPort} -j DNAT --to-destination ${r.natPrivateIp}:${r.natPrivatePort}`, `iptables -A FORWARD -p ${r.proto === 'udp' ? 'udp' : 'tcp'} -d ${r.natPrivateIp} --dport ${r.natPrivatePort} -m conntrack --ctstate NEW -j ACCEPT`, '# Make permanent: iptables-save > /etc/iptables/rules.v4')
  return lines.join('\n')
}

export function nftables(r: Rule): string {
  const c = ctx(r)
  const chain = r.scope === 'gateway' ? 'forward' : r.direction === 'in' ? 'input' : 'output'
  const set = (a: Addr[]) => (a.length === 1 ? cidr(a[0]) : `{ ${a.map(cidr).join(', ')} }`)
  const parts = [`nft add rule inet filter ${chain}`]
  if (!c.src[0].any) parts.push(`ip saddr ${set(c.src)}`)
  if (!c.dst[0].any) parts.push(`ip daddr ${set(c.dst)}`)
  if (c.hasPorts) parts.push(`${r.proto} dport ${c.ports.length === 1 ? pr(c.ports[0]) : `{ ${c.ports.map((p) => pr(p)).join(', ')} }`}`)
  else if (r.proto === 'icmp') parts.push('ip protocol icmp')
  else if (r.proto !== 'any') parts.push(`meta l4proto ${r.proto}`)
  if (r.log) parts.push(`log prefix "${c.name}: "`)
  parts.push(r.action === 'allow' ? 'accept' : 'drop', `comment "${c.name}"`)
  const out = [parts.join(' ')]
  if (r.nat) out.push('', '# Port forward', `nft add rule ip nat prerouting ip daddr ${r.natPublicIp} ${r.proto === 'udp' ? 'udp' : 'tcp'} dport ${r.natPublicPort} dnat to ${r.natPrivateIp}:${r.natPrivatePort}`)
  return out.join('\n')
}

export function ufw(r: Rule): string {
  const c = ctx(r)
  if (r.scope === 'gateway') return '# ufw is a host firewall; use ufw route rules or nftables for traffic passing through.\n' + each(c.src, c.dst).map(([s, d]) => `ufw route ${r.action} ${r.proto === 'any' || r.proto === 'icmp' ? '' : `proto ${r.proto} `}from ${s.any ? 'any' : cidr(s)} to ${d.any ? 'any' : cidr(d)}${c.hasPorts ? ` port ${c.ports.map((p) => pr(p, ':')).join(',')}` : ''}`).join('\n')
  if (r.proto === 'icmp') return '# ufw has no ICMP rules on the command line: edit /etc/ufw/before.rules'
  return each(c.src, c.dst).map(([s, d]) => `ufw ${r.action === 'allow' ? 'allow' : 'deny'} ${r.direction === 'out' ? 'out ' : ''}${r.log ? 'log ' : ''}${r.proto === 'any' ? '' : `proto ${r.proto} `}from ${s.any ? 'any' : cidr(s)} to ${d.any ? 'any' : cidr(d)}${c.hasPorts ? ` port ${c.ports.map((p) => pr(p, ':')).join(',')}` : ''} comment '${c.name}'`).join('\n')
}

export function windows(r: Rule): string {
  const c = ctx(r)
  const inbound = r.direction === 'in'
  const remote = inbound ? c.src : c.dst, local = inbound ? c.dst : c.src
  const list = (a: Addr[]) => a.map((x) => `'${cidr(x)}'`).join(',')
  const p = [`New-NetFirewallRule -DisplayName '${r.name.replace(/'/g, "''") || c.name}'`, `-Direction ${inbound ? 'Inbound' : 'Outbound'}`, `-Action ${r.action === 'allow' ? 'Allow' : 'Block'}`, `-Protocol ${r.proto === 'any' ? 'Any' : r.proto === 'icmp' ? 'ICMPv4' : r.proto.toUpperCase()}`]
  if (c.hasPorts) p.push(`-${inbound ? 'LocalPort' : 'RemotePort'} ${c.ports.map((x) => pr(x)).join(',')}`)
  if (!remote[0].any) p.push(`-RemoteAddress ${list(remote)}`)
  if (!local[0].any) p.push(`-LocalAddress ${list(local)}`)
  p.push('-Profile Any')
  const out = [p.join(' `\n  ')]
  if (r.nat) out.push('', '# Windows port forwarding (TCP only, uses the IP Helper service)', `netsh interface portproxy add v4tov4 listenaddress=${r.natPublicIp} listenport=${r.natPublicPort} connectaddress=${r.natPrivateIp} connectport=${r.natPrivatePort}`)
  if (r.scope === 'gateway') out.unshift('# Windows Firewall filters traffic to and from this host only.')
  return out.join('\n')
}

export function asa(r: Rule): string {
  const c = ctx(r)
  const acl = r.direction === 'in' ? 'OUTSIDE_IN' : 'INSIDE_OUT'
  const addr = (a: Addr) => (a.any ? 'any' : a.prefix === 32 ? `host ${a.ip}` : `${a.ip} ${mask(a.prefix)}`)
  const proto = r.proto === 'any' ? 'ip' : r.proto
  const svc = (p: PortRange) => (p.from === p.to ? ` eq ${p.from}` : ` range ${p.from} ${p.to}`)
  const lines = [`! ${c.name}`]
  for (const [s, d] of each(c.src, c.dst)) {
    if (c.hasPorts) for (const p of c.ports) lines.push(`access-list ${acl} extended ${r.action === 'allow' ? 'permit' : 'deny'} ${proto} ${addr(s)} ${addr(d)}${svc(p)}${r.log ? ' log' : ''}`)
    else lines.push(`access-list ${acl} extended ${r.action === 'allow' ? 'permit' : 'deny'} ${proto} ${addr(s)} ${addr(d)}${r.log ? ' log' : ''}`)
  }
  lines.push(`access-group ${acl} ${r.direction === 'in' ? 'in interface outside' : 'in interface inside'}`)
  if (r.nat) lines.push('!', '! Port forward (static PAT); the ACL above should allow the private IP', `object network SRV-${r.natPrivateIp.replace(/\./g, '-')}`, ` host ${r.natPrivateIp}`, ` nat (inside,outside) static ${r.natPublicIp} service ${r.proto === 'udp' ? 'udp' : 'tcp'} ${r.natPrivatePort} ${r.natPublicPort}`)
  return lines.join('\n')
}

export function pf(r: Rule): string {
  const c = ctx(r)
  const list = (a: Addr[]) => (a[0].any ? 'any' : a.length === 1 ? cidr(a[0]) : `{ ${a.map(cidr).join(', ')} }`)
  const ports = c.hasPorts ? ` port ${c.ports.length === 1 ? pr(c.ports[0], ':') : `{ ${c.ports.map((p) => pr(p, ':')).join(', ')} }`}` : ''
  const line = `${r.action === 'allow' ? 'pass' : 'block'} ${r.direction}${r.log ? ' log' : ''} quick${r.proto === 'any' ? '' : ` proto ${r.proto}`} from ${list(c.src)} to ${list(c.dst)}${ports}${r.action === 'allow' && r.proto === 'tcp' ? ' keep state' : ''} label "${c.name}"`
  const out = ['# pf.conf (pfSense / OPNsense use the same engine; add it in the GUI under Firewall → Rules)', line]
  if (r.nat) out.push('', `rdr pass on $ext_if proto ${r.proto === 'udp' ? 'udp' : 'tcp'} from any to ${r.natPublicIp} port ${r.natPublicPort} -> ${r.natPrivateIp} port ${r.natPrivatePort}`)
  return out.join('\n')
}

export function azureNsg(r: Rule): string {
  const c = ctx(r)
  const list = (a: Addr[]) => (a[0].any ? "'*'" : a.map((x) => cidr(x)).join(' '))
  return [
    `az network nsg rule create --resource-group <rg> --nsg-name <nsg> --name ${c.name} --priority 200 \\`,
    `  --direction ${r.direction === 'in' ? 'Inbound' : 'Outbound'} --access ${r.action === 'allow' ? 'Allow' : 'Deny'} --protocol ${r.proto === 'any' ? "'*'" : r.proto === 'icmp' ? 'Icmp' : r.proto === 'tcp' ? 'Tcp' : 'Udp'} \\`,
    `  --source-address-prefixes ${list(c.src)} --source-port-ranges '*' \\`,
    `  --destination-address-prefixes ${list(c.dst)} --destination-port-ranges ${c.hasPorts ? c.ports.map((p) => pr(p)).join(' ') : "'*'"}`,
    ...(r.nat ? ['', '# Port forwarding in Azure: an Azure Load Balancer inbound NAT rule or Azure Firewall DNAT rule'] : []),
  ].join('\n')
}

export function awsSg(r: Rule): string {
  const c = ctx(r)
  const kind = r.direction === 'in' ? 'ingress' : 'egress'
  const proto = r.proto === 'any' ? '-1' : r.proto
  const cidrs = (r.direction === 'in' ? c.src : c.dst).map((a) => (a.any ? '0.0.0.0/0' : `${a.ip}/${a.prefix}`))
  const ranges: (PortRange | null)[] = c.hasPorts ? c.ports : [null]
  if (r.action === 'deny') {
    return ['# Security groups only allow; use a network ACL to deny', ...cidrs.flatMap((cd, i) => ranges.map((p, j) => `aws ec2 create-network-acl-entry --network-acl-id <acl-id> --${kind} --rule-number ${100 + i * 10 + j} --protocol ${proto === 'icmp' ? '1' : proto} ${p ? `--port-range From=${p.from},To=${p.to} ` : ''}--cidr-block ${cd} --rule-action deny`))].join('\n')
  }
  return ranges.map((p) => `aws ec2 authorize-security-group-${kind} --group-id <sg-id> --ip-permissions 'IpProtocol=${proto}${p ? `,FromPort=${p.from},ToPort=${p.to}` : proto === 'icmp' ? ',FromPort=-1,ToPort=-1' : ''},IpRanges=[${cidrs.map((cd) => `{CidrIp=${cd},Description="${c.name}"}`).join(',')}]'`).join('\n')
}

export const TARGETS = [
  { key: 'iptables', label: 'iptables', fn: iptables },
  { key: 'nftables', label: 'nftables', fn: nftables },
  { key: 'ufw', label: 'ufw', fn: ufw },
  { key: 'windows', label: 'Windows Firewall', fn: windows },
  { key: 'asa', label: 'Cisco ASA', fn: asa },
  { key: 'pf', label: 'pfSense / pf', fn: pf },
  { key: 'nsg', label: 'Azure NSG', fn: azureNsg },
  { key: 'aws', label: 'AWS security group', fn: awsSg },
] as const
