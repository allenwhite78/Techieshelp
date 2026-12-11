'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, SOURCES, alerts, checks, dashboard, promql, type Sat, type Source, type Spec } from './GoldenSignals.logic'

const TOOL = 'golden-signals-dashboard'
const SAMPLE: Spec = { service: 'payments-api', source: 'classic', label: 'job', value: 'payments-api', namespace: 'payments', window: '5m', scrape: 15, sat: 'k8s', latencyMs: 300, errorPct: 0.5, slo: 99.95 }

export default function GoldenSignals({ query }: ToolProps) {
  // Service and label names only; shareable.
  const [s, set, reset] = useUrlState<Spec>(DEFAULTS, query)
  const [out, setOut] = useState<'dash' | 'alerts' | 'promql'>('dash')
  const src = SOURCES[s.source]
  const tips = checks(s)
  const budgetMin = (1 - s.slo / 100) * 30 * 24 * 60
  const value = out === 'dash' ? dashboard(s) : out === 'alerts' ? alerts(s) : promql(s)
  const text = (k: keyof Spec, label: string, hint?: string, ph = '') => <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" value={String(s[k])} placeholder={ph} onChange={(e) => set({ [k]: e.target.value } as Partial<Spec>)} />}</Field>
  const num = (k: keyof Spec, label: string, hint?: string, step: number | string = 'any') => <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Spec>)} />}</Field>

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => set(SAMPLE)} onClear={() => reset()} share />
      <div className="field"><span className="field-label">Where the request metrics come from</span>
        <Segmented label="Metric source" value={s.source} onChange={(v) => set({ source: v as Source, label: v === 'otel' ? 'service_name' : v === 'nginx' ? 'service' : 'job' })} options={(Object.keys(SOURCES) as Source[]).map((k) => ({ value: k, label: SOURCES[k].name }))} />
      </div>
      <p className="note">{src.note} Uses <span className="mono">{src.count}</span> and <span className="mono">{src.bucket}</span>.</p>
      <div className="tool-grid">
        {text('service', 'Service name', 'Used in titles and alert names.')}
        {text('label', 'Label that identifies it')}
        {text('value', 'Label value')}
        {text('window', 'Rate window', 'At least four scrape intervals.', '5m')}
        {num('scrape', 'Scrape interval (seconds)', undefined, 1)}
        <div className="field"><span className="field-label">Saturation from</span>
          <Segmented label="Saturation" value={s.sat} onChange={(v) => set({ sat: v as Sat })} options={[{ value: 'k8s', label: 'Kubernetes limits' }, { value: 'node', label: 'node_exporter' }, { value: 'none', label: 'None' }]} />
        </div>
        {s.sat === 'k8s' && text('namespace', 'Kubernetes namespace')}
      </div>
      <h3>Targets</h3>
      <div className="tool-grid">
        {num('latencyMs', 'p95 latency target (ms)', undefined, 1)}
        {num('errorPct', 'Error rate alert (%)')}
        {num('slo', 'Availability SLO (%)', `Error budget: ${budgetMin.toFixed(1)} minutes of failed requests in 30 days.`)}
      </div>

      <div className="gs-cards">
        {[['Latency', 'p50, p95 and p99 from the histogram, against your target.'], ['Traffic', 'Requests per second, with 5xx shown separately.'], ['Errors', 'Share of requests returning 5xx; budget-burn alerts page on it.'], ['Saturation', s.sat === 'none' ? 'Not included.' : 'CPU and memory used against limits.']].map(([t, d]) => <div key={t} className="gs-card"><strong>{t}</strong><span>{d}</span></div>)}
      </div>

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((t, i) => <li key={i} className={t.level}>{t.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'dash', label: 'Grafana dashboard JSON' }, { value: 'alerts', label: 'Prometheus alert rules' }, { value: 'promql', label: 'PromQL' }]} />
      </div>
      <OutputBox tool={TOOL} label={out === 'dash' ? 'Dashboard JSON' : out === 'alerts' ? 'rules.yml' : 'PromQL'} value={value} filename={out === 'dash' ? `${s.service || 'service'}-golden-signals.json` : out === 'alerts' ? `${s.service || 'service'}-rules.yml` : `${s.service || 'service'}.promql`} mime={out === 'dash' ? 'application/json' : 'text/plain'} minRows={14} />
      <p className="note">{out === 'dash' ? 'In Grafana: Dashboards → New → Import, paste the JSON and pick your Prometheus data source.' : out === 'alerts' ? 'Add to Prometheus rule_files, or import into Grafana Alerting or Mimir. The two burn-rate alerts follow the Google SRE workbook (14.4× over 1 hour and 6× over 6 hours).' : 'Paste into Grafana Explore or the Prometheus UI to check each query returns data.'} Runs in your browser.</p>
      <p className="note">Related: size your error budget with the <Link href="/apps/slo-error-budget">SLO and error budget calculator</Link>, estimate the bill with the <Link href="/apps/observability-cost">observability cost estimator</Link>, and add outside-in checks with the <Link href="/apps/synthetic-check-planner">synthetic check planner</Link>.</p>
    </div>
  )
}
