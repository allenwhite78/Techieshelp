'use client'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { useState } from 'react'
import { ALERTS, DEFAULTS, NINES, alertBurn, budget, burnRate, detection, fmtMinutes, hoursToExhaust, policyMarkdown, prometheusRules, status, type Inputs } from './SloBudget.logic'

const TOOL = 'slo-error-budget'
const V = { healthy: { c: 'tip', t: 'On track' }, watch: { c: 'warning', t: 'Burning too fast' }, freeze: { c: 'warning', t: 'Budget exhausted' } } as const

export default function SloBudget({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const [out, setOut] = useState<'prom' | 'policy'>('prom')
  const b = budget(s)
  const st = status(s)
  const burn = burnRate(s.errorRate, s.slo)
  const det = detection(s.errorRate, s)
  const num = (k: keyof Inputs, label: string, hint?: string, step: number | string = 1) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Inputs>)} />}</Field>
  )
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <div className="tool-grid">
        <Field label="SLO target %" hint="Share of good requests (or minutes)">{(id) => <input id={id} className="mono" type="number" min={50} max={99.9999} step={0.01} value={s.slo} onChange={(e) => set({ slo: Math.min(99.9999, Math.max(0, Number(e.target.value) || 0)) })} />}</Field>
        <Field label="Window">{(id) => <select id={id} value={s.window} onChange={(e) => set({ window: Number(e.target.value) })}>{[7, 14, 28, 30, 90].map((d) => <option key={d} value={d}>{d} days{d === 28 || d === 30 ? ' (rolling)' : ''}</option>)}</select>}</Field>
        {num('requests', 'Requests in the window', 'Expected traffic, for a request-based budget')}
      </div>
      <div className="stat-row">
        <div className="stat"><span className="stat-label">Error budget</span><span className="stat-value mono">{(b.fraction * 100).toPrecision(3).replace(/\.?0+$/, '')}%</span></div>
        <div className="stat"><span className="stat-label">Downtime per window</span><span className="stat-value mono">{fmtMinutes(b.minutes)}</span></div>
        <div className="stat"><span className="stat-label">Per week</span><span className="stat-value mono">{fmtMinutes(b.perWeek)}</span></div>
        <div className="stat"><span className="stat-label">Failed requests allowed</span><span className="stat-value mono">{b.requests.toLocaleString('en-GB')}</span></div>
      </div>

      <h3>Where are we now?</h3>
      <div className="tool-grid">
        {num('elapsedDays', 'Days into the window', undefined, 0.5)}
        {num('badSoFar', 'Failed requests so far')}
      </div>
      <div className="slo-bar" role="img" aria-label={`${st.usedPct.toFixed(0)}% of budget used, ${st.expectedPct.toFixed(0)}% of the window elapsed`}>
        <span style={{ width: `${Math.min(100, st.usedPct)}%`, background: st.verdict === 'healthy' ? 'var(--lime)' : st.verdict === 'watch' ? 'var(--amber)' : 'var(--rose)' }} />
        <i style={{ left: `${Math.min(100, st.expectedPct)}%` }} title="Time elapsed" />
      </div>
      <div className={`callout ${V[st.verdict].c}`}>
        <strong>{V[st.verdict].t}</strong>
        {st.usedPct.toFixed(1)}% of the budget is used after {st.expectedPct.toFixed(0)}% of the window: a burn rate of {st.burnSoFar.toFixed(2)}×.
        {' '}{st.verdict === 'freeze' ? 'Under a typical error budget policy, non-urgent releases stop until the SLO recovers.' : st.projectedPct > 100 ? `At this pace the budget runs out in ${st.exhaustDays!.toFixed(1)} days, before the window ends (${(s.window - s.elapsedDays).toFixed(1)} days left). Prioritise reliability work.` : `At this pace you’ll finish the window having used about ${st.projectedPct.toFixed(0)}%. ${st.remainingReq.toLocaleString('en-GB')} failures left to spend.`}
      </div>

      <h3>Burn-rate alerts</h3>
      <div className="tool-grid">
        {num('errorRate', 'Try an error rate %', 'What happens if the error rate jumps to this?', 0.01)}
        <div className="stat"><span className="stat-label">Burn rate</span><span className="stat-value mono">{burn.toFixed(1)}×</span></div>
        <div className="stat"><span className="stat-label">Budget gone in</span><span className="stat-value mono">{fmtMinutes(hoursToExhaust(burn, s.window) * 60)}</span></div>
      </div>
      <div className="table-wrap"><table className="result">
        <thead><tr><th>Alert</th><th>Burn rate threshold</th><th>Windows</th><th>Fires at {s.errorRate}%?</th><th>After</th><th>Budget spent by then</th></tr></thead>
        <tbody>{det.map((d) => <tr key={d.name}><td>{d.severity === 'page' ? 'Page' : 'Ticket'}: {d.budgetPct}% in {d.long}</td><td className="mono">{d.threshold.toFixed(1)}× ({(d.threshold * (100 - s.slo)).toPrecision(3)}% errors)</td><td className="mono">{d.long} and {d.short}</td><td>{d.fires ? '✓' : '–'}</td><td className="mono">{d.afterH !== null ? fmtMinutes(d.afterH * 60) : '–'}</td><td className="mono">{d.budgetSpentPct !== null ? `${d.budgetSpentPct.toFixed(1)}%` : '–'}</td></tr>)}</tbody>
      </table></div>
      <p className="muted" style={{ fontSize: 14 }}>Each alert needs both its long window (so it isn’t noisy) and its short window (so it resets quickly once fixed) to be over the threshold. Thresholds scale with the window: for {s.window} days they are {ALERTS.map((a) => `${alertBurn(a, s.window).toFixed(1)}×`).join(', ')}.</p>

      <h3>The nines</h3>
      <div className="table-wrap"><table className="result compact">
        <thead><tr><th>SLO</th><th>Per day</th><th>Per week</th><th>Per {s.window} days</th><th>Per year</th></tr></thead>
        <tbody>{NINES.map((n) => { const x = budget({ slo: n, window: s.window, requests: 0 }); return <tr key={n} className={n === s.slo ? 'on' : undefined}><td><button type="button" className="linkish" onClick={() => set({ slo: n })}>{n}%</button></td><td className="mono">{fmtMinutes(x.perDay)}</td><td className="mono">{fmtMinutes(x.perWeek)}</td><td className="mono">{fmtMinutes(x.minutes)}</td><td className="mono">{fmtMinutes(x.perDay * 365)}</td></tr> })}</tbody>
      </table></div>

      <h3>Rules and policy</h3>
      <div className="tool-grid">
        <Field label="Service name">{(id) => <input id={id} value={s.service} onChange={(e) => set({ service: e.target.value })} spellCheck={false} />}</Field>
        <Field label="Failed requests (PromQL selector)">{(id) => <input id={id} className="mono" value={s.errSel} onChange={(e) => set({ errSel: e.target.value })} spellCheck={false} />}</Field>
        <Field label="All requests (PromQL selector)">{(id) => <input id={id} className="mono" value={s.totalSel} onChange={(e) => set({ totalSel: e.target.value })} spellCheck={false} />}</Field>
      </div>
      <Segmented label="Output" value={out} onChange={setOut} options={[{ value: 'prom', label: 'Prometheus rules' }, { value: 'policy', label: 'Error budget policy' }]} />
      <OutputBox tool={TOOL} label={out === 'prom' ? 'YAML' : 'Markdown'} value={out === 'prom' ? prometheusRules(s) : policyMarkdown(s)} filename={out === 'prom' ? `${s.service || 'service'}-slo-rules.yaml` : `${s.service || 'service'}-error-budget-policy.md`} minRows={12} />
      <p className="note">Alert thresholds follow the multi-window, multi-burn-rate method in the Google SRE Workbook (2% of the budget in 1 hour, 5% in 6 hours, 10% in 3 days). Load the rules with promtool check rules first.</p>
    </div>
  )
}
