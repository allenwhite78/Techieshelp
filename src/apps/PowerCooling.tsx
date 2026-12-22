'use client'
import { Check, Field, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { PRESETS, SUPPLIES, calculate, type Inputs, type Supply } from './PowerCooling.logic'

const TOOL = 'power-cooling-calculator'
const SAMPLE: Inputs = {
  items: [{ name: '2U server', qty: 8, watts: 600 }, { name: 'Storage array', qty: 1, watts: 800 }, { name: 'Top-of-rack switch', qty: 2, watts: 150 }, { name: 'Firewall', qty: 2, watts: 120 }],
  loadPct: 70, pf: 0.95, supply: 'uk1', pduAmps: 32, redundant: true, growthPct: 20,
}
const f = (n: number, d = 0) => (Number.isFinite(n) ? n.toLocaleString('en-GB', { maximumFractionDigits: d }) : '—')

export default function PowerCooling(_: ToolProps) {
  const [s, setS] = useLocalDraft<Inputs>('power-cooling', SAMPLE)
  const r = calculate(s)
  const set = (patch: Partial<Inputs>) => setS((x) => ({ ...x, ...patch }))
  const up = (i: number, patch: Partial<Inputs['items'][number]>) => set({ items: s.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) })
  const supply = SUPPLIES[s.supply] ?? SUPPLIES.uk1

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={() => set({ items: [] })} />
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Equipment</th><th>Qty</th><th>Watts each</th><th>Total W</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {s.items.map((x, i) => (
              <tr key={i}>
                <td><input aria-label="Equipment" value={x.name} onChange={(e) => up(i, { name: e.target.value })} style={{ minWidth: 140 }} /></td>
                <td><input aria-label="Quantity" className="mono" inputMode="numeric" value={x.qty} onChange={(e) => up(i, { qty: Number(e.target.value) || 0 })} style={{ width: 64 }} /></td>
                <td><input aria-label="Watts" className="mono" inputMode="numeric" value={x.watts} onChange={(e) => up(i, { watts: Number(e.target.value) || 0 })} style={{ width: 90 }} /></td>
                <td className="mono">{f(x.qty * x.watts)}</td>
                <td><button type="button" className="btn ghost sm" aria-label="Remove" onClick={() => set({ items: s.items.filter((_, j) => j !== i) })}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="field">
        <span className="field-label">Add equipment (typical figures: use your own where you have them)</span>
        <div className="pill-row">{PRESETS.map((p) => <button key={p.name} type="button" className="pill" onClick={() => set({ items: [...s.items, { ...p }] })}>+ {p.name} ({p.watts} W)</button>)}</div>
      </div>

      <div className="tool-grid">
        <Field label="Actual load (% of nameplate)" hint="Nameplate PSU ratings are worst case; 50–70% is typical. Use 100% for measured values">{(id) => <input id={id} className="mono" inputMode="numeric" value={s.loadPct} onChange={(e) => set({ loadPct: Number(e.target.value) || 0 })} />}</Field>
        <Field label="Power factor" hint="0.95–0.99 for modern server PSUs">{(id) => <input id={id} className="mono" inputMode="decimal" value={s.pf} onChange={(e) => set({ pf: Number(e.target.value.replace(',', '.')) || 0 })} />}</Field>
        <Field label="Growth allowance (%)">{(id) => <input id={id} className="mono" inputMode="numeric" value={s.growthPct} onChange={(e) => set({ growthPct: Number(e.target.value) || 0 })} />}</Field>
        <Field label="Supply">{(id) => <select id={id} value={s.supply} onChange={(e) => set({ supply: e.target.value as Supply })}>{Object.entries(SUPPLIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>}</Field>
        <Field label="PDU rating (amps)">{(id) => <select id={id} value={s.pduAmps} onChange={(e) => set({ pduAmps: Number(e.target.value) })}>{[10, 13, 15, 16, 20, 24, 30, 32, 60, 63].map((a) => <option key={a} value={a}>{a} A</option>)}</select>}</Field>
      </div>
      <Check label="Dual A + B power feeds" checked={s.redundant} onChange={(v) => set({ redundant: v })} />

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Power</span><span className="stat-value mono">{f(r.withGrowth)} W</span></div>
        <div className="stat"><span className="stat-label">Apparent power</span><span className="stat-value mono">{f(r.va / 1000, 2)} kVA</span></div>
        <div className="stat"><span className="stat-label">Heat to remove</span><span className="stat-value mono">{f(r.btu)} BTU/h</span></div>
        <div className="stat"><span className="stat-label">Cooling</span><span className="stat-value mono">{f(r.coolingKw, 2)} kW · {f(r.tons, 2)} t</span></div>
        <div className="stat"><span className="stat-label">{supply.phases === 3 ? 'Line current' : 'Current'}</span><span className="stat-value mono">{f(r.amps, 1)} A</span></div>
        <div className="stat"><span className="stat-label">PDUs ({s.pduAmps} A)</span><span className="stat-value mono">{r.pdus}{s.redundant ? ' (A+B)' : ''}</span></div>
      </div>
      <p className="muted">Nameplate total {f(r.nameplate)} W → {f(r.watts)} W at {s.loadPct}% → {f(r.withGrowth)} W with {s.growthPct}% growth. Each {s.pduAmps} A PDU carries up to {f(r.pduCapacityW)} W continuously (80% rule); at full load each feed’s PDUs run at {f(r.pduLoadPct)}% of rating.</p>
      {r.warnings.map((w) => <p key={w} className="muted">⚠ {w}</p>)}
      <p className="note">Nearly all electrical power in IT equipment becomes heat, so cooling must remove the same watts. Size the UPS in kVA from the apparent power (see the UPS Runtime Calculator). Electrical work must follow local regulations (BS 7671 in the UK, the NEC in the US): confirm circuit ratings with a qualified electrician. Your equipment list stays in this browser.</p>
    </div>
  )
}
