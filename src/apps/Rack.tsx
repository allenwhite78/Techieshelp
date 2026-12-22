'use client'
import { Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { SAMPLE, analyse, elevation, nextFree, toCsv, type Device, type Feed, type Rack as RackT } from './Rack.logic'

const TOOL = 'rack-elevation-planner'
const CELL = { background: 'color-mix(in oklab, var(--accent) 16%, transparent)', borderLeft: '3px solid var(--accent)' } as const

export default function Rack(_: ToolProps) {
  const [r, setR, clear] = useLocalDraft<RackT>('rack-planner', SAMPLE)
  const set = (p: Partial<RackT>) => setR((x) => ({ ...x, ...p }))
  const setDev = (k: number, p: Partial<Device>) => setR((x) => ({ ...x, devices: x.devices.map((d, j) => (j === k ? { ...d, ...p } : d)) }))
  const a = analyse(r)
  const add = () => {
    const start = nextFree(r, 1) ?? 1
    set({ devices: [...r.devices, { name: `Device ${r.devices.length + 1}`, u: 1, start, watts: 100, kg: 5, feed: 'AB' }] })
  }
  const num = (v: string) => Math.max(0, Number(v) || 0)
  const errors = a.issues.filter((x) => x.level === 'error')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setR(SAMPLE)} onClear={() => { clear(); setR({ ...SAMPLE, devices: [] }) }} />
      <div className="tool-grid">
        <Field label="Rack height (U)">{(id) => <input id={id} className="mono" inputMode="numeric" value={r.units} onChange={(e) => set({ units: Math.min(60, Math.max(1, num(e.target.value))) })} />}</Field>
        <Field label="Rack load rating (kg)">{(id) => <input id={id} className="mono" inputMode="numeric" value={r.maxKg} onChange={(e) => set({ maxKg: num(e.target.value) })} />}</Field>
        <Field label="Each power feed (A)" hint="16 A or 32 A commando in the UK">{(id) => <input id={id} className="mono" inputMode="numeric" value={r.feedAmps} onChange={(e) => set({ feedAmps: num(e.target.value) })} />}</Field>
        <Field label="Voltage (V)">{(id) => <input id={id} className="mono" inputMode="numeric" value={r.volts} onChange={(e) => set({ volts: num(e.target.value) })} />}</Field>
        <Field label="Usable share of each feed (%)" hint="80% is the usual continuous-load limit">{(id) => <input id={id} className="mono" inputMode="numeric" value={r.derate} onChange={(e) => set({ derate: Math.min(100, num(e.target.value)) })} />}</Field>
      </div>

      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Device</th><th>Height (U)</th><th>Bottom U</th><th>Watts</th><th>kg</th><th>Feed</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {r.devices.map((d, k) => (
              <tr key={k}>
                <td><input aria-label={`Device ${k + 1} name`} value={d.name} onChange={(e) => setDev(k, { name: e.target.value })} /></td>
                <td><input aria-label={`${d.name} height`} className="mono" inputMode="numeric" value={d.u} onChange={(e) => setDev(k, { u: num(e.target.value) })} style={{ width: 64 }} /></td>
                <td><input aria-label={`${d.name} bottom U`} className="mono" inputMode="numeric" value={d.start} onChange={(e) => setDev(k, { start: num(e.target.value) })} style={{ width: 64 }} /></td>
                <td><input aria-label={`${d.name} watts`} className="mono" inputMode="numeric" value={d.watts} onChange={(e) => setDev(k, { watts: num(e.target.value) })} style={{ width: 80 }} /></td>
                <td><input aria-label={`${d.name} weight`} className="mono" inputMode="numeric" value={d.kg} onChange={(e) => setDev(k, { kg: num(e.target.value) })} style={{ width: 64 }} /></td>
                <td><select aria-label={`${d.name} feed`} value={d.feed} onChange={(e) => setDev(k, { feed: e.target.value as Feed })}><option value="AB">A + B</option><option value="A">A only</option><option value="B">B only</option></select></td>
                <td><button type="button" className="icon-btn" aria-label={`Remove ${d.name}`} onClick={() => set({ devices: r.devices.filter((_, j) => j !== k) })}>×</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tool-actions"><button type="button" className="btn ghost sm" onClick={add} disabled={r.devices.length >= 80}>+ Device (next free slot)</button></div>
      <p className="note">Use the measured or typical power draw, not the PSU rating (a 750 W PSU rarely draws 750 W). Saved in this browser only.</p>

      <div className="stat-row" aria-live="polite">
        <div className="stat"><span className="stat-label">Space used</span><span className="stat-value mono">{a.usedU} / {r.units}U</span></div>
        <div className="stat"><span className="stat-label">Power</span><span className="stat-value mono">{(a.watts / 1000).toFixed(2)} kW</span></div>
        <div className="stat"><span className="stat-label">Heat</span><span className="stat-value mono">{Math.round(a.btu).toLocaleString('en-GB')} BTU/h</span></div>
        <div className="stat"><span className="stat-label">Weight</span><span className="stat-value mono">{a.kg} kg</span></div>
      </div>
      <dl className="kv">
        <dt>Feed A / B in normal running</dt><dd className="mono">{Math.round(a.normalA)} W / {Math.round(a.normalB)} W</dd>
        <dt>One feed carrying everything</dt><dd className="mono">{Math.round(Math.max(a.failoverA, a.failoverB))} W of {Math.round(a.feedLimitW)} W allowed</dd>
        <dt>UPS size (power factor 0.9)</dt><dd className="mono">{a.kva.toFixed(2)} kVA plus headroom</dd>
      </dl>
      <ul className="findings">
        {a.issues.length === 0 && <li className="ok">Fits, with power and weight within limits.</li>}
        {a.issues.map((x) => <li key={x.msg} className={x.level === 'error' ? 'bad' : 'warn'}>{x.msg}</li>)}
      </ul>

      <h3 className="tool-section-title">Elevation (front view)</h3>
      <div className="table-wrap">
        <table className="result compact" style={{ maxWidth: 520 }}>
          <tbody>
            {elevation(r).map((row) => (
              <tr key={row.u}>
                <td className="mono muted" style={{ width: 48 }}>U{row.u}</td>
                {row.covered ? null : row.device
                  ? <td rowSpan={row.span} style={CELL}><b>{row.device.name}</b> <small className="muted mono">{row.device.u}U · {row.device.watts} W · {row.device.feed === 'AB' ? 'A+B' : row.device.feed}</small></td>
                  : <td className="muted">·</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <OutputBox tool={TOOL} label="Rack schedule (CSV)" value={errors.length ? '' : toCsv(r)} placeholder="Fix the errors to export" filename="rack-elevation.csv" mime="text/csv" minRows={4} />
      <p className="note">Heat = watts × 3.412 BTU/h. Leave blanking plates in empty U to stop hot air recirculating, and keep heavy equipment low. Check your PDU and rack documentation for exact limits.</p>
    </div>
  )
}
