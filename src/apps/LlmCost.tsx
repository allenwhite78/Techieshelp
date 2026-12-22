'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, ToolBar, useUrlState, type ToolProps } from './kit'
import { LAST_CHECKED, MODELS, SOURCES, compareAll, estimateTokens, formatTokens, formatUsd, type Model } from './LlmCost.logic'

const TOOL = 'llm-cost-estimator'
const PRESETS = {
  chat: { label: 'Support chatbot', inTok: 3000, outTok: 400, cached: 60, reqs: 2000 },
  rag: { label: 'RAG search over docs', inTok: 12000, outTok: 600, cached: 30, reqs: 1000 },
  summary: { label: 'Document summaries', inTok: 25000, outTok: 1200, cached: 0, reqs: 200 },
  agent: { label: 'Coding / agent loop', inTok: 60000, outTok: 3000, cached: 80, reqs: 500 },
  classify: { label: 'Ticket classification', inTok: 800, outTok: 20, cached: 50, reqs: 20000 },
} as const
type PresetKey = keyof typeof PRESETS

const SAMPLE = { inTok: 3000, outTok: 400, cached: 60, reqs: 2000, days: 30, batch: false, providers: 'Anthropic,OpenAI,Google', cIn: 0, cCached: 0, cOut: 0 }
const PROVIDERS = ['Anthropic', 'OpenAI', 'Google'] as const

const num = (v: string, max = 1e9) => Math.max(0, Math.min(max, Number(v) || 0))

export default function LlmCost({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(SAMPLE, query)
  const [text, setText] = useState('')
  const providers = s.providers.split(',').filter(Boolean)
  const custom: Model[] = s.cIn || s.cOut ? [{ key: 'custom', provider: 'Custom', name: 'Your own rates', input: s.cIn, cached: s.cCached || s.cIn, output: s.cOut, batch: 1 }] : []
  const models = [...MODELS.filter((m) => providers.includes(m.provider)), ...custom]
  const usage = { inputTokens: s.inTok, outputTokens: s.outTok, cachedPct: s.cached, requestsPerDay: s.reqs, daysPerMonth: s.days, batch: s.batch }
  const results = compareAll(models, usage)
  const max = Math.max(...results.map((r) => r.monthly), 0.000001)
  const first = results[0]
  const toggleProvider = (p: string) => set({ providers: (providers.includes(p) ? providers.filter((x) => x !== p) : [...providers, p]).join(',') })
  const applyPreset = (k: PresetKey) => { const p = PRESETS[k]; set({ inTok: p.inTok, outTok: p.outTok, cached: p.cached, reqs: p.reqs }) }

  const csv = ['provider,model,input_per_mtok,cached_per_mtok,output_per_mtok,cost_per_request,cost_per_month,cost_per_year',
    ...results.map((r) => [r.model.provider, `"${r.model.name}"`, r.rates.input, r.rates.cached, r.rates.output, r.perRequest.toFixed(6), r.monthly.toFixed(2), r.annual.toFixed(2)].join(','))].join('\n')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(SAMPLE)} onClear={() => reset({ ...SAMPLE, inTok: 0, outTok: 0, reqs: 0, cached: 0 })} share />

      <div className="field">
        <span className="field-label">Start from a typical workload</span>
        <div className="pill-row">{(Object.keys(PRESETS) as PresetKey[]).map((k) => <button key={k} type="button" className="pill" onClick={() => applyPreset(k)}>{PRESETS[k].label}</button>)}</div>
      </div>

      <div className="tool-grid">
        <Field label="Input tokens per request" hint="System prompt + history + retrieved context + the question">{(id) => <input id={id} type="number" min={0} value={s.inTok} onChange={(e) => set({ inTok: num(e.target.value, 10_000_000) })} />}</Field>
        <Field label="Output tokens per request" hint="Include reasoning/thinking tokens: they are billed as output">{(id) => <input id={id} type="number" min={0} value={s.outTok} onChange={(e) => set({ outTok: num(e.target.value, 10_000_000) })} />}</Field>
        <Field label="Requests per day">{(id) => <input id={id} type="number" min={0} value={s.reqs} onChange={(e) => set({ reqs: num(e.target.value) })} />}</Field>
        <Field label="Days per month" hint="30 for always-on, ~22 for business days">{(id) => <input id={id} type="number" min={1} max={31} value={s.days} onChange={(e) => set({ days: Math.max(1, num(e.target.value, 31)) })} />}</Field>
        <Field label={`Input served from cache: ${s.cached}%`} hint="A stable system prompt or document that is reused gets cheap cache-hit pricing">{(id) => <input id={id} type="range" min={0} max={95} step={5} value={s.cached} onChange={(e) => set({ cached: num(e.target.value, 95) })} />}</Field>
        <div className="field">
          <Check label="Use the batch API (about 50% off)" checked={s.batch} onChange={(batch) => set({ batch })} hint="For work that can wait up to 24 hours, such as overnight summaries" />
          <span className="field-label" style={{ marginTop: 8 }}>Providers</span>
          <div className="pill-row">{PROVIDERS.map((p) => <button key={p} type="button" className={`pill ${providers.includes(p) ? 'on' : ''}`} aria-pressed={providers.includes(p)} onClick={() => toggleProvider(p)}>{p}</button>)}</div>
        </div>
      </div>

      <details className="matrix">
        <summary>Count tokens from sample text, or add your own rates</summary>
        <div className="tool-cols">
          <Field label={`Sample prompt: about ${formatTokens(estimateTokens(text))} tokens`} hint="Stays in your browser and isn’t added to the share link. Roughly 4 characters per token.">
            {(id) => <textarea id={id} rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste a typical prompt…" />}
          </Field>
          <div>
            <button type="button" className="btn ghost sm" disabled={!text} onClick={() => set({ inTok: estimateTokens(text) })}>Use as input tokens</button>
            <div className="tool-grid" style={{ marginTop: 12, gap: 10 }}>
              <Field label="Your input $/M">{(id) => <input id={id} type="number" min={0} step="0.01" value={s.cIn} onChange={(e) => set({ cIn: num(e.target.value, 1000) })} />}</Field>
              <Field label="Cached $/M">{(id) => <input id={id} type="number" min={0} step="0.01" value={s.cCached} onChange={(e) => set({ cCached: num(e.target.value, 1000) })} />}</Field>
              <Field label="Output $/M">{(id) => <input id={id} type="number" min={0} step="0.01" value={s.cOut} onChange={(e) => set({ cOut: num(e.target.value, 1000) })} />}</Field>
            </div>
            <p className="muted" style={{ fontSize: 13 }}>Use this for negotiated rates, Microsoft Foundry, Amazon Bedrock or Google Cloud pricing, or a model not listed.</p>
          </div>
        </div>
      </details>

      {first && (
        <p className="callout tip" aria-live="polite">
          <strong>Cheapest: {first.model.name}</strong>
          {formatUsd(first.monthly)} a month ({formatUsd(first.annual)} a year) for {formatTokens(first.monthlyTokens.input)} input and {formatTokens(first.monthlyTokens.output)} output tokens a month.
          Cheaper isn’t always better: test quality on your own prompts before you choose.
        </p>
      )}

      <div className="table-wrap">
        <table className="result">
          <thead><tr><th>Model</th><th>$/M in · cached · out</th><th>Per request</th><th>Per month</th><th style={{ width: '28%' }} aria-hidden="true"></th></tr></thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.model.key}>
                <td><strong>{r.model.name}</strong> <span className="muted" style={{ fontSize: 13 }}>{r.model.provider}</span>{r.longContext && <div className="muted" style={{ fontSize: 12.5 }}>Long-context rates (over {formatTokens(r.model.long!.over)} input)</div>}{r.model.next && <div className="muted" style={{ fontSize: 12.5 }}>{`$${r.model.next.input.toFixed(2)} in and $${r.model.next.output.toFixed(2)} out from ${r.model.next.from.split('-').reverse().join('/')}`}</div>}</td>
                <td className="mono" style={{ fontSize: 13.5 }}>{r.rates.input} · {r.rates.cached} · {r.rates.output}</td>
                <td className="mono">{formatUsd(r.perRequest)}</td>
                <td className="mono accent">{formatUsd(r.monthly)}</td>
                <td aria-hidden="true"><div className="bar" style={{ width: `${Math.max(1, (r.monthly / max) * 100)}%` }} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <OutputBox tool={TOOL} label="CSV" value={results.length ? csv : ''} filename="llm-cost-estimate.csv" mime="text/csv" minRows={4} />

      <p className="note">
        USD per million tokens at standard pay-as-you-go rates, last checked {LAST_CHECKED}. Not included: cache-write surcharges (Anthropic charges 1.25× input to write a 5-minute cache), Gemini Flash cache storage per hour, Gemini Helium’s and Gemini 4’s 1.25× cache-write rate from 12 January 2027, tool and search fees, images and audio, regional or data-residency uplifts, and priority tiers.
        Tokenisers differ, so the same text can be a different number of tokens on each model (newer Claude models produce about 30% more). Prices change often: check the sources before you commit a budget:{' '}
        {SOURCES.map((src, i) => <span key={src.url}>{i ? ', ' : ''}<a href={src.url} target="_blank" rel="noopener noreferrer">{src.label}</a></span>)}.
      </p>
    </div>
  )
}
