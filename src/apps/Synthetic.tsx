'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, SourceLinks, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, KINDS, LAST_CHECKED, SAMPLE, SOURCES, blackbox, checks, csv, datadog, detect, k6, quotes, runs, totals, usd, type Check, type Kind, type Plan } from './Synthetic.logic'

const TOOL = 'synthetic-check-planner'

/** Sentences in table cells: wrap them so the Notes column stays on screen. */
const WRAP = { whiteSpace: 'normal', minWidth: 180, textAlign: 'left' } as const

export default function Synthetic(_: ToolProps) {
  // URLs and hostnames are environment-specific: kept in this browser only.
  const [p, setP, clear] = useLocalDraft<Plan>(TOOL, EMPTY)
  const [out, setOut] = useState<'blackbox' | 'k6' | 'dd' | 'csv'>('blackbox')
  const set = (x: Partial<Plan>) => setP({ ...p, ...x })
  const setC = (i: number, x: Partial<Check>) => set({ checks: p.checks.map((c, k) => (k === i ? { ...c, ...x } : c)) })
  const t = totals(p)
  const qs = quotes(p)
  const tips = checks(p)
  const value = out === 'blackbox' ? blackbox(p) : out === 'k6' ? k6(p) : out === 'dd' ? datadog(p) : csv(p)
  const n = (v: number, on: (x: number) => void, label: string) => <input aria-label={label} className="mono" type="number" min={1} value={v} onChange={(e) => on(Math.max(1, Math.round(Number(e.target.value) || 1)))} />

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setP(SAMPLE)} onClear={clear} />
      <div className="table-wrap"><table className="result compact rt-edit">
        <thead><tr><th>Check</th><th>Type</th><th>URL or host</th><th>Every (min)</th><th>Locations</th><th>Expect (status or text)</th><th>Pages</th><th>Runs a month</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{p.checks.map((c, i) => (
          <tr key={i}>
            <td><input aria-label="Check name" value={c.name} onChange={(e) => setC(i, { name: e.target.value })} /></td>
            <td><select aria-label="Type" value={c.kind} onChange={(e) => setC(i, { kind: e.target.value as Kind })}>{(Object.keys(KINDS) as Kind[]).map((k) => <option key={k} value={k}>{KINDS[k]}</option>)}</select></td>
            <td><input aria-label="Target" className="mono" value={c.target} onChange={(e) => setC(i, { target: e.target.value })} /></td>
            <td>{n(c.every, (v) => setC(i, { every: v }), 'Every minutes')}</td>
            <td>{n(c.locations, (v) => setC(i, { locations: Math.min(10, v) }), 'Locations')}</td>
            <td><input aria-label="Expect" value={c.expect} disabled={c.kind === 'ssl' || c.kind === 'dns' || c.kind === 'tcp'} onChange={(e) => setC(i, { expect: e.target.value })} /></td>
            <td><input type="checkbox" aria-label="Pages someone" checked={c.critical} onChange={(e) => setC(i, { critical: e.target.checked })} /></td>
            <td className="mono">{runs(c).toLocaleString()}</td>
            <td><button type="button" className="btn ghost sm" aria-label={`Remove ${c.name}`} onClick={() => set({ checks: p.checks.filter((_, k) => k !== i) })}>✕</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ checks: [...p.checks, { name: `Check ${p.checks.length + 1}`, target: 'https://', kind: 'http', every: 5, locations: 2, critical: false, expect: '200' }] })}>+ Add a check</button>

      <div className="tool-grid">
        <Field label="Consecutive failures before alerting">{(id) => <input id={id} className="mono" type="number" min={1} max={10} value={p.failures} onChange={(e) => set({ failures: Math.min(10, Math.max(1, Number(e.target.value) || 1)) })} />}</Field>
        <Field label="Warn before certificate expiry (days)">{(id) => <input id={id} className="mono" type="number" min={1} value={p.certDays} onChange={(e) => set({ certDays: Math.max(1, Number(e.target.value) || 1) })} />}</Field>
      </div>

      {p.checks.length > 0 && (
        <>
          <div className="stat-row">
            <div className="stat"><span>API runs a month</span><strong>{t.api.toLocaleString()}</strong></div>
            <div className="stat"><span>Browser runs a month</span><strong>{t.browser.toLocaleString()}</strong></div>
            <div className="stat"><span>Slowest critical alert</span><strong>{p.checks.some((c) => c.critical) ? `${Math.max(...p.checks.filter((c) => c.critical).map((c) => detect(c, p.failures)))} min` : '–'}</strong></div>
          </div>
          <h3>Monthly cost</h3>
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>Platform</th><th>Cost a month</th><th>How it’s charged</th><th>Notes</th></tr></thead>
            <tbody>{qs.map((q) => (
              <tr key={q.name}><td>{q.name}</td><td className="mono">{!q.browser && t.browser ? `${usd(q.total)} + browser elsewhere` : q.plus ? `${usd(q.total)} + ${q.plus}` : usd(q.total)}</td><td style={WRAP}>{q.detail}</td><td style={WRAP}>{q.note}</td></tr>
            ))}</tbody>
          </table></div>
          <p className="note">List prices in US dollars, last checked {LAST_CHECKED}. A month is counted as 43,200 minutes, as the vendors do.<SourceLinks sources={SOURCES} /></p>
        </>
      )}

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((a, i) => <li key={i} className={a.level}>{a.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'blackbox', label: 'Prometheus blackbox_exporter' }, { value: 'k6', label: 'k6 script' }, { value: 'dd', label: 'Datadog Terraform' }, { value: 'csv', label: 'Plan (CSV)' }]} />
      </div>
      <OutputBox tool={TOOL} label={out === 'blackbox' ? 'blackbox.yml, scrape config and alerts' : out === 'k6' ? 'checks.js' : out === 'dd' ? 'synthetics.tf' : 'CSV'} value={value} filename={out === 'blackbox' ? 'blackbox.yml' : out === 'k6' ? 'checks.js' : out === 'dd' ? 'synthetics.tf' : 'synthetic-checks.csv'} mime="text/plain" minRows={14} />
      <p className="note">Run probes from outside your own network, or they’ll miss DNS, CDN and internet routing problems. Runs in your browser; URLs are kept only on this device.</p>
      <p className="note">Related: alert on what users feel with the <Link href="/apps/golden-signals-dashboard">golden signals dashboard</Link>, and decode certificates with the <Link href="/apps/cert-toolkit">certificate toolkit</Link>.</p>
    </div>
  )
}
