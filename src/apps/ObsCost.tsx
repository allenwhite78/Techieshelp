'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, SourceLinks, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, LAST_CHECKED, PRICES, SOURCES, csv, quotes, tips, usd, volumes, type Prices, type Usage } from './ObsCost.logic'

const TOOL = 'observability-cost'
const SAMPLE: Usage = { hosts: 120, apmHosts: 60, logsGbDay: 180, indexedPct: 70, avgLogBytes: 900, logRetentionDays: 30, series: 260000, tracesPerDay: 15000000, avgTraceKb: 12, sampledPct: 60, fullUsers: 12 }

export default function ObsCost({ query }: ToolProps) {
  // Volumes only, nothing identifying: safe to keep in the link.
  const [u, set, reset] = useUrlState<Usage>(DEFAULTS, query)
  const [p, setP] = useState<Prices>(PRICES)
  const [open, setOpen] = useState<string>('')
  const qs = quotes(u, p)
  const max = Math.max(1, ...qs.map((q) => q.total))
  const cheapest = [...qs].sort((a, b) => a.total - b.total)[0]
  const v = volumes(u)
  const advice = tips(u)
  const num = (k: keyof Usage, label: string, hint?: string, step: number | string = 'any') => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} step={step} value={u[k]} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Usage>)} />}</Field>
  )
  const price = (k: keyof Prices, label: string) => (
    <Field label={label}>{(id) => <input id={id} className="mono" type="number" min={0} step="any" value={p[k] as number} onChange={(e) => setP({ ...p, [k]: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => set(SAMPLE)} onClear={() => reset()} share />
      <div className="tool-grid">
        {num('hosts', 'Hosts (VMs or nodes)', undefined, 1)}
        {num('apmHosts', 'Hosts running instrumented apps', 'For per-host APM pricing.', 1)}
        {num('logsGbDay', 'Logs a day (GB, uncompressed)')}
        {num('indexedPct', 'Logs that must be searchable (%)', 'The rest goes to cheap archive.', 1)}
        {num('avgLogBytes', 'Average log line (bytes)', undefined, 1)}
        {num('logRetentionDays', 'Searchable retention (days)', undefined, 1)}
        {num('series', 'Active metric series', 'Roughly 100 to 500 a host plus your own metrics.', 1)}
        {num('tracesPerDay', 'Traces (requests) a day', undefined, 1)}
        {num('sampledPct', 'Traces kept after sampling (%)', undefined, 1)}
        {num('avgTraceKb', 'Average trace size (KB)')}
        {num('fullUsers', 'People who need full access', 'Engineers who build dashboards and query data.', 1)}
      </div>
      <p className="note">That’s about {Math.round(v.logGbMonth).toLocaleString()} GB of logs ({Math.round(v.logEventsM).toLocaleString()} million events) and {Math.round(v.traceGbMonth).toLocaleString()} GB of traces a month.</p>

      <h3>Monthly cost</h3>
      <div className="obs-bars">
        {qs.map((q) => (
          <div key={q.key} className="obs-row">
            <button type="button" className="linkish obs-name" aria-expanded={open === q.key} onClick={() => setOpen(open === q.key ? '' : q.key)}>{q.name}</button>
            <div className="obs-track"><div className={`obs-fill${q.key === cheapest.key ? ' best' : ''}`} style={{ width: `${(q.total / max) * 100}%` }} /></div>
            <strong className="mono obs-total">{usd(q.total)}</strong>
            {open === q.key && (
              <div className="obs-detail">
                <table className="result compact"><tbody>{q.lines.map((l) => <tr key={l.item}><td>{l.item}</td><td className="muted">{l.detail}</td><td className="mono">{usd(l.cost)}</td></tr>)}</tbody></table>
                <p className="note">{q.note}</p>
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="note">Select a platform for the breakdown. Cheapest on these assumptions: <strong>{cheapest.name}</strong>. A year is about {usd(cheapest.total * 12)}.</p>

      <h3>Ways to spend less</h3>
      <ul className="itb-checks">{advice.map((a, i) => <li key={i} className={a.level}>{a.text}</li>)}</ul>

      <details className="mb-small">
        <summary>Prices (US list prices, last checked {LAST_CHECKED})</summary>
        <div className="tool-grid">
          {price('ddInfra', 'Datadog infra host ($)')}{price('ddApm', 'Datadog APM host ($)')}{price('ddIngest', 'Datadog log ingest ($/GB)')}{price('ddCustomMetric', 'Datadog custom metric ($ each)')}{price('ddSpansIndexed', 'Datadog indexed spans ($/million)')}
          {price('nrPerGb', 'New Relic ingest ($/GB)')}{price('nrUser', 'New Relic full user ($)')}
          {price('gcSeries', 'Grafana metrics ($/1k series)')}{price('gcProcessGb', 'Grafana processed ($/GB)')}{price('gcWriteGb', 'Grafana written ($/GB)')}{price('gcRetainGb', 'Grafana retained ($/GB per 30 days)')}{price('gcUser', 'Grafana active user ($)')}
          {price('cwLogGb', 'CloudWatch log ingest ($/GB)')}{price('cwTraceM', 'X-Ray ($/million traces)')}
          {price('azLogGb', 'Azure Analytics Logs ($/GB)')}{price('azRetainGb', 'Azure retention ($/GB-month)')}
        </div>
        <button type="button" className="btn ghost sm" onClick={() => setP(PRICES)}>Reset prices</button>
      </details>

      <OutputBox tool={TOOL} label="Breakdown (CSV)" value={csv(u, p)} filename="observability-cost.csv" mime="text/csv" minRows={6} />
      <p className="note">Estimates for comparison, not quotes: discounts, commitments, regions and features you add (RUM, synthetics, security) change the bill. Runs in your browser.<SourceLinks sources={SOURCES} /></p>
      <p className="note">Related: move queries between platforms with the <Link href="/apps/log-query-translator">log query translator</Link>, set up the <Link href="/apps/golden-signals-dashboard">golden signals dashboard</Link>, and check service levels with the <Link href="/apps/slo-error-budget">SLO and error budget calculator</Link>.</p>
    </div>
  )
}
