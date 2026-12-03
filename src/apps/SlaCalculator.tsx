'use client'
import { useMemo } from 'react'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import {
  NINES, PERIODS, allowedDowntime, availabilityFrom, componentAvailability, composite, decodeComponents, encodeComponents, fmtPct, formatDuration, parsePercent,
  type Component, type PeriodKey,
} from './SlaCalculator.logic'

const TOOL = 'sla-calculator'
const SAMPLE = {
  mode: 'downtime',
  pct: '99.95',
  dtValue: 30,
  dtUnit: 'minutes',
  dtPeriod: 'month',
  parts: 'Front Door:99.99:1;App Service:99.95:2;SQL Database:99.99:1;Storage:99.9:1',
}
const CLEAR = { ...SAMPLE, pct: '', dtValue: 0, parts: 'Component 1:99.9:1' }
const UNIT: Record<string, number> = { seconds: 1, minutes: 60, hours: 3600 }

export default function SlaCalculator({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(SAMPLE, query)
  const parts = useMemo(() => decodeComponents(s.parts), [s.parts])
  const setParts = (cs: Component[]) => set({ parts: encodeComponents(cs) })

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ ...SAMPLE, mode: s.mode })} onClear={() => reset({ ...CLEAR, mode: s.mode })} share>
        <Segmented
          label="Mode"
          value={s.mode as 'downtime' | 'reverse' | 'composite'}
          onChange={(mode) => set({ mode })}
          options={[{ value: 'downtime', label: 'SLA → downtime' }, { value: 'reverse', label: 'Downtime → SLA' }, { value: 'composite', label: 'Composite SLA' }]}
        />
      </ToolBar>
      {s.mode === 'reverse' ? <Reverse s={s} set={set} /> : s.mode === 'composite' ? <Composite parts={parts} setParts={setParts} /> : <Downtime pct={s.pct} setPct={(pct) => set({ pct })} />}
    </div>
  )
}

function Downtime({ pct, setPct }: { pct: string; setPct: (v: string) => void }) {
  const parsed = parsePercent(pct)
  const rows = typeof parsed === 'number' ? allowedDowntime(parsed) : []
  const text = typeof parsed === 'number' ? [`Availability ${parsed}%`, ...rows.map((r) => `${r.label.padEnd(12)} ${formatDuration(r.downtime)}`)].join('\n') : ''
  return (
    <>
      <div className="tool-grid">
        <Field label="Availability (SLA) %" error={pct && typeof parsed === 'string' ? parsed : null} hint="e.g. 99.95 for most single-region PaaS services">
          {(id) => <input id={id} value={pct} onChange={(e) => setPct(e.target.value)} inputMode="decimal" className="mono" placeholder="99.95" aria-invalid={Boolean(pct) && typeof parsed === 'string'} />}
        </Field>
        <div className="field">
          <span className="field-label">Common SLAs</span>
          <div className="pill-row">{NINES.map((n) => <button key={n} type="button" className={`pill ${String(n) === pct ? 'on' : ''}`} onClick={() => setPct(String(n))}>{n}%</button>)}</div>
        </div>
      </div>
      <div className="tool-cols">
        <div className="table-wrap">
          <table className="result" aria-live="polite">
            <thead><tr><th>Period</th><th>Allowed downtime</th></tr></thead>
            <tbody>
              {(rows.length ? rows : PERIODS.map((p) => ({ ...p, downtime: NaN }))).map((r) => (
                <tr key={r.key}><td>{r.label}</td><td className="mono accent">{Number.isNaN(r.downtime) ? '—' : formatDuration(r.downtime)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <OutputBox tool={TOOL} label="Summary" value={text} filename="sla-downtime.txt" minRows={6} />
      </div>
    </>
  )
}

function Reverse({ s, set }: { s: typeof SAMPLE; set: (p: Partial<typeof SAMPLE>) => void }) {
  const seconds = Math.max(0, s.dtValue) * (UNIT[s.dtUnit] ?? 60)
  const period = PERIODS.find((p) => p.key === s.dtPeriod) ?? PERIODS[2]
  const pct = availabilityFrom(seconds, period.key as PeriodKey)
  const met = NINES.filter((n) => pct >= n)
  return (
    <>
      <div className="tool-grid">
        <Field label="Downtime you had (or expect)" error={seconds > period.seconds ? 'That’s more downtime than the period contains' : null}>
          {(id) => <input id={id} type="number" min={0} value={s.dtValue} onChange={(e) => set({ dtValue: Math.max(0, Number(e.target.value) || 0) })} />}
        </Field>
        <div className="field">
          <span className="field-label">Unit & period</span>
          <Segmented label="Unit" value={s.dtUnit as 'seconds' | 'minutes' | 'hours'} onChange={(dtUnit) => set({ dtUnit })} options={[{ value: 'seconds', label: 'seconds' }, { value: 'minutes', label: 'minutes' }, { value: 'hours', label: 'hours' }]} />
          <Segmented label="Period" value={period.key as PeriodKey} onChange={(dtPeriod) => set({ dtPeriod })} options={PERIODS.map((p) => ({ value: p.key, label: p.key }))} />
        </div>
      </div>
      <div>
        <div className="field-label">Availability</div>
        <div className="big-result" aria-live="polite">{fmtPct(pct)}</div>
        <p className="note">{met.length ? `Meets a ${met[met.length - 1]}% SLA.` : 'Below a 99% SLA.'} Most cloud SLAs are measured monthly and refund service credits when missed.</p>
      </div>
    </>
  )
}

function Composite({ parts, setParts }: { parts: Component[]; setParts: (c: Component[]) => void }) {
  const total = composite(parts)
  const year = allowedDowntime(total).find((p) => p.key === 'year')!.downtime
  const month = allowedDowntime(total).find((p) => p.key === 'month')!.downtime
  const weakest = [...parts].sort((a, b) => componentAvailability(a) - componentAvailability(b))[0]
  const upd = (i: number, patch: Partial<Component>) => setParts(parts.map((c, j) => (j === i ? { ...c, ...patch } : c)))
  const summary = [`Composite SLA: ${fmtPct(total)}`, `Allowed downtime: ${formatDuration(month)} per month, ${formatDuration(year)} per year`, '', ...parts.map((c) => `${c.name}: ${c.sla}%${c.copies > 1 ? ` × ${c.copies} redundant → ${fmtPct(componentAvailability(c) * 100)}` : ''}`)].join('\n')
  return (
    <>
      <p className="note" style={{ margin: 0 }}>List every service a request depends on (in series). If a component runs as several independent, redundant copies (for example two regions behind a failover), set the copies.</p>
      <div className="req-list">
        {parts.map((c, i) => (
          <div key={i} className="req" style={{ gridTemplateColumns: '1fr 110px 90px 36px' }}>
            <input aria-label="Component name" value={c.name} onChange={(e) => upd(i, { name: e.target.value })} />
            <input aria-label={`${c.name} SLA %`} className="mono" type="number" step="0.001" min={0} max={100} value={c.sla} onChange={(e) => upd(i, { sla: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />
            <select aria-label={`${c.name} redundant copies`} value={c.copies} onChange={(e) => upd(i, { copies: Number(e.target.value) })}>
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n === 1 ? 'single' : `× ${n}`}</option>)}
            </select>
            <button type="button" className="icon-btn" aria-label={`Remove ${c.name}`} onClick={() => setParts(parts.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
        <button type="button" className="btn ghost sm" onClick={() => setParts([...parts, { name: `Component ${parts.length + 1}`, sla: 99.9, copies: 1 }])}>+ Add component</button>
      </div>
      <div className="tool-cols">
        <div>
          <div className="field-label">Composite SLA</div>
          <div className="big-result" aria-live="polite">{fmtPct(total)}</div>
          <p className="note">≈ {formatDuration(month)} downtime a month, {formatDuration(year)} a year.{weakest && parts.length > 1 ? ` The weakest link is ${weakest.name}.` : ''}</p>
        </div>
        <OutputBox tool={TOOL} label="Summary" value={summary} filename="composite-sla.txt" minRows={6} />
      </div>
      <p className="note">Redundancy maths assumes copies fail independently. Shared dependencies (the same region, DNS or identity provider) reduce the real benefit.</p>
    </>
  )
}
