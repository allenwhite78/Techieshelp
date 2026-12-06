// OT segmentation planner: assets in Purdue levels and IEC 62443 zones, flows (conduits) between them,
// rule checks, an allowed-flow matrix, a firewall rule outline and a zones and conduits document.

export const LEVELS = [
  { level: 5, label: 'Level 5: Internet and cloud' },
  { level: 4, label: 'Level 4: Enterprise IT' },
  { level: 3.5, label: 'Level 3.5: Industrial DMZ' },
  { level: 3, label: 'Level 3: Site operations' },
  { level: 2, label: 'Level 2: Supervisory control' },
  { level: 1, label: 'Level 1: Basic control' },
  { level: 0, label: 'Level 0: Field devices' },
] as const

export const PROTOCOLS = [
  { key: 'modbus', label: 'Modbus/TCP', port: '502/tcp', secure: false, ot: true },
  { key: 'enip', label: 'EtherNet/IP (CIP)', port: '44818/tcp, 2222/udp', secure: false, ot: true },
  { key: 's7', label: 'Siemens S7comm', port: '102/tcp', secure: false, ot: true },
  { key: 'dnp3', label: 'DNP3', port: '20000/tcp', secure: false, ot: true },
  { key: 'bacnet', label: 'BACnet/IP', port: '47808/udp', secure: false, ot: true },
  { key: 'opcua', label: 'OPC UA (signed and encrypted)', port: '4840/tcp', secure: true, ot: true },
  { key: 'mqtts', label: 'MQTT over TLS', port: '8883/tcp', secure: true, ot: false },
  { key: 'https', label: 'HTTPS', port: '443/tcp', secure: true, ot: false },
  { key: 'sql', label: 'SQL Server', port: '1433/tcp', secure: false, ot: false },
  { key: 'rdp', label: 'RDP', port: '3389/tcp', secure: false, ot: false },
  { key: 'ssh', label: 'SSH', port: '22/tcp', secure: true, ot: false },
  { key: 'smb', label: 'SMB file sharing', port: '445/tcp', secure: false, ot: false },
  { key: 'ntp', label: 'NTP', port: '123/udp', secure: false, ot: false },
  { key: 'syslog', label: 'Syslog over TLS', port: '6514/tcp', secure: true, ot: false },
] as const
export type Proto = (typeof PROTOCOLS)[number]['key']

export type Zone = { id: string; name: string; level: number; sl: 1 | 2 | 3 | 4; safety: boolean }
export type Asset = { name: string; zone: string; kind: string }
export type Flow = { from: string; to: string; proto: Proto; purpose: string }
export type Plan = { site: string; zones: Zone[]; assets: Asset[]; flows: Flow[] }

export const SAMPLE: Plan = {
  site: 'Contoso Water treatment works',
  zones: [
    { id: 'cloud', name: 'Vendor cloud', level: 5, sl: 1, safety: false },
    { id: 'corp', name: 'Corporate IT', level: 4, sl: 1, safety: false },
    { id: 'dmz', name: 'Industrial DMZ', level: 3.5, sl: 3, safety: false },
    { id: 'ops', name: 'Site operations', level: 3, sl: 2, safety: false },
    { id: 'scada', name: 'SCADA and HMI', level: 2, sl: 3, safety: false },
    { id: 'control', name: 'Process control', level: 1, sl: 3, safety: false },
    { id: 'sis', name: 'Safety instrumented system', level: 1, sl: 4, safety: true },
  ],
  assets: [
    { name: 'ERP and reporting', zone: 'corp', kind: 'IT server' },
    { name: 'Historian replica', zone: 'dmz', kind: 'Historian' },
    { name: 'Remote access gateway', zone: 'dmz', kind: 'Jump host' },
    { name: 'Plant historian', zone: 'ops', kind: 'Historian' },
    { name: 'SCADA server', zone: 'scada', kind: 'SCADA server' },
    { name: 'Operator HMI', zone: 'scada', kind: 'HMI' },
    { name: 'Engineering workstation', zone: 'scada', kind: 'Engineering workstation' },
    { name: 'Filter PLC', zone: 'control', kind: 'PLC' },
    { name: 'Dosing PLC', zone: 'control', kind: 'PLC' },
    { name: 'Safety PLC', zone: 'sis', kind: 'Safety PLC' },
    { name: 'Vendor monitoring portal', zone: 'cloud', kind: 'Cloud service' },
  ],
  flows: [
    { from: 'control', to: 'scada', proto: 'enip', purpose: 'SCADA polls PLC tags' },
    { from: 'scada', to: 'control', proto: 'enip', purpose: 'SCADA writes setpoints' },
    { from: 'scada', to: 'ops', proto: 'opcua', purpose: 'SCADA sends data to the historian' },
    { from: 'ops', to: 'dmz', proto: 'https', purpose: 'Historian replicates to the DMZ' },
    { from: 'corp', to: 'dmz', proto: 'https', purpose: 'Reports read the historian replica' },
    { from: 'dmz', to: 'scada', proto: 'rdp', purpose: 'Remote support through the jump host' },
    { from: 'corp', to: 'control', proto: 'modbus', purpose: 'Legacy energy report reads PLC registers' },
    { from: 'dmz', to: 'cloud', proto: 'mqtts', purpose: 'Vendor condition monitoring' },
    { from: 'sis', to: 'scada', proto: 'enip', purpose: 'SIS status to HMI (read-only)' },
  ],
}
export const EMPTY: Plan = { site: '', zones: [], assets: [], flows: [] }

export type Finding = { flow?: number; level: 'bad' | 'warn' | 'info'; text: string }
const zoneOf = (p: Plan, id: string) => p.zones.find((z) => z.id === id)
const proto = (k: Proto) => PROTOCOLS.find((x) => x.key === k)!

export function analyse(p: Plan): Finding[] {
  const out: Finding[] = []
  p.flows.forEach((f, i) => {
    const a = zoneOf(p, f.from), b = zoneOf(p, f.to)
    if (!a || !b) { out.push({ flow: i, level: 'warn', text: `Flow ${i + 1} refers to a missing zone.` }); return }
    const pr = proto(f.proto)
    const name = `${a.name} → ${b.name} (${pr.label})`
    const it = (z: Zone) => z.level >= 4, ot = (z: Zone) => z.level <= 3
    if ((it(a) && ot(b)) || (ot(a) && it(b))) out.push({ flow: i, level: 'bad', text: `${name} crosses between IT and OT directly. Route it through the industrial DMZ (level 3.5) with a broker or replica in between.` })
    if (a.level === 5 && b.level < 3.5) out.push({ flow: i, level: 'bad', text: `${name}: inbound from the internet straight into OT. Remote access must terminate in the DMZ, with MFA, and be brokered from there.` })
    if (Math.abs(a.level - b.level) > 1.5 && !(a.level === 3.5 || b.level === 3.5)) out.push({ flow: i, level: 'warn', text: `${name} skips Purdue levels. Each conduit should connect adjacent levels.` })
    if (pr.ot && !pr.secure && (a.level >= 3 || b.level >= 3) && a.id !== b.id) out.push({ flow: i, level: 'bad', text: `${name}: ${pr.label} has no authentication or encryption, so it shouldn’t leave the control network. Use a historian or OPC UA gateway at level 2 or 3.` })
    if ((f.proto === 'rdp' || f.proto === 'smb') && b.level <= 2 && a.level !== 3.5) out.push({ flow: i, level: 'warn', text: `${name}: ${pr.label} into the control network should only come from a hardened jump host in the DMZ, with MFA and session recording.` })
    if (f.proto === 'rdp' && a.level === 3.5 && b.level <= 2) out.push({ flow: i, level: 'info', text: `${name}: make sure remote sessions are time-limited, approved per session and recorded.` })
    if ((a.safety || b.safety) && a.id !== b.id) {
      const other = a.safety ? b : a
      if (other.level > 2) out.push({ flow: i, level: 'bad', text: `${name}: the safety system should only talk to its own control layer, never directly to level 3 or above.` })
      else out.push({ flow: i, level: 'info', text: `${name}: confirm this conduit is read-only from the safety system and can’t change safety logic or setpoints.` })
    }
    if (b.level < a.level && b.level <= 1 && a.level >= 2 && ['enip', 's7', 'modbus', 'dnp3'].includes(f.proto)) out.push({ flow: i, level: 'info', text: `${name} can write to controllers. Restrict it to named SCADA servers and log writes.` })
    if (b.sl > a.sl + 1 && b.level < a.level) out.push({ flow: i, level: 'warn', text: `${name}: a zone with target security level SL ${a.sl} connects into SL ${b.sl}. The conduit needs controls that meet the higher level.` })
  })
  if (!p.zones.some((z) => z.level === 3.5) && p.zones.some((z) => z.level >= 4) && p.zones.some((z) => z.level <= 3)) out.push({ level: 'bad', text: 'There’s no industrial DMZ (level 3.5) between IT and OT.' })
  const empty = p.zones.filter((z) => !p.assets.some((a) => a.zone === z.id))
  if (empty.length) out.push({ level: 'info', text: `No assets listed in: ${empty.map((z) => z.name).join(', ')}.` })
  const orphan = p.assets.filter((a) => !zoneOf(p, a.zone))
  if (orphan.length) out.push({ level: 'warn', text: `Assets without a valid zone: ${orphan.map((a) => a.name).join(', ')}.` })
  return out
}

export function flowStatus(p: Plan, i: number): 'bad' | 'warn' | 'ok' {
  const f = analyse(p).filter((x) => x.flow === i)
  return f.some((x) => x.level === 'bad') ? 'bad' : f.some((x) => x.level === 'warn') ? 'warn' : 'ok'
}

export function matrix(p: Plan) {
  const zones = [...p.zones].sort((a, b) => b.level - a.level)
  return { zones, cell: (from: string, to: string) => p.flows.map((f, i) => ({ f, i })).filter(({ f }) => f.from === from && f.to === to) }
}

export function firewall(p: Plan): string {
  const L = [`# Firewall rule outline: ${p.site || 'site'}`, '# Rules are per conduit, most specific first; everything else is denied and logged.', '']
  p.flows.forEach((f, i) => {
    const a = zoneOf(p, f.from), b = zoneOf(p, f.to)
    if (!a || !b) return
    const pr = proto(f.proto)
    const src = p.assets.filter((x) => x.zone === a.id).map((x) => x.name)
    const dst = p.assets.filter((x) => x.zone === b.id).map((x) => x.name)
    const st = flowStatus(p, i)
    L.push(`${st === 'bad' ? '# REVIEW: ' : ''}rule ${String(i + 1).padStart(2, '0')}  allow  from ${a.name}${src.length ? ` [${src.join(', ')}]` : ''}  to ${b.name}${dst.length ? ` [${dst.join(', ')}]` : ''}  service ${pr.port} (${pr.label})  log  # ${f.purpose}`)
  })
  L.push('', 'rule 99  deny   from any  to any  service any  log')
  return L.join('\n')
}

export function document(p: Plan): string {
  const L = [`# Zones and conduits: ${p.site || 'site'}`, '', '## Zones', '', '| Zone | Purdue level | Target SL | Assets |', '| --- | --- | --- | --- |']
  for (const z of [...p.zones].sort((a, b) => b.level - a.level)) L.push(`| ${z.name}${z.safety ? ' (safety)' : ''} | ${z.level} | SL ${z.sl} | ${p.assets.filter((a) => a.zone === z.id).map((a) => a.name).join(', ') || '–'} |`)
  L.push('', '## Conduits', '', '| # | From | To | Protocol | Purpose | Status |', '| --- | --- | --- | --- | --- | --- |')
  p.flows.forEach((f, i) => L.push(`| ${i + 1} | ${zoneOf(p, f.from)?.name ?? '?'} | ${zoneOf(p, f.to)?.name ?? '?'} | ${proto(f.proto).label} | ${f.purpose} | ${{ bad: 'Not allowed', warn: 'Review', ok: 'OK' }[flowStatus(p, i)]} |`))
  const fs = analyse(p)
  if (fs.length) { L.push('', '## Findings', ''); for (const f of fs) L.push(`- **${f.level === 'bad' ? 'Fix' : f.level === 'warn' ? 'Review' : 'Note'}:** ${f.text}`) }
  return L.join('\n')
}
