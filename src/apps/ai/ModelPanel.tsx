'use client'
import { LIBRARY, MODELS, sizeFor } from './models'
import type { useLocalModel } from './useLocalModel'

type Model = ReturnType<typeof useLocalModel>

/** Model choice, download size, progress, cancel and licence details, shared by the local AI tools. */
export function ModelPanel({ m, choices, onChoose }: { m: Model; choices?: string[]; onChoose?: (id: string) => void }) {
  const dev = m.device ?? (m.gpu ? 'webgpu' : 'wasm')
  const mb = sizeFor(m.spec, dev)
  const pct = m.progress && m.progress.total ? Math.min(100, Math.round((m.progress.loaded / m.progress.total) * 100)) : 0
  return (
    <div className="ai-panel">
      <div className="ai-row">
        {choices && choices.length > 1 && (
          <label className="ai-choose">Model{' '}
            <select value={m.spec.id} disabled={m.status === 'loading' || m.status === 'running'} onChange={(e) => onChoose?.(e.target.value)}>
              {choices.map((id) => <option key={id} value={id}>{MODELS[id].name} (~{sizeFor(MODELS[id], dev)} MB)</option>)}
            </select>
          </label>
        )}
        {m.status === 'idle' || m.status === 'error' ? (
          <button type="button" className="btn" onClick={() => void m.load()}>Download and load model (~{mb} MB)</button>
        ) : m.status === 'loading' ? (
          <button type="button" className="btn ghost" onClick={m.cancel}>Cancel download</button>
        ) : (
          <span className="ai-ready">● Ready on {m.device === 'webgpu' ? 'your GPU (WebGPU)' : 'your CPU (WebAssembly)'}</span>
        )}
        {m.status === 'ready' && m.device === 'webgpu' && <button type="button" className="linkish" onClick={() => void m.load('wasm')}>Use CPU instead</button>}
      </div>
      {m.status === 'loading' && (
        <div className="ai-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Model download">
          <div style={{ width: `${pct}%` }} />
          <span>{m.progress ? `${(m.progress.loaded / 1e6).toFixed(0)} of ${(m.progress.total / 1e6).toFixed(0)} MB` : 'Starting…'}{pct === 100 ? ' · preparing the model…' : ''}</span>
        </div>
      )}
      {m.error && <p className="st-error" role="alert">{m.error}</p>}
      <p className="note ai-note">
        <strong>Runs on your device.</strong> The model downloads once from Hugging Face and is cached by your browser; your data never leaves this page.{' '}
        {m.gpu === false && 'WebGPU isn’t available here, so it runs on the CPU, which is slower. '}
        {m.spec.note} Model: <a href={m.spec.licenceUrl} target="_blank" rel="noopener noreferrer">{m.spec.name}</a> ({m.spec.licence}), run with <a href={LIBRARY.url} target="_blank" rel="noopener noreferrer">{LIBRARY.name} {LIBRARY.version}</a> ({LIBRARY.licence}).
      </p>
    </div>
  )
}
