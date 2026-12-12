'use client'
import { Field, Segmented, ToolBar, useUrlState, type ToolProps, SourceLinks } from './kit'
import { DEFAULTS, GPUS, KV_BYTES, LAST_CHECKED, MODELS, QUANTS, fit, fmtGb, gpusNeeded, maxContext, memory, quantTable, speedLabel, usable, warnings, type Inputs, SOURCES } from './LlmVram.logic'

const TOOL = 'llm-vram-calculator'
const CTX = [2048, 4096, 8192, 16384, 32768, 65536, 131072]

export default function LlmVram({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const model = MODELS.find((m) => m.key === s.model)
  const gpu = GPUS.find((g) => g.key === s.gpu) ?? GPUS[0]
  const e = memory(s)
  const f = fit(e, s, model?.active, gpu, s.gpus)
  const need = gpusNeeded(e, gpu)
  const maxCtx = maxContext(s, gpu, s.gpus)
  const table = quantTable(s, model?.active, gpu)
  const warn = warnings(s, model, e, gpu)
  const pickModel = (key: string) => {
    const m = MODELS.find((x) => x.key === key)
    if (m) set({ model: key, params: m.params, layers: m.kvLayers ?? m.layers, kvHeads: m.kvHeads, headDim: m.headDim, ctx: Math.min(s.ctx, m.ctx) })
    else set({ model: 'custom' })
  }
  const num = (k: keyof Inputs, label: string, hint?: string, step = 1) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} step={step} value={s[k] as number} onChange={(ev) => set({ [k]: Math.max(0, Number(ev.target.value) || 0), model: 'custom' } as Partial<Inputs>)} />}</Field>
  )
  const pct = (v: number) => `${Math.max(0.5, (v / Math.max(e.total, usable(gpu) * s.gpus)) * 100)}%`
  const others = GPUS.map((g) => ({ g, n: gpusNeeded(e, g), f: fit(e, s, model?.active, g, 1) }))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ model: 'llama-3.1-70b', params: 70.6, layers: 80, kvHeads: 8, headDim: 128, quant: 'q4_k_m', ctx: 4096, gpu: 'rtx3090', gpus: 2 })} share />
      <div className="tool-grid">
        <Field label="Model">{(id) => <select id={id} value={s.model} onChange={(ev) => pickModel(ev.target.value)}>{MODELS.map((m) => <option key={m.key} value={m.key}>{m.name}</option>)}<option value="custom">Custom…</option></select>}</Field>
        <Field label="Weights" hint={QUANTS.find((q) => q.key === s.quant)?.note}>{(id) => <select id={id} value={s.quant} onChange={(ev) => set({ quant: ev.target.value })}>{QUANTS.map((q) => <option key={q.key} value={q.key}>{q.label} (~{q.bits} bits)</option>)}</select>}</Field>
        <Field label="Context length (tokens)" hint={model ? `${model.name} supports up to ${model.ctx.toLocaleString('en-GB')}` : undefined}>{(id) => <select id={id} value={s.ctx} onChange={(ev) => set({ ctx: Number(ev.target.value) })}>{[...new Set([...CTX, s.ctx])].sort((a, b) => a - b).map((c) => <option key={c} value={c}>{c >= 1024 ? `${c / 1024}K` : c}</option>)}</select>}</Field>
        {num('batch', 'Concurrent sequences', 'Users or requests served at once (batch size)')}
      </div>
      {s.model === 'custom' && <div className="tool-grid">
        {num('params', 'Parameters (billions)', 'Total, including all experts', 0.1)}
        {num('layers', 'Layers', 'num_hidden_layers in config.json')}
        {num('kvHeads', 'KV heads', 'num_key_value_heads (fewer than attention heads with GQA)')}
        {num('headDim', 'Head dimension', 'hidden_size ÷ num_attention_heads, usually 128')}
      </div>}
      <div className="tool-grid">
        <Field label="GPU or Mac">{(id) => <select id={id} value={s.gpu} onChange={(ev) => set({ gpu: ev.target.value })}>{GPUS.map((g) => <option key={g.key} value={g.key}>{g.name}</option>)}</select>}</Field>
        {num('gpus', 'How many', 'Several GPUs pool their memory')}
        <div className="field"><span className="field-label">KV cache precision</span><Segmented label="KV cache" value={s.kv} onChange={(kv) => set({ kv })} options={Object.keys(KV_BYTES).map((k) => ({ value: k, label: k.toUpperCase() }))} /></div>
        {num('eff', 'Bandwidth efficiency %', '50–70% is typical for llama.cpp and vLLM')}
      </div>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Memory needed</span><span className="stat-value mono">{fmtGb(e.total)}</span></div>
        <div className="stat"><span className="stat-label">Available</span><span className="stat-value mono">{fmtGb(usable(gpu) * s.gpus)}</span></div>
        <div className="stat"><span className="stat-label">Fits?</span><span className="stat-value" style={{ color: f.fits ? 'var(--lime)' : 'var(--rose)' }}>{f.fits ? `Yes, ${fmtGb(f.headroom)} spare` : need ? `No: needs ${need} of these` : 'No'}</span></div>
        <div className="stat"><span className="stat-label">Speed (estimate)</span><span className="stat-value mono">{f.tps ? `~${Math.round(f.tps)} tok/s` : '–'}</span></div>
      </div>

      <div className="vram-bar" role="img" aria-label={`Weights ${fmtGb(e.weights)}, KV cache ${fmtGb(e.kv)}, overhead ${fmtGb(e.overhead)}`}>
        <span className="w" style={{ width: pct(e.weights) }} title={`Weights ${fmtGb(e.weights)}`} />
        <span className="k" style={{ width: pct(e.kv) }} title={`KV cache ${fmtGb(e.kv)}`} />
        <span className="o" style={{ width: pct(e.overhead) }} title={`Overhead ${fmtGb(e.overhead)}`} />
        <i className="cap" style={{ left: `${Math.min(100, (usable(gpu) * s.gpus / Math.max(e.total, usable(gpu) * s.gpus)) * 100)}%` }} />
      </div>
      <p className="vram-legend"><span className="w" />Weights {fmtGb(e.weights)} <span className="k" />KV cache {fmtGb(e.kv)} ({Math.round(e.kvPerToken / 1024)} KB per token) <span className="o" />Runtime overhead {fmtGb(e.overhead)} <span className="cap-key" />Usable memory</p>

      <div className={`callout ${f.fits ? 'tip' : 'warning'}`}>
        <strong>{f.fits ? 'Verdict' : 'Doesn’t fit'}</strong>
        {f.fits
          ? <>Runs on {s.gpus > 1 ? `${s.gpus} × ` : ''}{gpu.name} at roughly {Math.round(f.tps!)} tokens per second: {speedLabel(f.tps!).toLowerCase()}. Longest context that fits: {maxCtx.toLocaleString('en-GB')} tokens.</>
          : <>It needs {fmtGb(e.total)} but {gpu.name}{s.gpus > 1 ? ` × ${s.gpus}` : ''} gives {fmtGb(usable(gpu) * s.gpus)}. Try a smaller quantisation, a shorter context or a Q8 KV cache{need ? `, or use ${need} of these GPUs` : ''}. llama.cpp can also offload some layers to system RAM, at a large speed cost.</>}
        {f.note && <> {f.note}.</>}
      </div>
      {warn.length > 0 && <ul className="vram-warn">{warn.map((w, i) => <li key={i}>{w}</li>)}</ul>}

      <h3>Every quantisation on this hardware</h3>
      <div className="table-wrap"><table className="result">
        <thead><tr><th>Weights</th><th>Memory</th><th>Fits?</th><th>Speed</th><th>Quality</th></tr></thead>
        <tbody>{table.map(({ q, e: x, f: y }) => <tr key={q.key} className={q.key === s.quant ? 'on' : undefined}><td><button type="button" className="linkish" onClick={() => set({ quant: q.key })}>{q.label}</button></td><td className="mono">{fmtGb(x.total)}</td><td>{y.fits ? '✓' : '✗'}</td><td className="mono">{y.tps ? `~${Math.round(y.tps)} tok/s` : '–'}</td><td className="muted">{q.note}</td></tr>)}</tbody>
      </table></div>

      <h3>Which hardware runs this configuration</h3>
      <div className="table-wrap"><table className="result">
        <thead><tr><th>GPU or Mac</th><th>Memory</th><th>Bandwidth</th><th>Fits on one?</th><th>Needed</th><th>Speed on one</th></tr></thead>
        <tbody>{others.map(({ g, n, f: y }) => <tr key={g.key} className={g.key === s.gpu ? 'on' : undefined}><td><button type="button" className="linkish" onClick={() => set({ gpu: g.key })}>{g.name}</button></td><td className="mono">{g.vram} GB</td><td className="mono">{g.bw} GB/s</td><td>{y.fits ? '✓' : '✗'}</td><td className="mono">{n ?? '>8'}</td><td className="mono">{y.tps ? `~${Math.round(y.tps)} tok/s` : '–'}</td></tr>)}</tbody>
      </table></div>

      <p className="note">
        Memory = weights (parameters × bits per weight) + KV cache (2 × layers × KV heads × head dimension × bytes × context × sequences) + runtime overhead. For models with sliding-window attention (gpt-oss), only the layers that keep the whole context are counted. Speed assumes generation is limited by memory bandwidth, which it is for single users; prompt processing is much faster. Real numbers vary by ±20% with the runtime (llama.cpp, Ollama, vLLM, MLX), drivers and settings.
        Model architectures from their published configs; GPU figures from vendor specifications; last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /> {model && <>Licence: {model.licence}.</>}
      </p>
    </div>
  )
}
