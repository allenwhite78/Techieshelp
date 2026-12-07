'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, TARGETS, validate, type Rule } from './Firewall.logic'

const TOOL = 'firewall-rule-translator'
const EXAMPLES: { label: string; r: Partial<Rule> }[] = [
  { label: 'HTTPS to a web server', r: { name: 'allow-https-to-web', action: 'allow', direction: 'in', proto: 'tcp', src: 'any', dst: '10.0.1.10', ports: '443', nat: false } },
  { label: 'SSH from the office only', r: { name: 'allow-ssh-office', action: 'allow', direction: 'in', proto: 'tcp', src: '198.51.100.0/24', dst: 'any', ports: '22', nat: false } },
  { label: 'Block SMB outbound', r: { name: 'block-smb-out', action: 'deny', direction: 'out', proto: 'tcp', src: 'any', dst: 'any', ports: '445, 139', nat: false } },
  { label: 'Port-forward RDP gateway', r: { name: 'fwd-rdgw', action: 'allow', direction: 'in', scope: 'gateway', proto: 'tcp', src: 'any', dst: '10.0.2.20', ports: '443', nat: true, natPublicIp: '203.0.113.10', natPublicPort: '443', natPrivateIp: '10.0.2.20', natPrivatePort: '443' } },
]

export default function Firewall({ query }: ToolProps) {
  const [r, set, reset] = useUrlState({ ...DEFAULTS, target: 'iptables' }, query, '1', 'hash')
  const e = validate(r)
  const ok = Object.keys(e).length === 0
  const target = TARGETS.find((t) => t.key === r.target) ?? TARGETS[0]
  const txt = (k: keyof Rule, label: string, hint?: string) => <Field label={label} hint={hint} error={e[k] ?? null}>{(id) => <input id={id} className="mono" value={String(r[k])} onChange={(ev) => set({ [k]: ev.target.value } as Partial<Rule>)} spellCheck={false} />}</Field>
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ ...DEFAULTS, target: r.target })} share />
      <div className="pill-row">{EXAMPLES.map((x) => <button key={x.label} type="button" className="pill" onClick={() => reset({ ...DEFAULTS, ...x.r, target: r.target })}>{x.label}</button>)}</div>
      <div className="tool-grid" style={{ marginTop: 12 }}>
        <div className="field"><span className="field-label">Action</span><Segmented label="Action" value={r.action} onChange={(action) => set({ action })} options={[{ value: 'allow', label: 'Allow' }, { value: 'deny', label: 'Block' }]} /></div>
        <div className="field"><span className="field-label">Direction</span><Segmented label="Direction" value={r.direction} onChange={(direction) => set({ direction })} options={[{ value: 'in', label: 'Inbound' }, { value: 'out', label: 'Outbound' }]} /></div>
        <div className="field"><span className="field-label">Protocol</span><Segmented label="Protocol" value={r.proto} onChange={(proto) => set({ proto })} options={[{ value: 'tcp', label: 'TCP' }, { value: 'udp', label: 'UDP' }, { value: 'icmp', label: 'ICMP' }, { value: 'any', label: 'Any' }]} /></div>
        <div className="field"><span className="field-label">Applies to</span><Segmented label="Applies to" value={r.scope} onChange={(scope) => set({ scope })} options={[{ value: 'host', label: 'This server' }, { value: 'gateway', label: 'Traffic through a firewall' }]} /></div>
      </div>
      <div className="tool-grid">
        {txt('src', 'Source', 'IPv4 or CIDR, comma-separated, or any')}
        {txt('dst', 'Destination', 'IPv4 or CIDR, or any')}
        {(r.proto === 'tcp' || r.proto === 'udp') && txt('ports', 'Destination ports', 'e.g. 443, 8000-8100')}
        {txt('name', 'Rule name / comment')}
      </div>
      <div className="pill-row">
        <Check label="Log matches" checked={r.log} onChange={(log) => set({ log })} />
        <Check label="Add a port forward (NAT)" checked={r.nat} onChange={(nat) => set({ nat })} />
      </div>
      {r.nat && <div className="tool-grid">{txt('natPublicIp', 'Public IP')}{txt('natPublicPort', 'Public port')}{txt('natPrivateIp', 'Forward to IP')}{txt('natPrivatePort', 'Forward to port')}</div>}

      <div className="field" style={{ marginTop: 16 }}><span className="field-label">Platform</span>
        <div className="pill-row">{TARGETS.map((t) => <button key={t.key} type="button" className={`pill ${t.key === target.key ? 'on' : ''}`} onClick={() => set({ target: t.key })}>{t.label}</button>)}</div>
      </div>
      <OutputBox tool={TOOL} label={target.label} value={ok ? target.fn(r) : ''} filename={`${r.name || 'rule'}-${target.key}.txt`} minRows={5} />
      {!ok && <p className="muted">Fix the highlighted fields to see the rule.</p>}
      <details className="matrix"><summary>All platforms at once</summary>
        {ok && TARGETS.map((t) => <div key={t.key} style={{ marginBottom: 12 }}><strong style={{ fontSize: 14 }}>{t.label}</strong><pre className="rx-out" style={{ marginTop: 4 }}>{t.fn(r)}</pre></div>)}
      </details>
      <p className="note">Check rule order on your device: most firewalls stop at the first match. Replace &lt;placeholders&gt; with your names and IDs, test in a maintenance window, and keep a way back in (console access) before changing remote firewalls. IPv4 only. Generated in your browser.</p>
    </div>
  )
}
