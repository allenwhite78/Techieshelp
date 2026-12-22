'use client'
import { Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DEFAULTS, KINDS, calc, setup, type Inputs, type Kind, type Workload } from './SpotSavings.logic'

const TOOL = 'spot-savings-estimator'
const NEW: Workload = { name: 'New workload', kind: 'batch', instances: 2, hourly: 0.2, hours: 730, checkpoint: false }
const LABEL = { good: '✓ Good fit', possible: '~ With care', avoid: '✗ Avoid' }

export default function SpotSavings(_: ToolProps) {
  const [i, setI, clear] = useLocalDraft<Inputs>('spot-savings', DEFAULTS)
  const set = (p: Partial<Inputs>) => setI((x) => ({ ...x, ...p }))
  const setW = (k: number, p: Partial<Workload>) => setI((x) => ({ ...x, workloads: x.workloads.map((w, j) => (j === k ? { ...w, ...p } : w)) }))
  const r = calc(i)
  const money = (n: number) => `${i.currency}${n.toLocaleString('en-GB', { maximumFractionDigits: 0 })}`
  const num = (v: string) => Math.max(0, Number(v) || 0)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setI(DEFAULTS)} onClear={() => { clear(); setI({ ...DEFAULTS, workloads: [{ ...NEW }] }) }} />
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Workload</th><th>Type</th><th>Instances</th><th>On-demand {i.currency}/h each</th><th>Hours/month</th><th>Checkpoints</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {i.workloads.map((w, k) => (
              <tr key={k}>
                <td><input aria-label={`Workload ${k + 1}`} value={w.name} onChange={(e) => setW(k, { name: e.target.value })} /></td>
                <td><select aria-label={`${w.name} type`} value={w.kind} onChange={(e) => setW(k, { kind: e.target.value as Kind })}>{(Object.keys(KINDS) as Kind[]).map((x) => <option key={x} value={x}>{KINDS[x].label}</option>)}</select></td>
                <td><input aria-label={`${w.name} instances`} className="mono" inputMode="numeric" value={w.instances} onChange={(e) => setW(k, { instances: num(e.target.value) })} style={{ width: 64 }} /></td>
                <td><input aria-label={`${w.name} hourly price`} className="mono" inputMode="decimal" value={w.hourly} onChange={(e) => setW(k, { hourly: num(e.target.value) })} style={{ width: 80 }} /></td>
                <td><input aria-label={`${w.name} hours`} className="mono" inputMode="numeric" value={w.hours} onChange={(e) => setW(k, { hours: Math.min(744, num(e.target.value)) })} style={{ width: 72 }} /></td>
                <td><input type="checkbox" aria-label={`${w.name} saves progress`} checked={w.checkpoint} onChange={(e) => setW(k, { checkpoint: e.target.checked })} /></td>
                <td><button type="button" className="icon-btn" aria-label={`Remove ${w.name}`} onClick={() => set({ workloads: i.workloads.filter((_, j) => j !== k) })}>×</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tool-actions"><button type="button" className="btn ghost sm" onClick={() => set({ workloads: [...i.workloads, { ...NEW }] })}>+ Workload</button></div>
      <div className="tool-grid">
        <Field label="Spot discount (%)" hint="Typically 60–90% off on-demand; varies by size and region">{(id) => <input id={id} className="mono" inputMode="numeric" value={i.discount} onChange={(e) => set({ discount: Math.min(95, num(e.target.value)) })} />}</Field>
        <Field label="Interruptions per instance per month" hint="Check your cloud’s eviction rate data for the VM size">{(id) => <input id={id} className="mono" inputMode="decimal" value={i.interruptionsPerMonth} onChange={(e) => set({ interruptionsPerMonth: num(e.target.value) })} />}</Field>
        <Field label="Work lost per interruption (hours)" hint="Reduced by 75% for workloads that checkpoint">{(id) => <input id={id} className="mono" inputMode="decimal" value={i.reworkHours} onChange={(e) => set({ reworkHours: num(e.target.value) })} />}</Field>
        <Field label="Currency symbol">{(id) => <input id={id} className="mono" maxLength={3} value={i.currency} onChange={(e) => set({ currency: e.target.value })} />}</Field>
      </div>
      <div className="stat-row" aria-live="polite">
        <div className="stat"><span className="stat-label">On-demand today</span><span className="stat-value mono">{money(r.onDemand)}/mo</span></div>
        <div className="stat"><span className="stat-label">Saving on suitable workloads</span><span className="stat-value mono">{money(r.saving)}/mo</span></div>
        <div className="stat"><span className="stat-label">Per year</span><span className="stat-value mono">{money(r.saving * 12)}</span></div>
      </div>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Workload</th><th>Suitability</th><th>Why</th><th>On-demand</th><th>Spot</th><th>Lost work</th><th>Net saving</th></tr></thead>
          <tbody>
            {r.rows.map((w, k) => (
              <tr key={k} className={w.rating === 'good' ? 'good' : w.rating === 'avoid' ? 'dim' : ''}>
                <td>{w.name}</td><td>{LABEL[w.rating]}</td><td>{w.why}</td>
                <td className="mono">{money(w.onDemand)}</td><td className="mono">{money(w.spot)}</td><td className="mono">{money(w.rework)}</td><td className="mono">{w.rating === 'avoid' ? '—' : money(w.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <OutputBox tool={TOOL} label="Setting up spot capacity" value={setup()} filename="spot-setup.sh" minRows={10} />
      <p className="note">Spot capacity can be reclaimed with 30 seconds (Azure, GCP) to two minutes (AWS) notice and isn’t covered by an SLA. Spread across several VM sizes and zones, keep a baseline on on-demand or reserved capacity, and handle the eviction notice. A starting point to validate against your own eviction data.</p>
    </div>
  )
}
