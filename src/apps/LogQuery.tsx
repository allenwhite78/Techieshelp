'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { BINS, DEFAULT_QUERY, OPS, PLATFORMS, PRESETS, RANGES, validate, type AggFn, type Filter, type Op, type Query } from './LogQuery.logic'

const TOOL = 'log-query-translator'
const AGGS: { v: AggFn; l: string }[] = [{ v: 'count', l: 'Count' }, { v: 'dcount', l: 'Distinct count of' }, { v: 'sum', l: 'Sum of' }, { v: 'avg', l: 'Average of' }, { v: 'min', l: 'Minimum of' }, { v: 'max', l: 'Maximum of' }, { v: 'p95', l: '95th percentile of' }, { v: 'p99', l: '99th percentile of' }]

export default function LogQuery(_: ToolProps) {
  // Field values can include hostnames, users and IPs, so queries are kept in this browser only.
  const [q, setQ, clear] = useLocalDraft<Query>(TOOL, { ...DEFAULT_QUERY, filters: [], source: '' })
  const [show, setShow] = useState<(typeof PLATFORMS)[number]['key'] | 'all'>('all')
  const set = (p: Partial<Query>) => setQ({ ...q, ...p })
  const setF = (i: number, p: Partial<Filter>) => set({ filters: q.filters.map((f, k) => (k === i ? { ...f, ...p } : f)) })
  const warn = validate(q)
  const outs = PLATFORMS.filter((p) => show === 'all' || p.key === show)
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setQ(DEFAULT_QUERY)} onClear={clear}>
        <select aria-label="Example queries" value="" onChange={(e) => { const p = PRESETS.find((x) => x.key === e.target.value); if (p) setQ(p.q) }} style={{ maxWidth: 280 }}>
          <option value="">Examples…</option>{PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
        </select>
      </ToolBar>
      <div className="tool-grid">
        <Field label="Source" hint="Table (KQL), index (Splunk), stream selector or job (Loki), log group, or index pattern">{(id) => <input id={id} className="mono" value={q.source} onChange={(e) => set({ source: e.target.value })} placeholder="AppRequests" spellCheck={false} />}</Field>
        <Field label="Time range">{(id) => <select id={id} value={q.range} onChange={(e) => set({ range: e.target.value })}>{RANGES.map((r) => <option key={r} value={r}>Last {r}</option>)}</select>}</Field>
        <Field label="Free-text search" hint="Optional: matches anywhere in the event">{(id) => <input id={id} value={q.text} onChange={(e) => set({ text: e.target.value })} spellCheck={false} />}</Field>
      </div>

      <div className="field"><span className="field-label">Filters (all must match)</span>
        <div className="lq-filters">
          {q.filters.map((f, i) => (
            <div key={i} className="lq-filter">
              <input aria-label={`Filter ${i + 1} field`} className="mono" value={f.field} onChange={(e) => setF(i, { field: e.target.value })} placeholder="field" spellCheck={false} />
              <select aria-label={`Filter ${i + 1} operator`} value={f.op} onChange={(e) => setF(i, { op: e.target.value as Op })}>{OPS.map((o) => <option key={o.op} value={o.op}>{o.label}</option>)}</select>
              {f.op !== 'exists' ? <input aria-label={`Filter ${i + 1} value`} className="mono" value={f.value} onChange={(e) => setF(i, { value: e.target.value })} placeholder="value" spellCheck={false} /> : <span />}
              <button type="button" className="btn ghost sm" aria-label={`Remove filter ${i + 1}`} onClick={() => set({ filters: q.filters.filter((_, k) => k !== i) })}>✕</button>
            </div>
          ))}
          <button type="button" className="btn ghost sm" onClick={() => set({ filters: [...q.filters, { field: '', op: '=', value: '' }] })}>+ Add filter</button>
        </div>
      </div>

      <Segmented label="Result" value={q.mode} onChange={(mode) => set({ mode })} options={[{ value: 'raw', label: 'Matching events' }, { value: 'agg', label: 'Summarise' }]} />
      {q.mode === 'raw' ? (
        <div className="tool-grid">
          <Field label="Fields to show" hint="Comma-separated; blank shows the whole event">{(id) => <input id={id} className="mono" value={q.fields} onChange={(e) => set({ fields: e.target.value })} spellCheck={false} />}</Field>
          <Field label="Limit">{(id) => <input id={id} className="mono" type="number" min={1} value={q.limit} onChange={(e) => set({ limit: Math.max(1, Number(e.target.value) || 1) })} />}</Field>
          <div className="field"><Check label="Newest first" checked={q.sortDesc} onChange={(sortDesc) => set({ sortDesc })} /></div>
        </div>
      ) : (
        <div className="tool-grid">
          <Field label="Calculate">{(id) => <select id={id} value={q.agg} onChange={(e) => set({ agg: e.target.value as AggFn })}>{AGGS.map((a) => <option key={a.v} value={a.v}>{a.l}</option>)}</select>}</Field>
          {q.agg !== 'count' && <Field label="Field">{(id) => <input id={id} className="mono" value={q.aggField} onChange={(e) => set({ aggField: e.target.value })} placeholder="duration_ms" spellCheck={false} />}</Field>}
          <Field label="Group by" hint="Comma-separated fields">{(id) => <input id={id} className="mono" value={q.by} onChange={(e) => set({ by: e.target.value })} spellCheck={false} />}</Field>
          <Field label="Over time, every">{(id) => <select id={id} value={q.bin} onChange={(e) => set({ bin: e.target.value })}>{BINS.map((b) => <option key={b} value={b}>{b || 'No time buckets'}</option>)}</select>}</Field>
          {!q.bin && <Field label="Top">{(id) => <input id={id} className="mono" type="number" min={1} value={q.limit} onChange={(e) => set({ limit: Math.max(1, Number(e.target.value) || 1) })} />}</Field>}
        </div>
      )}
      <Check label="Logs are JSON (Loki: add the json parser)" checked={q.json} onChange={(json) => set({ json })} />
      {warn.length > 0 && <ul className="vram-warn">{warn.map((w, i) => <li key={i}>{w}</li>)}</ul>}

      <Segmented label="Show" value={show} onChange={setShow} options={[{ value: 'all', label: 'All' }, ...PLATFORMS.map((p) => ({ value: p.key, label: p.label }))]} />
      <div className="lq-outs">
        {outs.map((p) => <OutputBox key={p.key} tool={TOOL} label={`${p.label} · ${p.sub}`} value={q.source || q.filters.length ? p.fn(q) : ''} minRows={5} placeholder="Add a source or a filter" />)}
      </div>
      <p className="note">Field names are used as you type them; platforms name things differently (for example TimeGenerated, _time and @timestamp), so map your own schema. Check the result in each tool before saving it as an alert or dashboard. Saved in this browser only.</p>
    </div>
  )
}
