'use client'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { LAST_CHECKED, PHBS, SOURCES, TEAMS, marking, parseAny } from './Dscp.logic'

const TOOL = 'dscp-qos-reference'

export default function Dscp({ query }: ToolProps) {
  const [s, set, reset] = useUrlState({ q: 'EF', os: 'windows', filter: '' }, query)
  const r = parseAny(s.q)
  const error = 'error' in r ? r.error : null
  const f = s.filter.trim().toLowerCase()
  const rows = PHBS.filter((p) => !f || `${p.name} ${p.cls} ${p.use} ${p.dscp}`.toLowerCase().includes(f))
  const mk = !error && 'dscp' in r ? marking(r.dscp, r.phb?.name ?? String(r.dscp)) : null

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} onClear={() => set({ q: '', filter: '' })} share />
      <Field label="Value to convert" hint="A DSCP number (0–63), a name such as EF, AF41 or CS3, a ToS byte (tos 184 or 0xB8) or precedence 5" error={error}>
        {(id) => <input id={id} className="mono" value={s.q} aria-invalid={!!error} onChange={(e) => set({ q: e.target.value })} spellCheck={false} />}
      </Field>
      {!error && 'dscp' in r && (
        <>
          <div className="stat-row" aria-live="polite">
            <div className="stat"><span className="stat-label">DSCP</span><span className="stat-value mono">{r.dscp}</span></div>
            <div className="stat"><span className="stat-label">Name</span><span className="stat-value mono">{r.phb?.name ?? 'Unassigned'}</span></div>
            <div className="stat"><span className="stat-label">ToS byte</span><span className="stat-value mono">{r.tos} ({r.tosHex})</span></div>
            <div className="stat"><span className="stat-label">IP precedence</span><span className="stat-value mono">{r.precedence}</span></div>
          </div>
          <dl className="kv">
            <dt>Binary (6 bits)</dt><dd className="mono">{r.bin}</dd>
            <dt>Hex</dt><dd className="mono">{r.hex}</dd>
            {r.phb && <><dt>Service class</dt><dd>{r.phb.cls}{r.phb.drop ? `, ${r.phb.drop} drop probability` : ''}</dd></>}
            {r.phb && <><dt>Typical use</dt><dd>{r.phb.use}</dd></>}
            {r.phb && <><dt>Common 802.1p CoS</dt><dd className="mono">{r.phb.cos}</dd></>}
          </dl>
          {!r.phb && <p className="note">DSCP {r.dscp} isn’t a standard code point. Many networks re-mark unknown values to 0 (best effort) at the trust boundary.</p>}
        </>
      )}

      <h3 className="tool-section-title">Microsoft Teams recommended markings</h3>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Media</th><th>Client source ports (UDP)</th><th>DSCP</th></tr></thead>
          <tbody>{TEAMS.map((t) => <tr key={t.media}><td>{t.media}</td><td className="mono">{t.ports}</td><td className="mono">{t.dscp} ({t.name})</td></tr>)}</tbody>
        </table>
      </div>

      {mk && (
        <>
          <h3 className="tool-section-title">Marking examples</h3>
          <Segmented label="Platform" value={s.os} onChange={(v) => set({ os: v })} options={[{ value: 'windows', label: 'Windows' }, { value: 'cisco', label: 'Cisco IOS' }, { value: 'linux', label: 'Linux' }]} />
          <OutputBox tool={TOOL} label="Commands" value={mk[s.os] ?? mk.windows} minRows={6} wrap />
        </>
      )}

      <h3 className="tool-section-title">All standard code points</h3>
      <Field label="Filter" hint="e.g. voice, video, AF, 46">{(id) => <input id={id} value={s.filter} onChange={(e) => set({ filter: e.target.value })} />}</Field>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Name</th><th>DSCP</th><th>Binary</th><th>ToS</th><th>CoS</th><th>Class</th><th>Use</th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.name} className={!error && 'dscp' in r && r.dscp === p.dscp ? 'good' : ''}>
                <td className="mono"><button type="button" className="pill" onClick={() => set({ q: p.name.split(' / ')[0] })}>{p.name}</button></td>
                <td className="mono">{p.dscp}</td><td className="mono">{p.dscp.toString(2).padStart(6, '0')}</td><td className="mono">{p.dscp << 2}</td><td className="mono">{p.cos}</td><td>{p.cls}</td><td>{p.use}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">Markings only help if every hop trusts and queues on them. Most internet links ignore DSCP, so QoS matters on your LAN, Wi-Fi and private WAN. CoS values are a common mapping, not a standard. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
