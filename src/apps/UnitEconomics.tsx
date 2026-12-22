'use client'
import { Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DEFAULTS, calc, insight, toCsv, type Inputs, type Line } from './UnitEconomics.logic'

const TOOL = 'unit-economics-calculator'
const NEW: Line = { service: 'New cost line', monthly: 0, fixedPct: 50 }

export default function UnitEconomics(_: ToolProps) {
  // Spend and volumes are commercially sensitive: kept in this browser only.
  const [i, setI, clear] = useLocalDraft<Inputs>('unit-economics', DEFAULTS)
  const set = (p: Partial<Inputs>) => setI((x) => ({ ...x, ...p }))
  const setL = (k: number, p: Partial<Line>) => setI((x) => ({ ...x, lines: x.lines.map((l, j) => (j === k ? { ...l, ...p } : l)) }))
  const r = calc(i)
  const c = i.currency
  const money = (n: number, dp = 0) => `${c}${n.toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp })}`
  const num = (v: string) => Number(v) || 0
  const step = Math.max(1, Math.round(r.proj.length / 7))
  const shown = r.proj.filter((_, k) => k % step === 0 || k === r.proj.length - 1)
  const maxUnit = Math.max(...r.proj.map((p) => p.unitCost))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setI(DEFAULTS)} onClear={() => { clear(); setI({ ...DEFAULTS, lines: [{ ...NEW, service: 'Total cloud bill', monthly: 1000 }] }) }} />
      <div className="tool-grid">
        <Field label="Business unit" hint="What you sell or serve: customer, order, transaction, GB processed">{(id) => <input id={id} value={i.unit} onChange={(e) => set({ unit: e.target.value })} />}</Field>
        <Field label={`Monthly volume (${i.unit}s)`}>{(id) => <input id={id} className="mono" inputMode="numeric" value={i.volume} onChange={(e) => set({ volume: Math.max(0, num(e.target.value)) })} />}</Field>
        <Field label="Growth per month (%)" hint="Negative if shrinking">{(id) => <input id={id} className="mono" inputMode="decimal" value={i.growthPct} onChange={(e) => set({ growthPct: Math.max(-50, Math.min(100, num(e.target.value))) })} />}</Field>
        <Field label="Project over (months)">{(id) => <input id={id} className="mono" inputMode="numeric" value={i.months} onChange={(e) => set({ months: Math.max(1, Math.min(60, num(e.target.value))) })} />}</Field>
        <Field label={`Target cost per ${i.unit} (${c})`} hint="Optional, 0 for none">{(id) => <input id={id} className="mono" inputMode="decimal" value={i.target} onChange={(e) => set({ target: Math.max(0, num(e.target.value)) })} />}</Field>
        <Field label="Currency symbol">{(id) => <input id={id} className="mono" maxLength={3} value={c} onChange={(e) => set({ currency: e.target.value })} />}</Field>
      </div>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Cost line</th><th>Monthly ({c})</th><th>Fixed share (%)</th><th>Per {i.unit}</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {r.perLine.map((l, k) => (
              <tr key={k}>
                <td><input aria-label={`Cost line ${k + 1}`} value={l.service} onChange={(e) => setL(k, { service: e.target.value })} /></td>
                <td><input aria-label={`${l.service} monthly cost`} className="mono" inputMode="decimal" value={l.monthly} onChange={(e) => setL(k, { monthly: Math.max(0, num(e.target.value)) })} style={{ width: 96 }} /></td>
                <td><input aria-label={`${l.service} fixed share`} className="mono" inputMode="numeric" value={l.fixedPct} onChange={(e) => setL(k, { fixedPct: Math.max(0, Math.min(100, num(e.target.value))) })} style={{ width: 64 }} /></td>
                <td className="mono">{money(l.perUnit, 3)}</td>
                <td><button type="button" className="icon-btn" aria-label={`Remove ${l.service}`} onClick={() => set({ lines: i.lines.filter((_, j) => j !== k) })}>×</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tool-actions"><button type="button" className="btn ghost sm" onClick={() => set({ lines: [...i.lines, { ...NEW }] })}>+ Cost line</button></div>
      <p className="note">Fixed share is the part that doesn’t change with volume, such as baseline servers, a database that’s always on, licences and support. Usage-based items (requests, storage, egress) are mostly variable.</p>

      <div className="stat-row" aria-live="polite">
        <div className="stat"><span className="stat-label">Monthly cloud cost</span><span className="stat-value mono">{money(r.total)}</span></div>
        <div className="stat"><span className="stat-label">Cost per {i.unit}</span><span className="stat-value mono">{money(r.now, 2)}</span></div>
        <div className="stat"><span className="stat-label">In {i.months} months</span><span className="stat-value mono">{money(r.end.unitCost, 2)}</span></div>
        <div className="stat"><span className="stat-label">Fixed share</span><span className="stat-value mono">{r.fixedShare.toFixed(0)}%</span></div>
      </div>
      <ul className="findings">{insight(i, r).map((x) => <li key={x}>{x}</li>)}</ul>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Month</th><th>{i.unit}s</th><th>Monthly cost</th><th>Per {i.unit}</th><th aria-hidden></th></tr></thead>
          <tbody>{shown.map((p) => <tr key={p.month}><td className="mono">{p.month}</td><td className="mono">{Math.round(p.volume).toLocaleString('en-GB')}</td><td className="mono">{money(p.cost)}</td><td className="mono">{money(p.unitCost, 2)}</td><td style={{ width: '30%' }} aria-hidden><div className="usage-bar"><span style={{ width: `${(p.unitCost / maxUnit) * 100}%` }} /></div></td></tr>)}</tbody>
        </table>
      </div>
      <OutputBox tool={TOOL} label="Projection (CSV)" value={toCsv(i, r)} filename="unit-economics.csv" mime="text/csv" minRows={4} />
      <p className="note">A simple model: variable cost per unit stays constant and fixed cost doesn’t step up as you grow. In reality fixed costs rise in steps (another database, a bigger cluster), so revisit the split each quarter. Saved in this browser only.</p>
    </div>
  )
}
