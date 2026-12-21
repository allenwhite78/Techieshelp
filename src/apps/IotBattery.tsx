'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, SourceLinks, ToolBar, useUrlState, type ToolProps } from './kit'
import { CELLS, DEFAULTS, LAST_CHECKED, PROFILES, SOURCES, advice, byCell, byInterval, calculate, fmtCurrent, fmtInterval, fmtLife, intervalFor, type Inputs } from './IotBattery.logic'

const TOOL = 'iot-battery-calculator'
const PHASES = [
  { k: 'sleep', label: 'Sleep', c: 'var(--violet)' },
  { k: 'active', label: 'Active', c: 'var(--amber)' },
  { k: 'tx', label: 'Transmit', c: 'var(--rose)' },
  { k: 'rx', label: 'Receive', c: 'var(--cyan)' },
] as const

export default function IotBattery({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const [target, setTarget] = useState(5)
  const r = calculate(s)
  const tips = advice(s, r)
  const need = intervalFor(s, target)
  const num = (k: keyof Inputs, label: string, hint?: React.ReactNode, step: number | string = 'any') => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Inputs>)} />}</Field>
  )
  const pickCell = (key: string) => { const c = CELLS.find((x) => x.key === key); if (c) set({ cell: key, mAh: c.mAh, selfPctYear: c.selfPctYear }) }
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <div className="tool-grid">
        <Field label="Device profile" hint="Typical figures to start from; use your own measurements">{(id) => <select id={id} value="" onChange={(e) => { const p = PROFILES.find((x) => x.key === e.target.value); if (p) set(p.patch) }}><option value="">Load a profile…</option>{PROFILES.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</select>}</Field>
        <Field label="Battery">{(id) => <select id={id} value={s.cell} onChange={(e) => pickCell(e.target.value)}>{CELLS.map((c) => <option key={c.key} value={c.key}>{c.name} ({c.mAh} mAh)</option>)}<option value="custom">Custom</option></select>}</Field>
        {num('mAh', 'Capacity per cell (mAh)', undefined, 1)}
        {num('count', 'Cells in parallel', 'Capacity adds up', 1)}
      </div>
      <div className="tool-grid">
        {num('derate', 'Derating %', 'Temperature, ageing and cut-off voltage; 20% is a sensible default')}
        {num('selfPctYear', 'Self-discharge % per year')}
        {num('intervalMin', 'Wake every (minutes)', fmtInterval(s.intervalMin))}
        {num('sleepUa', 'Sleep current (µA)', 'Whole board, measured')}
      </div>
      <div className="tool-grid">
        {num('activeMa', 'Active current (mA)', 'Awake: sensor, CPU')}
        {num('activeMs', 'Active time (ms)')}
        {num('txMa', 'Transmit current (mA)')}
        {num('txMs', 'Transmit time (ms)', <>Time on air: see the <Link href="/apps/lorawan-airtime">LoRaWAN airtime calculator</Link></>)}
        {num('rxMa', 'Receive current (mA)')}
        {num('rxMs', 'Receive time (ms)', 'RX windows, ACKs or network attach')}
      </div>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Average current</span><span className="stat-value mono">{fmtCurrent(r.avgUa)}</span></div>
        <div className="stat"><span className="stat-label">Usable capacity</span><span className="stat-value mono">{Math.round(r.usableMah).toLocaleString('en-GB')} mAh</span></div>
        <div className="stat"><span className="stat-label">Battery life</span><span className="stat-value mono">{fmtLife(r.lifeYears)}</span></div>
        <div className="stat"><span className="stat-label">Messages sent</span><span className="stat-value mono">{r.messagesTotal.toLocaleString('en-GB')}</span></div>
      </div>
      <div className="vram-bar" role="img" aria-label="Where the charge goes">
        {PHASES.map((p) => <span key={p.k} style={{ width: `${r.share[p.k] * 100}%`, background: p.c }} title={`${p.label} ${(r.share[p.k] * 100).toFixed(1)}%`} />)}
      </div>
      <p className="vram-legend">{PHASES.map((p) => <span key={p.k} style={{ display: 'contents' }}><span style={{ background: p.c }} />{p.label} {(r.share[p.k] * 100).toFixed(1)}% </span>)}</p>
      <p className="muted" style={{ fontSize: 14 }}>Without self-discharge it would last {fmtLife(r.lifeYearsNoSelf)}; self-discharge takes {(r.selfShare * 100).toFixed(0)}% of the capacity used.</p>
      {tips.length > 0 && <ul className="vram-warn">{tips.map((t, i) => <li key={i}>{t}</li>)}</ul>}

      <div className="tool-grid">
        <Field label="Target life (years)">{(id) => <input id={id} className="mono" type="number" min={0.1} step={0.5} value={target} onChange={(e) => setTarget(Math.max(0.1, Number(e.target.value) || 0))} />}</Field>
        <div className="stat"><span className="stat-label">Wake at most every</span><span className="stat-value mono">{need === null ? 'Not reachable' : fmtInterval(need)}</span></div>
      </div>
      {need === null && <p className="muted" style={{ fontSize: 14 }}>Sleep current and self-discharge alone use up the battery before {target} years. Cut sleep current or use a bigger or lower self-discharge cell.</p>}

      <h3>Life by send interval</h3>
      <div className="table-wrap"><table className="result compact">
        <thead><tr><th>Every</th><th>Average current</th><th>Life</th><th>Radio share</th></tr></thead>
        <tbody>{byInterval(s).map(({ m, r: x }) => <tr key={m} className={Math.abs(m - s.intervalMin) < 1e-9 ? 'on' : undefined}><td><button type="button" className="linkish" onClick={() => set({ intervalMin: m })}>{fmtInterval(m)}</button></td><td className="mono">{fmtCurrent(x.avgUa)}</td><td className="mono">{fmtLife(x.lifeYears)}</td><td className="mono">{((x.share.tx + x.share.rx) * 100).toFixed(0)}%</td></tr>)}</tbody>
      </table></div>

      <h3>Life by battery, with this load</h3>
      <div className="table-wrap"><table className="result">
        <thead><tr><th>Battery</th><th>Capacity</th><th>Self-discharge</th><th>Life</th><th>Peak current</th></tr></thead>
        <tbody>{byCell(s).map(({ c, r: x }) => <tr key={c.key} className={c.key === s.cell ? 'on' : undefined}><td><button type="button" className="linkish" onClick={() => pickCell(c.key)}>{c.name}</button></td><td className="mono">{c.mAh} mAh</td><td className="mono">{c.selfPctYear}%/yr</td><td className="mono">{fmtLife(x.lifeYears)}</td><td>{x.pulseWarn ? <span className="bad">Too high for this cell</span> : 'OK'}</td></tr>)}</tbody>
      </table></div>
      <p className="note">Average current = (sleep × sleep time + active × active time + transmit × airtime + receive × receive time) ÷ interval. Life = usable capacity ÷ (load + self-discharge). Cell figures are typical datasheet values at 20 °C, last checked {LAST_CHECKED}; measure your own board with a power profiler before committing.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
