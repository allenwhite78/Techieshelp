'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DEFAULTS, bpf, check, display, explain, pktmon, tcpdump, tshark, type Inputs } from './PacketFilter.logic'

const TOOL = 'packet-capture-filter-builder'
const DIRS = [{ value: 'either', label: 'Either' }, { value: 'src', label: 'Source' }, { value: 'dst', label: 'Destination' }] as const
const BLANK: Inputs = { ...DEFAULTS, hosts: '', ports: '', proto: 'any', excludeSsh: false }

export default function PacketFilter(_: ToolProps) {
  // Host names and addresses describe your network, so they stay in this browser rather than a share link.
  const [i, setI, clear] = useLocalDraft<Inputs>('packet-filter', DEFAULTS)
  const set = (p: Partial<Inputs>) => setI((x) => ({ ...x, ...p }))
  const issues = check(i)
  const err = (f: keyof Inputs) => issues.filter((x) => x.field === f).map((x) => x.msg).join(' ') || null
  const ok = issues.length === 0
  const txt = (k: 'hosts' | 'net' | 'ports' | 'iface' | 'file', label: string, hint?: string, ph?: string) => (
    <Field label={label} hint={hint} error={err(k)}>{(id) => <input id={id} className="mono" value={i[k]} placeholder={ph} aria-invalid={!!err(k)} onChange={(e) => set({ [k]: e.target.value } as Partial<Inputs>)} spellCheck={false} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setI(DEFAULTS)} onClear={() => { clear(); setI(BLANK) }} />
      <div className="field">
        <span className="field-label">Protocol</span>
        <Segmented label="Protocol" value={i.proto} onChange={(v) => set({ proto: v, ...(v !== 'tcp' ? { synOnly: false, rstOnly: false } : {}) })} options={[{ value: 'any', label: 'Any' }, { value: 'tcp', label: 'TCP' }, { value: 'udp', label: 'UDP' }, { value: 'icmp', label: 'ICMP' }, { value: 'icmp6', label: 'ICMPv6' }, { value: 'arp', label: 'ARP' }]} />
        <small className={err('proto') ? 'err' : ''}>{err('proto') ?? ' '}</small>
      </div>
      <div className="tool-grid">
        <div>
          {txt('hosts', 'Hosts', 'IP addresses or names, separated by spaces or commas', '192.0.2.10')}
          <Segmented label="Host direction" value={i.hostDir} onChange={(v) => set({ hostDir: v })} options={[...DIRS]} />
        </div>
        <div>
          {txt('ports', 'Ports', 'e.g. 443 or 53, 8000-8080', '443')}
          <Segmented label="Port direction" value={i.portDir} onChange={(v) => set({ portDir: v })} options={[...DIRS]} />
        </div>
        {txt('net', 'Network (optional)', 'CIDR, e.g. 10.0.0.0/24', '10.0.0.0/24')}
        {txt('iface', 'Interface', 'tcpdump -D lists them; “any” captures all on Linux', 'eth0')}
        <Field label="Stop after (packets)" hint="0 = until you press Ctrl+C">{(id) => <input id={id} className="mono" inputMode="numeric" value={i.count || ''} placeholder="0" onChange={(e) => set({ count: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
        {txt('file', 'Write to file (optional)', 'Open it in Wireshark later', 'capture.pcap')}
      </div>
      <div className="tool-grid">
        <div className="field">
          <Check label="Only new connections (SYN)" checked={i.synOnly} onChange={(v) => set({ synOnly: v, rstOnly: v ? false : i.rstOnly, proto: v ? 'tcp' : i.proto })} />
          <Check label="Only resets (RST)" checked={i.rstOnly} onChange={(v) => set({ rstOnly: v, synOnly: v ? false : i.synOnly, proto: v ? 'tcp' : i.proto })} />
        </div>
        <div className="field">
          <Check label="Exclude SSH (port 22)" checked={i.excludeSsh} onChange={(v) => set({ excludeSsh: v })} hint="Stops your own session filling the capture" />
          <Check label="VLAN-tagged traffic" checked={i.vlan} onChange={(v) => set({ vlan: v })} hint="Needed when capturing on a trunk port" />
        </div>
      </div>

      {ok && (
        <>
          <ul className="findings" aria-live="polite">{explain(i).map((x) => <li key={x}>{x}</li>)}</ul>
          <OutputBox tool={TOOL} label="tcpdump (Linux, macOS)" value={tcpdump(i)} minRows={2} wrap />
          <OutputBox tool={TOOL} label="Capture filter (Wireshark capture options, tshark -f)" value={bpf(i)} minRows={1} wrap />
          <OutputBox tool={TOOL} label="Wireshark display filter" value={display(i)} minRows={1} wrap />
          <OutputBox tool={TOOL} label="tshark" value={tshark(i)} minRows={1} wrap />
          <OutputBox tool={TOOL} label="pktmon (Windows, built in)" value={pktmon(i)} filename="pktmon.cmd" minRows={6} />
        </>
      )}
      <p className="note">Capture filters (BPF) decide what gets recorded and use words like <span className="mono">host</span> and <span className="mono">port</span>. Display filters only hide packets you’ve already captured and use field names like <span className="mono">ip.addr</span>. Capturing on shared networks may need permission; captures can contain passwords and personal data, so store them securely.</p>
    </div>
  )
}
