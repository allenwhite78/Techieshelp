'use client'
import Link from '../components/Link'
import { Field, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, ENVIRONMENTS, PRESETS, WALLS, advice, budget, byDistance, byPreset, dbm, fmtDist, wallLoss, type Inputs, type PresetKey } from './RfLink.logic'

const TOOL = 'rf-link-budget'

export default function RfLink({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const b = budget(s)
  const tips = advice(s)
  const num = (k: keyof Inputs, label: string, hint?: React.ReactNode, step: number | string = 'any', min?: number) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={min} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Number(e.target.value) || 0 } as Partial<Inputs>)} />}</Field>
  )
  const pick = (key: string) => { const p = PRESETS.find((x) => x.key === key); if (p) set({ preset: p.key as PresetKey, freq: p.freq, tx: p.tx, sens: p.sens }) }
  const groups = [...new Set(PRESETS.map((p) => p.group))]
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <div className="tool-grid">
        <Field label="Radio" hint={PRESETS.find((p) => p.key === s.preset)?.note}>{(id) => <select id={id} value={s.preset} onChange={(e) => pick(e.target.value)}>{groups.map((g) => <optgroup key={g} label={g}>{PRESETS.filter((p) => p.group === g).map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</optgroup>)}</select>}</Field>
        {num('freq', 'Frequency (MHz)', undefined, 1, 1)}
        {num('sens', 'Receiver sensitivity (dBm)', 'From the radio datasheet, at your data rate', 0.5)}
        {num('margin', 'Fade margin wanted (dB)', '10 dB is a sensible minimum; 15–20 dB for moving or busy environments', 1, 0)}
      </div>
      <h3>Transmitter and receiver</h3>
      <div className="tool-grid">
        {num('tx', 'Transmit power (dBm)', `${(10 ** (s.tx / 10)).toFixed(s.tx < 10 ? 1 : 0)} mW`, 0.5)}
        {num('txGain', 'Transmit antenna gain (dBi)', undefined, 0.5)}
        {num('txLoss', 'Transmit cable and connector loss (dB)', undefined, 0.1, 0)}
        {num('rxGain', 'Receive antenna gain (dBi)', 'Gateway or access point', 0.5)}
        {num('rxLoss', 'Receive cable and connector loss (dB)', undefined, 0.1, 0)}
      </div>
      <h3>Path</h3>
      <div className="tool-grid">
        <Field label="Environment" hint="Sets the path loss exponent">{(id) => <select id={id} value={s.env} onChange={(e) => set({ env: e.target.value })}>{ENVIRONMENTS.map((e) => <option key={e.key} value={e.key}>{e.label} (n = {e.n})</option>)}</select>}</Field>
        {num('distance', 'Distance to check (m)', fmtDist(s.distance), 10, 1)}
        {WALLS.map((w) => <div key={w.key}>{num(w.key as keyof Inputs, `${w.label} (×${w.db} dB)`, undefined, 1, 0)}</div>)}
      </div>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">EIRP</span><span className={`stat-value mono${b.limit && b.eirp > b.limit + 0.01 ? ' bad' : ''}`}>{dbm(b.eirp)}</span><span className="muted mono" style={{ fontSize: 12 }}>{b.limit ? `limit ${b.limit} dBm` : ''}</span></div>
        <div className="stat"><span className="stat-label">Max path loss</span><span className="stat-value mono">{b.mapl.toFixed(1)} dB</span></div>
        <div className="stat"><span className="stat-label">Margin at {fmtDist(s.distance)}</span><span className={`stat-value mono${b.linkMargin < s.margin ? ' bad' : ''}`}>{b.linkMargin.toFixed(1)} dB</span><span className="muted mono" style={{ fontSize: 12 }}>received {dbm(b.rx)}</span></div>
        <div className="stat"><span className="stat-label">Estimated range</span><span className="stat-value mono">{fmtDist(b.range)}</span><span className="muted mono" style={{ fontSize: 12 }}>with {s.margin} dB margin; {fmtDist(b.rangeNoMargin)} at the limit</span></div>
      </div>
      {tips.length > 0 && <ul className="vram-warn">{tips.map((t, i) => <li key={i}>{t}</li>)}</ul>}

      <h3>Signal over distance</h3>
      <div className="table-wrap"><table className="result compact">
        <thead><tr><th>Distance</th><th>Received</th><th>Margin</th><th>Verdict</th></tr></thead>
        <tbody>{byDistance(s).map((r) => <tr key={r.d} className={r.d === s.distance ? 'on' : undefined}><td className="mono">{fmtDist(r.d)}</td><td className="mono">{dbm(r.rx)}</td><td className="mono">{r.margin.toFixed(1)} dB</td><td>{r.margin >= s.margin ? 'Reliable' : r.margin >= 0 ? <span style={{ color: 'var(--amber)' }}>Marginal</span> : <span className="bad">No link</span>}</td></tr>)}</tbody>
      </table></div>

      <h3>Other data rates on this band</h3>
      <div className="table-wrap"><table className="result compact">
        <thead><tr><th>Radio</th><th>Sensitivity</th><th>Range with margin</th><th>Note</th></tr></thead>
        <tbody>{byPreset(s).map(({ p, r }) => <tr key={p.key} className={p.key === s.preset ? 'on' : undefined}><td><button type="button" className="linkish" onClick={() => pick(p.key)}>{p.label}</button></td><td className="mono">{dbm(p.sens)}</td><td className="mono">{fmtDist(r.range)}</td><td className="muted">{p.note}</td></tr>)}</tbody>
      </table></div>
      <p className="note">Path loss = free-space loss at 1 m + 10·n·log₁₀(distance) + walls, where n reflects the environment. Real links vary by ±10 dB or more with antenna height, foliage, people and interference, so treat range as an estimate and confirm with a site survey. Walls: {wallLoss(s)} dB in total. First Fresnel zone at the estimated range: {b.fresnelAtRange.toFixed(1)} m radius at the midpoint. Sensitivities are typical datasheet values. For LoRa airtime and duty cycle, see the <Link href="/apps/lorawan-airtime">LoRaWAN airtime calculator</Link>; to choose a radio, the <Link href="/apps/iot-protocol-selector">IoT protocol selector</Link>.</p>
    </div>
  )
}
