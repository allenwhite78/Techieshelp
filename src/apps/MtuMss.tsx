'use client'
import { Check, Field, OutputBox, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { LAST_CHECKED, LAYERS, SOURCES, calculate, commands } from './MtuMss.logic'

const TOOL = 'mtu-mss-calculator'
const DEFAULTS = { base: 1500, layers: 'pppoe,ipsec-cbc,nat-t', tcpopt: false }
const GROUPS = [...new Set(LAYERS.map((l) => l.group))]

export default function MtuMss({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const ids = s.layers.split(',').filter((x) => LAYERS.some((l) => l.id === x))
  const base = Math.round(Number(s.base))
  const baseErr = !Number.isFinite(base) || base < 576 || base > 9216 ? 'Between 576 and 9216 (jumbo frames)' : null
  const r = calculate(baseErr ? 1500 : base, ids, s.tcpopt)
  const count = (id: string) => ids.filter((x) => x === id).length
  const setCount = (id: string, n: number) => set({ layers: [...ids.filter((x) => x !== id), ...Array(Math.max(0, n)).fill(id)].join(',') })

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} onClear={() => reset({ ...DEFAULTS, layers: '' })} share />
      <div className="tool-grid">
        <Field label="Underlying link MTU (bytes)" hint="1500 for Ethernet and most internet links; 9000 for jumbo frames" error={baseErr}>
          {(id) => <input id={id} className="mono" inputMode="numeric" value={s.base} onChange={(e) => set({ base: Number(e.target.value) || 0 })} />}
        </Field>
        <div className="field">
          <span className="field-label">Presets</span>
          <div className="pill-row" style={{ margin: 0 }}>
            {[['Azure / AWS site-to-site VPN', 'ipsec-cbc,nat-t'], ['Home FTTP + WireGuard', 'pppoe,wireguard'], ['GRE over IPsec', 'gre,ipsec-gcm'], ['VXLAN fabric', 'vxlan']].map(([l, v]) => (
              <button key={l} type="button" className={`pill ${s.layers === v ? 'on' : ''}`} onClick={() => set({ layers: v })}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="tool-grid">
        {GROUPS.map((g) => (
          <div className="field" key={g}>
            <span className="field-label">{g}</span>
            {LAYERS.filter((l) => l.group === g).map((l) => l.id === 'mpls'
              ? <Field key={l.id} label={`MPLS labels (${l.bytes} bytes each)`}>{(id) => <input id={id} className="mono" inputMode="numeric" value={count('mpls')} onChange={(e) => setCount('mpls', Math.min(5, Number(e.target.value) || 0))} style={{ maxWidth: 90 }} />}</Field>
              : <Check key={l.id} label={`${l.label} (${l.bytes} B)`} hint={l.detail} checked={count(l.id) > 0} onChange={(v) => setCount(l.id, v ? 1 : 0)} />)}
          </div>
        ))}
      </div>
      <Check label="Allow for TCP options (12 bytes, e.g. timestamps)" checked={s.tcpopt} onChange={(v) => set({ tcpopt: v })} hint="Most stacks negotiate MSS without counting options, so this is only for strict paths" />

      <div className="stat-row" style={{ marginTop: 16 }}>
        {[['Overhead', `${r.overhead} B`], ['Effective MTU', `${r.mtu} B`], ['TCP MSS (IPv4)', `${r.mss4} B`], ['TCP MSS (IPv6)', `${r.mss6} B`]].map(([k, v]) => (
          <div className="stat" key={k}><span className="stat-label">{k}</span><span className="stat-value mono">{v}</span></div>
        ))}
      </div>
      {r.warnings.map((w) => <p key={w} className="err">{w}</p>)}
      {ids.length > 0 && <p className="muted">Path: {s.base} {ids.map((id) => `− ${LAYERS.find((l) => l.id === id)!.label} ${LAYERS.find((l) => l.id === id)!.bytes}`).join(' ')} = <b className="mono">{r.mtu}</b>. Azure recommends clamping TCP MSS to 1350 on VPN gateway traffic, which leaves room for any of these.</p>}

      <OutputBox tool={TOOL} label="Test and configuration commands" value={commands(r)} filename="mtu-mss.txt" minRows={12} />
      <p className="note">IPsec figures are worst case: CBC padding varies with packet size, so clamping to the worst case avoids fragmentation. Overheads for IPv6 outer headers are 20 bytes higher than IPv4. Runs in your browser. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
