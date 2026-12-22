'use client'
import { Check, Field, SourceLinks, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, EMBEDDERS, LAST_CHECKED, LLMS, SOURCES, STORES, advice, big, plan, usd, type Inputs } from './RagPlanner.logic'

const TOOL = 'rag-planner'

export default function RagPlanner({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const p = plan(s)
  const tips = advice(s, p)
  const num = (k: keyof Inputs, label: string, hint?: React.ReactNode, step: number | string = 'any') => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Inputs>)} />}</Field>
  )
  const parts = [
    { label: 'Generation (LLM)', v: p.llmMonthly, c: 'var(--violet)' },
    { label: 'Vector storage', v: p.storageMonthly, c: 'var(--cyan)' },
    { label: 'Re-embedding changes', v: p.embedMonthly, c: 'var(--amber)' },
    { label: 'Query embeddings', v: p.embedQuery, c: 'var(--lime)' },
  ]
  // Show one document being chunked, to scale.
  const show = Math.min(p.chunksPerDoc, 12)
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <h3>1. Your documents</h3>
      <div className="tool-grid">
        {num('docs', 'Documents', undefined, 1)}
        {num('pagesPerDoc', 'Pages per document (average)')}
        {num('tokensPerPage', 'Tokens per page', '~500 for a dense page of prose; 250 for slides')}
        {num('churnPct', 'Changed each month %', 'New or edited content to re-embed')}
      </div>
      <h3>2. Chunking</h3>
      <div className="tool-grid">
        {num('chunk', 'Chunk size (tokens)', undefined, 1)}
        {num('overlap', 'Overlap (tokens)', 'Repeated between neighbouring chunks so ideas aren’t cut in half', 1)}
      </div>
      <div className="rag-doc" role="img" aria-label={`One document of ${p.tokensPerDoc} tokens split into ${p.chunksPerDoc} chunks`}>
        {Array.from({ length: show }, (_, k) => <span key={k} style={{ left: `${(k * p.step / p.tokensPerDoc) * 100}%`, width: `${(Math.min(s.chunk, p.tokensPerDoc) / p.tokensPerDoc) * 100}%`, top: `${(k % 3) * 9}px` }} />)}
      </div>
      <p className="muted" style={{ fontSize: 14 }}>One {p.tokensPerDoc.toLocaleString('en-GB')}-token document becomes {p.chunksPerDoc} chunk{p.chunksPerDoc === 1 ? '' : 's'}{p.chunksPerDoc > show ? ` (first ${show} shown)` : ''}. Overlap adds {(p.overlapWaste * 100).toFixed(0)}% to what’s embedded.</p>

      <h3>3. Embeddings and vector store</h3>
      <div className="tool-grid">
        <Field label="Embedding model">{(id) => <select id={id} value={s.embedder} onChange={(e) => { const m = EMBEDDERS.find((x) => x.key === e.target.value); if (m) set({ embedder: m.key, embedPrice: m.pricePerM, dims: m.dims }) }}>{EMBEDDERS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>}</Field>
        {num('embedPrice', 'Price per million tokens ($)')}
        {num('dims', 'Dimensions', 'Some models let you shorten vectors to save space', 1)}
        <Field label="Vector precision">{(id) => <select id={id} value={s.bytesPerDim} onChange={(e) => set({ bytesPerDim: Number(e.target.value) })}><option value={4}>float32 (4 bytes)</option><option value={2}>float16 / halfvec (2 bytes)</option><option value={1}>int8 (1 byte)</option><option value={0.125}>binary (1 bit)</option></select>}</Field>
      </div>
      <div className="tool-grid">
        <Field label="Vector store" hint={STORES.find((x) => x.key === s.store)?.note}>{(id) => <select id={id} value={s.store} onChange={(e) => { const m = STORES.find((x) => x.key === e.target.value); if (m) set({ store: m.key, storePrice: m.perGbMonth }) }}>{STORES.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>}</Field>
        {num('storePrice', 'Storage $ per GB-month')}
        {num('indexOverhead', 'Index overhead %', 'HNSW graphs add 30–100%')}
        {num('metaBytes', 'Metadata bytes per chunk', 'Source, title, page, permissions', 1)}
      </div>
      <Check label="Store the chunk text alongside the vector" checked={s.storeText} onChange={(storeText) => set({ storeText })} />

      <h3>4. Questions and answers</h3>
      <div className="tool-grid">
        {num('queries', 'Questions per month', undefined, 1)}
        {num('topK', 'Chunks retrieved per question (top-k)', undefined, 1)}
        <Field label="Model">{(id) => <select id={id} value={s.llm} onChange={(e) => { const m = LLMS.find((x) => x.key === e.target.value); if (m) set({ llm: m.key, inPrice: m.inPerM, outPrice: m.outPerM, context: m.context }) }}>{LLMS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>}</Field>
        {num('inPrice', 'Input $ per million tokens')}
        {num('outPrice', 'Output $ per million tokens')}
        {num('context', 'Context window (tokens)', undefined, 1)}
        {num('systemTokens', 'System prompt tokens', undefined, 1)}
        {num('answerTokens', 'Answer tokens', undefined, 1)}
      </div>
      <Check label="Use a re-ranker" checked={s.rerank} onChange={(rerank) => set({ rerank })} hint="Fetch more candidates, keep only the best few" />

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Chunks / vectors</span><span className="stat-value mono">{big(p.chunks)}</span></div>
        <div className="stat"><span className="stat-label">Embed once</span><span className="stat-value mono">{usd(p.embedOnce)}</span><small className="muted">{big(p.embedTokens)} tokens</small></div>
        <div className="stat"><span className="stat-label">Vector storage</span><span className="stat-value mono">{p.storageGb < 1 ? `${(p.storageGb * 1000).toFixed(0)} MB` : `${p.storageGb.toFixed(1)} GB`}</span><small className="muted">{p.ramGb.toFixed(1)} GB of vectors for RAM</small></div>
        <div className="stat"><span className="stat-label">Per question</span><span className="stat-value mono">{usd(p.perQuery)}</span><small className="muted">{p.inputPerQuery.toLocaleString('en-GB')} tokens in</small></div>
        <div className="stat"><span className="stat-label">Per month</span><span className="stat-value mono">{usd(p.monthly)}</span></div>
      </div>
      <div className="vram-bar" role="img" aria-label="Monthly cost breakdown">
        {parts.map((x) => <span key={x.label} style={{ width: `${p.monthly ? (x.v / p.monthly) * 100 : 0}%`, background: x.c }} title={`${x.label} ${usd(x.v)}`} />)}
      </div>
      <p className="vram-legend">{parts.map((x) => <span key={x.label} style={{ display: 'contents' }}><span style={{ background: x.c }} />{x.label} {usd(x.v)} </span>)}</p>
      {tips.length > 0 && <ul className="vram-warn">{tips.map((t, k) => <li key={k}>{t}</li>)}</ul>}
      <p className="note">Token counts assume about 4 characters per token for English. Storage = vectors × (dimensions × bytes + metadata + text) plus index overhead. Prices are editable examples, last checked {LAST_CHECKED}; managed services also charge for compute, reads and writes. Excludes the application, hosting and the people to run it.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
