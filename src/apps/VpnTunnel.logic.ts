/** Matching IKE/IPsec settings for both ends of a site-to-site VPN, with per-platform checks. Pure functions. */

export type Platform = 'azure' | 'aws' | 'fortigate' | 'paloalto' | 'cisco' | 'strongswan' | 'pfsense'
export type Enc = 'aes256gcm' | 'aes128gcm' | 'aes256' | 'aes128'
export type Integ = 'sha512' | 'sha384' | 'sha256' | 'sha1'
export type Dh = 14 | 19 | 20 | 21 | 24
export type Side = { platform: Platform; name: string; publicIp: string; subnets: string }
export type Inputs = { a: Side; b: Side; ike: 1 | 2; p1Enc: Enc; p1Integ: Integ; dh: Dh; p1Life: number; p2Enc: Enc; p2Integ: Integ; pfs: Dh | 0; p2Life: number }

export const PLATFORMS: Record<Platform, string> = { azure: 'Azure VPN Gateway', aws: 'AWS Site-to-Site VPN', fortigate: 'FortiGate', paloalto: 'Palo Alto', cisco: 'Cisco IOS-XE', strongswan: 'strongSwan (Linux)', pfsense: 'pfSense / OPNsense' }

export const DEFAULTS: Inputs = {
  a: { platform: 'azure', name: 'azure-hub', publicIp: '203.0.113.10', subnets: '10.10.0.0/16' },
  b: { platform: 'fortigate', name: 'london-office', publicIp: '198.51.100.20', subnets: '192.168.10.0/24' },
  ike: 2, p1Enc: 'aes256gcm', p1Integ: 'sha384', dh: 20, p1Life: 28800, p2Enc: 'aes256gcm', p2Integ: 'sha256', pfs: 20, p2Life: 3600,
}

type Caps = { dh: Dh[]; pfs: (Dh | 0)[]; enc: Enc[]; integ: Integ[]; p1Life?: [number, number]; p2Life?: [number, number]; fixedP1?: number; ike: (1 | 2)[] }
const ALL_DH: Dh[] = [14, 19, 20, 21, 24]
const ALL_ENC: Enc[] = ['aes256gcm', 'aes128gcm', 'aes256', 'aes128']
const ALL_INT: Integ[] = ['sha512', 'sha384', 'sha256', 'sha1']

/** What each platform accepts (last checked Dec 2026 against vendor documentation). */
export const CAPS: Record<Platform, Caps> = {
  azure: { dh: [14, 19, 20, 24], pfs: [0, 14, 19, 20, 24], enc: ALL_ENC, integ: ['sha384', 'sha256', 'sha1'], fixedP1: 28800, p2Life: [300, 172799], ike: [1, 2] },
  aws: { dh: ALL_DH, pfs: ALL_DH, enc: ALL_ENC, integ: ALL_INT, p1Life: [900, 28800], p2Life: [900, 3600], ike: [1, 2] },
  fortigate: { dh: ALL_DH, pfs: [0, ...ALL_DH], enc: ALL_ENC, integ: ALL_INT, p1Life: [120, 172800], p2Life: [120, 172800], ike: [1, 2] },
  paloalto: { dh: [14, 19, 20, 21], pfs: [0, 14, 19, 20, 21], enc: ALL_ENC, integ: ALL_INT, p1Life: [180, 65535 * 60], p2Life: [180, 65535 * 60], ike: [1, 2] },
  cisco: { dh: ALL_DH, pfs: [0, ...ALL_DH], enc: ALL_ENC, integ: ALL_INT, p1Life: [120, 86400], p2Life: [120, 86400], ike: [1, 2] },
  strongswan: { dh: ALL_DH, pfs: [0, ...ALL_DH], enc: ALL_ENC, integ: ALL_INT, ike: [1, 2] },
  pfsense: { dh: ALL_DH, pfs: [0, ...ALL_DH], enc: ALL_ENC, integ: ALL_INT, ike: [1, 2] },
}

export type Issue = { level: 'error' | 'warn'; msg: string; field?: string }
const isGcm = (e: Enc) => e.endsWith('gcm')
const bits = (e: Enc) => (e.startsWith('aes256') ? 256 : 128)

const OCTETS = /^(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}$/
const isCidr = (x: string) => { const [ip, p, more] = x.split('/'); return OCTETS.test(ip) && /^\d{1,2}$/.test(p ?? '') && Number(p) <= 32 && more === undefined }
/** First and last address of a network, as numbers. */
const span = (x: string): [number, number] => { const [ip, p] = x.split('/'); const size = 2 ** (32 - Number(p)); const n = ip.split('.').reduce((a, o) => a * 256 + Number(o), 0); const from = Math.floor(n / size) * size; return [from, from + size - 1] }

export function check(i: Inputs): Issue[] {
  const out: Issue[] = []
  for (const side of [i.a, i.b]) {
    const c = CAPS[side.platform]
    const n = PLATFORMS[side.platform]
    if (!c.ike.includes(i.ike)) out.push({ level: 'error', msg: `${n} doesn’t support IKEv${i.ike}.` })
    if (!c.dh.includes(i.dh)) out.push({ level: 'error', field: 'dh', msg: `${n} doesn’t support DH group ${i.dh} for phase 1.` })
    if (!c.pfs.includes(i.pfs)) out.push({ level: 'error', field: 'pfs', msg: i.pfs === 0 ? `${n} always uses PFS; choose a phase 2 DH group.` : `${n} doesn’t support PFS group ${i.pfs}.` })
    if (!c.integ.includes(i.p1Integ)) out.push({ level: 'error', field: 'p1Integ', msg: `${n} doesn’t offer ${i.p1Integ.toUpperCase()} for IKE.` })
    if (c.fixedP1 && i.p1Life !== c.fixedP1) out.push({ level: 'error', field: 'p1Life', msg: `${n} uses a fixed IKE SA lifetime of ${c.fixedP1} seconds; set phase 1 to ${c.fixedP1}.` })
    if (c.p1Life && (i.p1Life < c.p1Life[0] || i.p1Life > c.p1Life[1])) out.push({ level: 'error', field: 'p1Life', msg: `${n} accepts a phase 1 lifetime of ${c.p1Life[0]}–${c.p1Life[1]} seconds.` })
    if (c.p2Life && (i.p2Life < c.p2Life[0] || i.p2Life > c.p2Life[1])) out.push({ level: 'error', field: 'p2Life', msg: `${n} accepts a phase 2 lifetime of ${c.p2Life[0]}–${c.p2Life[1]} seconds.` })
    if (!OCTETS.test(side.publicIp.trim())) out.push({ level: 'error', field: 'ip', msg: `Enter the public IPv4 address for ${side.name || n}.` })
    if (!cidrs(side.subnets).length || cidrs(side.subnets).some((x) => !isCidr(x))) out.push({ level: 'error', field: 'subnets', msg: `Enter the networks behind ${side.name || n} in CIDR form.` })
  }
  if (i.ike === 1 && isGcm(i.p1Enc)) out.push({ level: 'error', field: 'p1Enc', msg: 'AES-GCM in phase 1 needs IKEv2.' })
  if (i.ike === 1) out.push({ level: 'warn', msg: 'IKEv1 is legacy. Use IKEv2 unless one end can’t.' })
  if (i.dh === 14 || i.pfs === 14) out.push({ level: 'warn', msg: 'DH group 14 (2048-bit MODP) is the minimum; group 19 or 20 (elliptic curve) is stronger and faster.' })
  if (i.p1Integ === 'sha1' || (!isGcm(i.p2Enc) && i.p2Integ === 'sha1')) out.push({ level: 'warn', msg: 'SHA-1 is deprecated; use SHA-256 or better.' })
  if (i.pfs === 0) out.push({ level: 'warn', msg: 'Without PFS, one compromised IKE key exposes all past phase 2 traffic.' })
  for (const x of cidrs(i.a.subnets).filter(isCidr)) for (const y of cidrs(i.b.subnets).filter(isCidr)) {
    const [a, b] = [span(x), span(y)]
    if (a[0] <= b[1] && b[0] <= a[1]) out.push({ level: 'error', field: 'subnets', msg: x === y ? `${x} is on both sides. The networks at each end must not overlap.` : `${x} and ${y} overlap. The networks at each end must not.` })
  }
  return out
}

export const cidrs = (s: string) => s.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean)

/** A strong random pre-shared key (browser crypto). */
export function psk(len = 40): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  const buf = new Uint32Array(len)
  crypto.getRandomValues(buf)
  return Array.from(buf, (n) => chars[n % chars.length]).join('')
}

const AZ_ENC: Record<Enc, string> = { aes256gcm: 'GCMAES256', aes128gcm: 'GCMAES128', aes256: 'AES256', aes128: 'AES128' }
const AZ_INT: Record<Integ, string> = { sha512: 'SHA512', sha384: 'SHA384', sha256: 'SHA256', sha1: 'SHA1' }
const AZ_DH: Record<number, string> = { 14: 'DHGroup14', 19: 'ECP256', 20: 'ECP384', 24: 'DHGroup24' }
const AZ_PFS: Record<number, string> = { 0: 'None', 14: 'PFS2048', 19: 'ECP256', 20: 'ECP384', 24: 'PFS24' }
const AWS_ENC: Record<Enc, string> = { aes256gcm: 'AES256-GCM-16', aes128gcm: 'AES128-GCM-16', aes256: 'AES256', aes128: 'AES128' }
const AWS_INT: Record<Integ, string> = { sha512: 'SHA2-512', sha384: 'SHA2-384', sha256: 'SHA2-256', sha1: 'SHA1' }
const SW_DH: Record<number, string> = { 14: 'modp2048', 19: 'ecp256', 20: 'ecp384', 21: 'ecp521', 24: 'modp2048s256' }
const swEnc = (e: Enc) => (isGcm(e) ? `aes${bits(e)}gcm16` : `aes${bits(e)}`)

function azure(i: Inputs, me: Side, peer: Side) {
  const ipsecInteg = isGcm(i.p2Enc) ? AZ_ENC[i.p2Enc] : AZ_INT[i.p2Integ]
  return [
    `# ${PLATFORMS.azure}: local network gateway for ${peer.name}, then a connection with a custom IPsec policy`,
    `$rg = "rg-network"; $loc = "uksouth"`,
    `$lng = New-AzLocalNetworkGateway -Name "lng-${peer.name}" -ResourceGroupName $rg -Location $loc -GatewayIpAddress "${peer.publicIp}" -AddressPrefix @(${cidrs(peer.subnets).map((c) => `"${c}"`).join(', ')})`,
    `$vng = Get-AzVirtualNetworkGateway -Name "vgw-${me.name}" -ResourceGroupName $rg`,
    `$policy = New-AzIpsecPolicy -IkeEncryption ${AZ_ENC[i.p1Enc]} -IkeIntegrity ${AZ_INT[i.p1Integ]} -DhGroup ${AZ_DH[i.dh] ?? 'UNSUPPORTED'} -IpsecEncryption ${AZ_ENC[i.p2Enc]} -IpsecIntegrity ${ipsecInteg} -PfsGroup ${AZ_PFS[i.pfs] ?? 'UNSUPPORTED'} -SALifeTimeSeconds ${i.p2Life} -SADataSizeKilobytes 102400000`,
    `New-AzVirtualNetworkGatewayConnection -Name "cn-${peer.name}" -ResourceGroupName $rg -Location $loc -VirtualNetworkGateway1 $vng -LocalNetworkGateway2 $lng -ConnectionType IPsec -ConnectionProtocol IKEv${i.ike} -SharedKey "<pre-shared key>" -IpsecPolicies $policy`,
  ].join('\n')
}

function aws(i: Inputs, _me: Side, peer: Side) {
  const opt = [
    `Phase1EncryptionAlgorithms=[{Value=${AWS_ENC[i.p1Enc]}}]`, `Phase1IntegrityAlgorithms=[{Value=${AWS_INT[i.p1Integ]}}]`, `Phase1DHGroupNumbers=[{Value=${i.dh}}]`, `Phase1LifetimeSeconds=${i.p1Life}`,
    `Phase2EncryptionAlgorithms=[{Value=${AWS_ENC[i.p2Enc]}}]`, `Phase2IntegrityAlgorithms=[{Value=${AWS_INT[i.p2Integ]}}]`, `Phase2DHGroupNumbers=[{Value=${i.pfs || 14}}]`, `Phase2LifetimeSeconds=${i.p2Life}`,
    `IKEVersions=[{Value=ikev${i.ike}}]`, 'PreSharedKey=<pre-shared key>',
  ].join(',')
  return [
    `# ${PLATFORMS.aws}: customer gateway for ${peer.name}, then the VPN connection with matching tunnel options`,
    `aws ec2 create-customer-gateway --type ipsec.1 --ip-address ${peer.publicIp} --bgp-asn 65000 --tag-specifications 'ResourceType=customer-gateway,Tags=[{Key=Name,Value=${peer.name}}]'`,
    `aws ec2 create-vpn-connection --type ipsec.1 --customer-gateway-id cgw-0123456789abcdef0 --vpn-gateway-id vgw-0123456789abcdef0 \\`,
    `  --options '{"StaticRoutesOnly":true,"TunnelOptions":[{${awsJson(i)}},{${awsJson(i)}}]}'`,
    ...cidrs(peer.subnets).map((c) => `aws ec2 create-vpn-connection-route --vpn-connection-id vpn-0123456789abcdef0 --destination-cidr-block ${c}`),
    '',
    '# Or change an existing tunnel:',
    `aws ec2 modify-vpn-tunnel-options --vpn-connection-id vpn-0123456789abcdef0 --vpn-tunnel-outside-ip-address 203.0.113.1 --tunnel-options '${opt}'`,
    '# AWS gives you two tunnels; configure both on the other end for redundancy.',
  ].join('\n')
}
function awsJson(i: Inputs) {
  return [
    `"Phase1EncryptionAlgorithms":[{"Value":"${AWS_ENC[i.p1Enc]}"}]`, `"Phase1IntegrityAlgorithms":[{"Value":"${AWS_INT[i.p1Integ]}"}]`, `"Phase1DHGroupNumbers":[{"Value":${i.dh}}]`, `"Phase1LifetimeSeconds":${i.p1Life}`,
    `"Phase2EncryptionAlgorithms":[{"Value":"${AWS_ENC[i.p2Enc]}"}]`, `"Phase2IntegrityAlgorithms":[{"Value":"${AWS_INT[i.p2Integ]}"}]`, `"Phase2DHGroupNumbers":[{"Value":${i.pfs || 14}}]`, `"Phase2LifetimeSeconds":${i.p2Life}`, `"IKEVersions":[{"Value":"ikev${i.ike}"}]`,
  ].join(',')
}

function fortigate(i: Inputs, me: Side, peer: Side) {
  const p1 = isGcm(i.p1Enc) ? `aes${bits(i.p1Enc)}gcm-prf${i.p1Integ}` : `aes${bits(i.p1Enc)}-${i.p1Integ}`
  const p2 = isGcm(i.p2Enc) ? `aes${bits(i.p2Enc)}gcm` : `aes${bits(i.p2Enc)}-${i.p2Integ}`
  return [
    `# ${PLATFORMS.fortigate}: route-based tunnel to ${peer.name}`,
    'config vpn ipsec phase1-interface',
    `    edit "to-${peer.name}"`,
    '        set interface "wan1"',
    `        set ike-version ${i.ike}`,
    '        set peertype any',
    '        set net-device disable',
    `        set proposal ${p1}`,
    `        set dhgrp ${i.dh}`,
    `        set remote-gw ${peer.publicIp}`,
    `        set keylife ${i.p1Life}`,
    '        set dpd on-idle',
    '        set psksecret <pre-shared key>',
    '    next',
    'end',
    'config vpn ipsec phase2-interface',
    ...cidrs(me.subnets).flatMap((l, x) => cidrs(peer.subnets).map((r, y) => [
      `    edit "to-${peer.name}-${x + 1}${y + 1}"`,
      `        set phase1name "to-${peer.name}"`,
      `        set proposal ${p2}`,
      i.pfs ? `        set dhgrp ${i.pfs}` : '        set pfs disable',
      `        set keylifeseconds ${i.p2Life}`,
      `        set src-subnet ${l}`,
      `        set dst-subnet ${r}`,
      '    next',
    ].join('\n'))),
    'end',
    ...cidrs(peer.subnets).map((r) => `config router static\n    edit 0\n        set dst ${r}\n        set device "to-${peer.name}"\n    next\nend`),
    '# Add firewall policies in both directions between your LAN interface and the tunnel interface.',
  ].join('\n')
}

function paloalto(i: Inputs, me: Side, peer: Side) {
  const enc = (e: Enc) => (isGcm(e) ? `aes-${bits(e)}-gcm` : `aes-${bits(e)}-cbc`)
  return [
    `# ${PLATFORMS.paloalto}: set commands (configure mode), then commit`,
    `set network ike crypto-profiles ike-crypto-profiles IKE-${peer.name} encryption ${enc(i.p1Enc)} hash ${i.p1Integ} dh-group group${i.dh} lifetime seconds ${i.p1Life}`,
    `set network ike crypto-profiles ipsec-crypto-profiles IPSEC-${peer.name} esp encryption ${enc(i.p2Enc)} authentication ${isGcm(i.p2Enc) ? 'none' : i.p2Integ} dh-group ${i.pfs ? `group${i.pfs}` : 'no-pfs'} lifetime seconds ${i.p2Life}`,
    `set network ike gateway GW-${peer.name} protocol version ikev${i.ike} ikev${i.ike} ike-crypto-profile IKE-${peer.name}`,
    `set network ike gateway GW-${peer.name} authentication pre-shared-key key <pre-shared key>`,
    `set network ike gateway GW-${peer.name} peer-address ip ${peer.publicIp}`,
    `set network ike gateway GW-${peer.name} local-address interface ethernet1/1`,
    `set network interface tunnel units tunnel.10 comment "to ${peer.name}"`,
    `set network tunnel ipsec TUN-${peer.name} auto-key ike-gateway GW-${peer.name}`,
    `set network tunnel ipsec TUN-${peer.name} auto-key ipsec-crypto-profile IPSEC-${peer.name}`,
    `set network tunnel ipsec TUN-${peer.name} tunnel-interface tunnel.10`,
    ...(peer.platform === 'azure' || peer.platform === 'aws' ? [] : cidrs(me.subnets).flatMap((l, x) => cidrs(peer.subnets).map((r, y) => `set network tunnel ipsec TUN-${peer.name} auto-key proxy-id P${x + 1}${y + 1} local ${l} remote ${r} protocol any`))),
    ...cidrs(peer.subnets).map((r, k) => `set network virtual-router default routing-table ip static-route to-${peer.name}-${k + 1} interface tunnel.10 destination ${r}`),
    '# Put tunnel.10 in a zone and add security policies for the traffic.',
  ].join('\n')
}

function cisco(i: Inputs, me: Side, peer: Side) {
  const p1 = isGcm(i.p1Enc) ? [` encryption aes-gcm-${bits(i.p1Enc)}`, ` prf ${i.p1Integ}`] : [` encryption aes-cbc-${bits(i.p1Enc)}`, ` integrity ${i.p1Integ}`]
  const ts = isGcm(i.p2Enc) ? `esp-gcm ${bits(i.p2Enc)}` : `esp-aes ${bits(i.p2Enc)} esp-${i.p2Integ === 'sha1' ? 'sha' : i.p2Integ}-hmac`
  if (i.ike === 1) return `! ${PLATFORMS.cisco}: this builder writes IKEv2 configuration. Switch to IKEv2, or use crypto isakmp policy for IKEv1.`
  return [
    `! ${PLATFORMS.cisco}: route-based (VTI) tunnel to ${peer.name}`,
    `crypto ikev2 proposal PROP-${peer.name}`, ...p1, ` group ${i.dh}`,
    `crypto ikev2 policy POL-${peer.name}`, ` proposal PROP-${peer.name}`,
    `crypto ikev2 keyring KR-${peer.name}`, ` peer ${peer.name}`, `  address ${peer.publicIp}`, '  pre-shared-key <pre-shared key>',
    `crypto ikev2 profile PROF-${peer.name}`, ` match identity remote address ${peer.publicIp} 255.255.255.255`, ' authentication remote pre-share', ' authentication local pre-share', ` keyring local KR-${peer.name}`, ` lifetime ${i.p1Life}`, ' dpd 10 5 on-demand',
    `crypto ipsec transform-set TS-${peer.name} ${ts}`, ' mode tunnel',
    `crypto ipsec profile IPSEC-${peer.name}`, ` set transform-set TS-${peer.name}`, ...(i.pfs ? [` set pfs group${i.pfs}`] : []), ` set security-association lifetime seconds ${i.p2Life}`, ` set ikev2-profile PROF-${peer.name}`,
    'interface Tunnel10', ` description to ${peer.name}`, ' ip address 169.254.10.1 255.255.255.252', ' tunnel source GigabitEthernet1', ' tunnel mode ipsec ipv4', ` tunnel destination ${peer.publicIp}`, ` tunnel protection ipsec profile IPSEC-${peer.name}`,
    ...cidrs(peer.subnets).map((r) => `ip route ${r.split('/')[0]} ${mask(Number(r.split('/')[1]))} Tunnel10`),
    `! Local networks behind this router: ${cidrs(me.subnets).join(', ')}`,
  ].join('\n')
}
const mask = (p: number) => [24, 16, 8, 0].map((s) => (p === 0 ? 0 : (((2 ** 32 - 2 ** (32 - p)) >>> 0) >>> s) & 255)).join('.')

function strongswan(i: Inputs, me: Side, peer: Side) {
  const ike = `${swEnc(i.p1Enc)}-${isGcm(i.p1Enc) ? 'prf' : ''}${i.p1Integ}-${SW_DH[i.dh]}`
  const esp = `${swEnc(i.p2Enc)}${isGcm(i.p2Enc) ? '' : `-${i.p2Integ}`}${i.pfs ? `-${SW_DH[i.pfs]}` : ''}`
  return [
    `# ${PLATFORMS.strongswan}: /etc/swanctl/conf.d/${peer.name}.conf, then: swanctl --load-all`,
    'connections {',
    `    ${peer.name} {`,
    `        version = ${i.ike}`,
    `        local_addrs = ${me.publicIp}`,
    `        remote_addrs = ${peer.publicIp}`,
    `        proposals = ${ike}`,
    `        rekey_time = ${i.p1Life}s`,
    '        dpd_delay = 30s',
    '        local { auth = psk }',
    '        remote { auth = psk }',
    '        children {',
    `            ${peer.name}-net {`,
    `                local_ts = ${cidrs(me.subnets).join(',')}`,
    `                remote_ts = ${cidrs(peer.subnets).join(',')}`,
    `                esp_proposals = ${esp}`,
    `                rekey_time = ${i.p2Life}s`,
    '                dpd_action = restart',
    '                start_action = start',
    '            }',
    '        }',
    '    }',
    '}',
    'secrets {',
    `    ike-${peer.name} {`,
    `        id-peer = ${peer.publicIp}`,
    '        secret = "<pre-shared key>"',
    '    }',
    '}',
  ].join('\n')
}

function pfsense(i: Inputs, me: Side, peer: Side) {
  const encName = (e: Enc) => (isGcm(e) ? `AES${bits(e)}-GCM (128-bit ICV)` : `AES, ${bits(e)} bits`)
  return [
    `# ${PLATFORMS.pfsense}: VPN → IPsec → Tunnels → Add P1`,
    `Key Exchange version: IKEv${i.ike}`,
    'Interface: WAN',
    `Remote Gateway: ${peer.publicIp}`,
    'Authentication Method: Mutual PSK',
    'Pre-Shared Key: <pre-shared key>',
    `Encryption Algorithm: ${encName(i.p1Enc)}; Hash: ${i.p1Integ.toUpperCase()}; DH Group: ${i.dh}`,
    `Life Time: ${i.p1Life}`,
    'Dead Peer Detection: enabled',
    '',
    '# Add P2 (one per pair of networks)',
    ...cidrs(me.subnets).flatMap((l) => cidrs(peer.subnets).map((r) => `Mode: Tunnel IPv4; Local Network: ${l}; Remote Network: ${r}`)),
    'Protocol: ESP',
    `Encryption Algorithms: ${encName(i.p2Enc)}${isGcm(i.p2Enc) ? '' : `; Hash: ${i.p2Integ.toUpperCase()}`}`,
    `PFS key group: ${i.pfs ? i.pfs : 'off'}`,
    `Life Time: ${i.p2Life}`,
  ].join('\n')
}

const GEN: Record<Platform, (i: Inputs, me: Side, peer: Side) => string> = { azure, aws, fortigate, paloalto, cisco, strongswan, pfsense }
export const config = (i: Inputs, which: 'a' | 'b') => (which === 'a' ? GEN[i.a.platform](i, i.a, i.b) : GEN[i.b.platform](i, i.b, i.a))

export function summary(i: Inputs): string {
  return [
    `Phase 1 (IKEv${i.ike}): ${i.p1Enc.toUpperCase()}, ${isGcm(i.p1Enc) ? 'PRF ' : ''}${i.p1Integ.toUpperCase()}, DH group ${i.dh}, lifetime ${i.p1Life} s`,
    `Phase 2 (ESP): ${i.p2Enc.toUpperCase()}${isGcm(i.p2Enc) ? '' : `, ${i.p2Integ.toUpperCase()}`}, PFS ${i.pfs ? `group ${i.pfs}` : 'off'}, lifetime ${i.p2Life} s`,
    `${i.a.name} (${i.a.publicIp}): ${cidrs(i.a.subnets).join(', ')}`,
    `${i.b.name} (${i.b.publicIp}): ${cidrs(i.b.subnets).join(', ')}`,
  ].join('\n')
}
