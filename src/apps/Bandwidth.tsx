'use client'
import { Field, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { COMMON_LINKS, OFFLINE_DAYS, SIZE_UNITS, SPEED_UNITS, efficiency, formatBps, formatBytes, formatDuration, solve, type Solve } from './Bandwidth.logic'

const TOOL = 'bandwidth-calculator'
const DEFAULTS = { solve: 'time', size: 2, sizeUnit: 'TB', speed: 1, speedUnit: 'Gbit/s', hours: 8, overhead: 6, utilisation: 80 }

export default function Bandwidth({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const mode = (['time', 'speed', 'size'].includes(s.solve) ? s.solve : 'time') as Solve
  const r = solve({ ...s, solve: mode })
  const eff = efficiency(s)
  const num = (k: 'size' | 'speed' | 'hours' | 'overhead' | 'utilisation') => (e: React.ChangeEvent<HTMLInputElement>) => set({ [k]: Number(e.target.value.replace(',', '.')) || 0 } as never)
  const binary = s.sizeUnit.includes('i')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <Segmented label="Work out" value={mode} onChange={(v) => set({ solve: v })} options={[
        { value: 'time', label: 'How long will it take?' }, { value: 'speed', label: 'What speed do I need?' }, { value: 'size', label: 'How much can I move?' },
      ]} />
      <div className="tool-grid" style={{ marginTop: 12 }}>
        {mode !== 'size' && (
          <Field label="Data size">
            {(id) => (
              <div style={{ display: 'flex', gap: 8 }}>
                <input id={id} className="mono" inputMode="decimal" value={s.size} onChange={num('size')} />
                <select aria-label="Size unit" value={s.sizeUnit} onChange={(e) => set({ sizeUnit: e.target.value })} style={{ maxWidth: 100 }}>{Object.keys(SIZE_UNITS).map((u) => <option key={u}>{u}</option>)}</select>
              </div>
            )}
          </Field>
        )}
        {mode !== 'speed' && (
          <Field label="Link speed">
            {(id) => (
              <div style={{ display: 'flex', gap: 8 }}>
                <input id={id} className="mono" inputMode="decimal" value={s.speed} onChange={num('speed')} />
                <select aria-label="Speed unit" value={s.speedUnit} onChange={(e) => set({ speedUnit: e.target.value })} style={{ maxWidth: 110 }}>{Object.keys(SPEED_UNITS).map((u) => <option key={u}>{u}</option>)}</select>
              </div>
            )}
          </Field>
        )}
        {mode !== 'time' && <Field label="Time window (hours)" hint="e.g. 8 for an overnight window, 48 for a weekend">{(id) => <input id={id} className="mono" inputMode="decimal" value={s.hours} onChange={num('hours')} />}</Field>}
        <Field label="Protocol overhead (%)" hint="TCP/IP and Ethernet ≈ 5–6%; SMB or VPN adds more">{(id) => <input id={id} className="mono" inputMode="decimal" value={s.overhead} onChange={num('overhead')} />}</Field>
        <Field label="Usable share of the link (%)" hint="Leave room for everyone else, and for latency on long-distance links">{(id) => <input id={id} className="mono" inputMode="decimal" value={s.utilisation} onChange={num('utilisation')} />}</Field>
      </div>

      {r.error ? <p className="err">{r.error}</p> : (
        <div className="stat-row">
          {mode === 'time' && <div className="stat"><span className="stat-label">Transfer time</span><span className="stat-value mono">{formatDuration(r.seconds)}</span></div>}
          {mode === 'speed' && <div className="stat"><span className="stat-label">Link speed needed</span><span className="stat-value mono">{formatBps(r.bitsPerSecond)}</span></div>}
          {mode === 'size' && <div className="stat"><span className="stat-label">Data you can move</span><span className="stat-value mono">{formatBytes(r.bytes, binary)}</span></div>}
          <div className="stat"><span className="stat-label">Real throughput</span><span className="stat-value mono">{formatBps(r.goodputBps)}</span></div>
          <div className="stat"><span className="stat-label">Per day</span><span className="stat-value mono">{formatBytes((r.goodputBps * 86400) / 8, binary)}</span></div>
          <div className="stat"><span className="stat-label">Efficiency</span><span className="stat-value mono">{Math.round(eff * 100)}%</span></div>
        </div>
      )}

      {mode === 'time' && !r.error && (
        <>
          <h3>Same data on other links</h3>
          <div className="table-wrap">
            <table className="result compact">
              <thead><tr><th>Link</th><th>Time at {s.utilisation}% use</th></tr></thead>
              <tbody>{COMMON_LINKS.map(([l, bps]) => <tr key={l}><td>{l}</td><td className="mono">{formatDuration((r.bytes * 8) / (bps * eff))}</td></tr>)}</tbody>
            </table>
          </div>
          {r.seconds > OFFLINE_DAYS * 86400 && <div className="callout tip"><strong>Consider shipping the data</strong>Over {OFFLINE_DAYS} days on the network: an offline transfer device such as Azure Data Box or AWS Snowball is often quicker for one-off migrations.</div>}
        </>
      )}
      <p className="note">Link speeds are in bits (1 Gbit/s ≈ 125 MB/s before overhead). Sizes in GB and TB are decimal, as disks and cloud bills use; GiB and TiB are binary, as Windows shows. Long-distance TCP transfers can be limited by latency and window size well below the link speed, so test with a real copy. Runs in your browser.</p>
    </div>
  )
}
