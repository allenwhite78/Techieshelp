/** Capture and display filters for tcpdump, Wireshark, tshark and Windows pktmon from one set of choices. */

export type Dir = 'either' | 'src' | 'dst'
export type Proto = 'any' | 'tcp' | 'udp' | 'icmp' | 'icmp6' | 'arp'
export type Inputs = {
  hosts: string // space or comma separated IPs or names
  hostDir: Dir
  net: string // CIDR
  ports: string // "443, 8000-8080"
  portDir: Dir
  proto: Proto
  synOnly: boolean
  rstOnly: boolean
  excludeSsh: boolean
  vlan: boolean
  iface: string
  count: number
  snaplen: number
  file: string
}

export const DEFAULTS: Inputs = { hosts: '192.0.2.10', hostDir: 'either', net: '', ports: '443', portDir: 'either', proto: 'tcp', synOnly: false, rstOnly: false, excludeSsh: true, vlan: false, iface: 'eth0', count: 0, snaplen: 0, file: '' }

export type Issue = { field: keyof Inputs; msg: string }
const IPV4 = /^(\d{1,3})(\.\d{1,3}){3}$/
const HOST = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i
const IPV6 = /^[0-9a-f:]+$/i

export const list = (s: string) => s.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean)
export function ports(s: string): { lo: number; hi: number }[] | null {
  const out: { lo: number; hi: number }[] = []
  for (const p of list(s)) {
    const m = p.match(/^(\d{1,5})(?:-(\d{1,5}))?$/)
    if (!m) return null
    const lo = Number(m[1]); const hi = Number(m[2] ?? m[1])
    if (lo < 1 || hi > 65535 || hi < lo) return null
    out.push({ lo, hi })
  }
  return out
}

export function check(i: Inputs): Issue[] {
  const out: Issue[] = []
  for (const h of list(i.hosts)) if (!(IPV4.test(h) && h.split('.').every((o) => Number(o) <= 255)) && !(h.includes(':') && IPV6.test(h)) && !HOST.test(h)) out.push({ field: 'hosts', msg: `“${h}” isn’t an IP address or host name` })
  if (i.net && !/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/.test(i.net.trim())) out.push({ field: 'net', msg: 'Use CIDR notation, e.g. 10.0.0.0/24' })
  if (ports(i.ports) === null) out.push({ field: 'ports', msg: 'Ports are numbers 1–65535 or ranges such as 8000-8080' })
  if ((i.synOnly || i.rstOnly) && i.proto !== 'tcp') out.push({ field: 'proto', msg: 'TCP flags need the protocol set to TCP' })
  if (!/^[\w.:-]*$/.test(i.iface)) out.push({ field: 'iface', msg: 'Interface names are letters, numbers, dots and dashes' })
  if (i.file && !/^[\w./-]+$/.test(i.file)) out.push({ field: 'file', msg: 'Use a simple file name such as capture.pcap' })
  return out
}

const dirWord = (d: Dir) => (d === 'either' ? '' : `${d} `)
const orJoin = (xs: string[]) => (xs.length > 1 ? `(${xs.join(' or ')})` : xs[0])

/** BPF capture filter (tcpdump, Wireshark capture filter, tshark -f). */
export function bpf(i: Inputs): string {
  const parts: string[] = []
  if (i.vlan) parts.push('vlan')
  if (i.proto !== 'any') parts.push(i.proto === 'icmp6' ? 'icmp6' : i.proto)
  const hs = list(i.hosts)
  if (hs.length) parts.push(orJoin(hs.map((h) => `${dirWord(i.hostDir)}host ${h}`)))
  if (i.net.trim()) parts.push(`net ${i.net.trim()}`)
  const ps = ports(i.ports) ?? []
  if (ps.length && i.proto !== 'icmp' && i.proto !== 'icmp6' && i.proto !== 'arp') parts.push(orJoin(ps.map((p) => (p.lo === p.hi ? `${dirWord(i.portDir)}port ${p.lo}` : `${dirWord(i.portDir)}portrange ${p.lo}-${p.hi}`))))
  if (i.synOnly) parts.push("tcp[tcpflags] & (tcp-syn|tcp-ack) == tcp-syn")
  if (i.rstOnly) parts.push('tcp[tcpflags] & tcp-rst != 0')
  if (i.excludeSsh) parts.push('not port 22')
  return parts.join(' and ')
}

/** Wireshark display filter (different syntax from capture filters). */
export function display(i: Inputs): string {
  const parts: string[] = []
  if (i.proto !== 'any') parts.push(i.proto === 'icmp6' ? 'icmpv6' : i.proto)
  const hs = list(i.hosts)
  const field = (d: Dir, v6: boolean) => `${v6 ? 'ipv6' : 'ip'}.${d === 'src' ? 'src' : d === 'dst' ? 'dst' : 'addr'}`
  if (hs.length) parts.push(orJoin(hs.map((h) => (IPV4.test(h) || h.includes(':') ? `${field(i.hostDir, h.includes(':'))} == ${h}` : `ip.host == "${h}"`))))
  if (i.net.trim()) parts.push(`ip.addr == ${i.net.trim()}`)
  const ps = ports(i.ports) ?? []
  const pf = i.proto === 'udp' ? 'udp' : 'tcp'
  const pField = i.portDir === 'src' ? 'srcport' : i.portDir === 'dst' ? 'dstport' : 'port'
  if (ps.length && ['any', 'tcp', 'udp'].includes(i.proto)) {
    const one = (proto: string) => ps.map((p) => (p.lo === p.hi ? `${proto}.${pField} == ${p.lo}` : `${proto}.${pField} in {${p.lo}..${p.hi}}`))
    parts.push(orJoin(i.proto === 'any' ? [...one('tcp'), ...one('udp')] : one(pf)))
  }
  if (i.synOnly) parts.push('tcp.flags.syn == 1 && tcp.flags.ack == 0')
  if (i.rstOnly) parts.push('tcp.flags.reset == 1')
  if (i.excludeSsh) parts.push('!(tcp.port == 22)')
  return parts.join(' && ')
}

export function tcpdump(i: Inputs): string {
  const f = bpf(i)
  const args = ['sudo tcpdump', `-i ${i.iface || 'any'}`, '-nn']
  if (i.count > 0) args.push(`-c ${i.count}`)
  if (i.snaplen > 0) args.push(`-s ${i.snaplen}`)
  if (i.file) args.push(`-w ${i.file}`)
  else args.push('-v')
  return `${args.join(' ')}${f ? ` '${f}'` : ''}`
}

export function tshark(i: Inputs): string {
  const f = bpf(i)
  return `tshark -i ${i.iface || 'any'}${i.count > 0 ? ` -c ${i.count}` : ''}${f ? ` -f "${f}"` : ''}${i.file ? ` -w ${i.file}` : ''}`
}

/** Windows built-in pktmon (Windows 10 2004+ / Server 2022). Filters are simpler than BPF. */
export function pktmon(i: Inputs): string {
  const out = ['# Run in an elevated PowerShell or Command Prompt', 'pktmon filter remove']
  const hs = list(i.hosts).filter((h) => IPV4.test(h) || h.includes(':'))
  const ps = (ports(i.ports) ?? []).filter((p) => p.lo === p.hi)
  const tr = i.proto === 'tcp' ? ' -t TCP' : i.proto === 'udp' ? ' -t UDP' : i.proto === 'icmp' ? ' -t ICMP' : ''
  const flags = i.synOnly ? ' SYN' : i.rstOnly ? ' RST' : ''
  if (!hs.length && !ps.length) out.push(`pktmon filter add capture${tr}${flags}`)
  for (const h of hs.length ? hs : ['']) for (const p of ps.length ? ps : [null]) {
    out.push(`pktmon filter add ${(h || 'all').replace(/[.:]/g, '-')}${p ? `-${p.lo}` : ''}${h ? ` -i ${h}` : ''}${tr}${flags}${p ? ` -p ${p.lo}` : ''}`)
  }
  out.push(`pktmon start --capture --comp nics --pkt-size ${i.snaplen || 0}${i.file ? ` --file-name ${i.file.replace(/\.pcap(ng)?$/, '')}.etl` : ''}`)
  out.push('# reproduce the problem, then:', 'pktmon stop', `pktmon etl2pcap ${i.file ? i.file.replace(/\.pcap(ng)?$/, '') : 'PktMon'}.etl --out capture.pcapng`)
  if ((ports(i.ports) ?? []).some((p) => p.lo !== p.hi)) out.push('# Note: pktmon filters take single ports, so port ranges were left out.')
  return out.join('\n')
}

export function explain(i: Inputs): string[] {
  const out: string[] = []
  if (i.proto !== 'any') out.push(`Only ${i.proto.toUpperCase()} packets.`)
  const hs = list(i.hosts)
  if (hs.length) out.push(`${i.hostDir === 'src' ? 'Sent from' : i.hostDir === 'dst' ? 'Sent to' : 'To or from'} ${hs.join(' or ')}.`)
  if (i.net.trim()) out.push(`Within ${i.net.trim()}.`)
  const ps = ports(i.ports) ?? []
  if (ps.length) out.push(`${i.portDir === 'src' ? 'From' : i.portDir === 'dst' ? 'To' : 'On'} port${ps.length > 1 || ps[0].lo !== ps[0].hi ? 's' : ''} ${ps.map((p) => (p.lo === p.hi ? p.lo : `${p.lo}–${p.hi}`)).join(', ')}.`)
  if (i.synOnly) out.push('Only new connection attempts (SYN without ACK).')
  if (i.rstOnly) out.push('Only resets (RST), which shows refused or killed connections.')
  if (i.excludeSsh) out.push('Excludes port 22 so your own SSH session doesn’t flood the capture.')
  return out
}
