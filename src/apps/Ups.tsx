'use client'
import { useState } from 'react'
import { Field, ToolBar, useUrlState, type ToolProps } from './kit'
import { STANDARD_VA, batteryWh, runtimeMinutes, sizeUps, totalWatts, type Device } from './Ups.logic'

const TOOL = 'ups-runtime-estimator'
const SAMPLE_DEVICES: Device[] = [
  { name: '1U server', watts: 250, qty: 2 },
  { name: '48-port switch', watts: 60, qty: 1 },
  { name: 'Firewall', watts: 40, qty: 1 },
  { name: 'NAS', watts: 80, qty: 1 },
]
const fmt = (m: number) => (m >= 120 ? `${(m / 60).toFixed(1)} hours` : `${Math.round(m)} min`)

export default function Ups({ query }: ToolProps) {
  const [s, set, reset] = useUrlState({ pf: 0.9, headroom: 25, volts: 12, ah: 9, batteries: 4, age: 80, ups: 1500 }, query)
  const [devices, setDevices] = useState<Device[]>(SAMPLE_DEVICES)
  const load = totalWatts(devices)
  const size = sizeUps(load, s.pf, s.headroom)
  const wh = batteryWh(s.volts, s.ah, s.batteries)
  const upsW = s.ups * s.pf
  const loadPct = upsW ? (load / upsW) * 100 : 0
  const newRt = runtimeMinutes(load, wh)
  const oldRt = runtimeMinutes(load, wh, { ageFactor: s.age / 100 })
  const setDev = (i: number, p: Partial<Device>) => setDevices(devices.map((d, j) => (j === i ? { ...d, ...p } : d)))
  const num = (v: string) => Math.max(0, Number(v) || 0)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setDevices(SAMPLE_DEVICES); reset() }} share />
      <h3 style={{ marginTop: 0 }}>1. What’s plugged in</h3>
      <div className="table-wrap">
        <table className="result">
          <thead><tr><th>Device</th><th>Watts each</th><th>Qty</th><th>Total</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{devices.map((d, i) => (
            <tr key={i}>
              <td><input aria-label={`Device ${i + 1} name`} value={d.name} onChange={(e) => setDev(i, { name: e.target.value })} /></td>
              <td><input aria-label={`Device ${i + 1} watts`} className="mono" type="number" min={0} style={{ width: 90 }} value={d.watts} onChange={(e) => setDev(i, { watts: num(e.target.value) })} /></td>
              <td><input aria-label={`Device ${i + 1} quantity`} className="mono" type="number" min={0} style={{ width: 70 }} value={d.qty} onChange={(e) => setDev(i, { qty: num(e.target.value) })} /></td>
              <td className="mono">{d.watts * d.qty} W</td>
              <td><button type="button" className="btn ghost sm" aria-label={`Remove ${d.name}`} onClick={() => setDevices(devices.filter((_, j) => j !== i))}>×</button></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <button type="button" className="btn ghost sm" onClick={() => setDevices([...devices, { name: '', watts: 100, qty: 1 }])}>+ Add device</button>
      <p className="muted" style={{ fontSize: 13.5 }}>Use measured or typical draw, not the power supply’s maximum rating. A plug-in meter or the PDU’s readings are best. Only VA known? Watts ≈ VA × 0.9.</p>

      <div className="callout tip" aria-live="polite">
        <strong>Load {load} W · suggested UPS {size.suggestedVA ? `${size.suggestedVA.toLocaleString()} VA` : 'over 20 kVA: talk to a specialist'}</strong>
        With {s.headroom}% headroom you need at least {Math.round(size.minW)} W, which is {Math.round(size.minVA)} VA at a {s.pf} power factor.
      </div>

      <h3>2. Your UPS and batteries</h3>
      <div className="tool-grid">
        <Field label="UPS rating (VA)">{(id) => <select id={id} value={s.ups} onChange={(e) => set({ ups: Number(e.target.value) })}>{STANDARD_VA.map((v) => <option key={v} value={v}>{v.toLocaleString()} VA</option>)}</select>}</Field>
        <Field label="Power factor (W ÷ VA)" hint="On the spec sheet: 0.9 or 1.0 for most modern units">{(id) => <input id={id} className="mono" type="number" step={0.05} min={0.5} max={1} value={s.pf} onChange={(e) => set({ pf: Math.min(1, Math.max(0.5, Number(e.target.value) || 0.9)) })} />}</Field>
        <Field label="Battery voltage (each)">{(id) => <input id={id} className="mono" type="number" min={1} value={s.volts} onChange={(e) => set({ volts: num(e.target.value) })} />}</Field>
        <Field label="Battery amp-hours (each)">{(id) => <input id={id} className="mono" type="number" min={0} step={0.5} value={s.ah} onChange={(e) => set({ ah: num(e.target.value) })} />}</Field>
        <Field label="Number of batteries" hint="Including any external battery packs">{(id) => <input id={id} className="mono" type="number" min={0} value={s.batteries} onChange={(e) => set({ batteries: num(e.target.value) })} />}</Field>
        <Field label="Battery health %" hint="Lead-acid batteries fall to ~80% in 3–5 years">{(id) => <input id={id} className="mono" type="number" min={10} max={100} value={s.age} onChange={(e) => set({ age: Math.min(100, Math.max(10, num(e.target.value))) })} />}</Field>
      </div>
      {loadPct > 100
        ? <p className="callout warning"><strong>Overloaded: {Math.round(loadPct)}% of the UPS’s {Math.round(upsW)} W</strong>It will switch to bypass or shut down. Choose a bigger UPS or move some load.</p>
        : <div className={`callout ${loadPct > 80 ? 'warning' : 'tip'}`} aria-live="polite">
            <strong>About {fmt(newRt)} with new batteries · {fmt(oldRt)} at {s.age}% health</strong>
            {Math.round(loadPct)}% of the UPS’s capacity, {wh} Wh of batteries. {loadPct > 80 ? 'Above 80% load: leave more headroom for start-up surges and growth.' : 'Allow time for servers to shut down cleanly (configure the UPS agent to start shutdown with time to spare).'}
          </div>}
      <p className="note">An estimate: real runtime depends on battery chemistry, temperature and the manufacturer’s discharge curve, so check the vendor’s runtime chart. Includes 90% inverter efficiency, 80% usable battery capacity and a correction for faster discharge at high loads. Calculated in your browser.</p>
    </div>
  )
}
