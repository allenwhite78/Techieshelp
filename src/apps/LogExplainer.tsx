'use client'
import { useMemo, useRef, useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, ToolBar, useDebounced, type ToolProps } from './kit'
import { ModelPanel } from './ai/ModelPanel'
import { useLocalModel } from './ai/useLocalModel'
import { LOG_TYPES, SAMPLE, TEMPLATES, approxTokens, buildMessages, detectType, knownCodes, prepare, putBack, type LogType, type Template } from './LogExplainer.logic'

const TOOL = 'local-log-explainer'
const CHOICES = ['smollm2-360m', 'qwen2.5-0.5b']

export default function LogExplainer(_: ToolProps) {
  const [modelId, setModelId] = useState('qwen2.5-0.5b')
  const m = useLocalModel(modelId)
  // Logs hold hostnames, IPs and users: page state only, never saved or put in the URL.
  const [log, setLog] = useState('')
  const [typeOverride, setTypeOverride] = useState<LogType | ''>('')
  const [template, setTemplate] = useState<Template>('explain')
  const [question, setQuestion] = useState('')
  const [doRedact, setDoRedact] = useState(true)
  const [context, setContext] = useState(2)
  const [budget, setBudget] = useState(6000)
  const [answer, setAnswer] = useState('')
  const [stats, setStats] = useState<{ ms: number; interrupted: boolean } | null>(null)
  const [restoreVals, setRestoreVals] = useState(true)
  const [err, setErr] = useState('')
  const live = useRef('')
  const deb = useDebounced(log, 200)

  const detected = useMemo(() => detectType(deb), [deb])
  const type = typeOverride || detected
  const known = useMemo(() => knownCodes(deb), [deb])
  const prep = useMemo(() => prepare(deb, { redact: doRedact, budget, context }), [deb, doRedact, budget, context])
  const msgs = useMemo(() => buildMessages({ type, known, log: prep.text, template, question }), [type, known, prep.text, template, question])
  const promptTokens = approxTokens(msgs.map((x) => x.content).join('\n'))
  const running = m.status === 'running'
  const shown = restoreVals ? putBack(answer, prep.items) : answer

  const run = async () => {
    setErr(''); setAnswer(''); setStats(null); live.current = ''
    try {
      const r = await m.call<{ text: string; ms: number; interrupted: boolean }>({ type: 'generate', messages: msgs, max_new_tokens: template === 'incident' ? 600 : 400, temperature: 0, repetition_penalty: 1.1 }, (t) => { live.current += t; setAnswer(live.current) })
      setAnswer(r.text.trim() || live.current)
      setStats({ ms: r.ms, interrupted: r.interrupted })
    } catch (e) { setErr((e as Error).message) }
  }

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setLog(SAMPLE); setAnswer(''); setStats(null); setQuestion('Why did the site go down after the certificate renewed?') }} onClear={() => { setLog(''); setAnswer(''); setStats(null); setQuestion('') }} />
      <ModelPanel m={m} choices={CHOICES} onChoose={setModelId} />

      <Field label="Log or error" hint="Paste a log extract, event, stack trace or error message. Kept on this page only.">
        {(id) => <textarea id={id} rows={10} className="mono" value={log} onChange={(e) => setLog(e.target.value)} spellCheck={false} placeholder="Paste a log here…" />}
      </Field>

      {deb.trim() && (
        <>
          <div className="stat-row">
            <div className="stat"><span className="stat-label">Looks like</span><span className="stat-value">{LOG_TYPES[detected]}</span></div>
            <div className="stat"><span className="stat-label">Error lines</span><span className="stat-value mono">{prep.levels.error}</span></div>
            <div className="stat"><span className="stat-label">Warnings</span><span className="stat-value mono">{prep.levels.warn}</span></div>
            <div className="stat"><span className="stat-label">Values redacted</span><span className="stat-value mono">{prep.redacted}</span></div>
          </div>

          {known.length > 0 && (
            <>
              <h3>Known codes ({known.length})</h3>
              <p className="note">These come from a fixed list, not the model, so you can rely on them.</p>
              <div className="table-wrap"><table className="result compact le-codes">
                <thead><tr><th>Code</th><th>Meaning</th><th>What to check</th></tr></thead>
                <tbody>{known.map((k) => <tr key={k.code}><td className="mono">{k.code}</td><td>{k.meaning}</td><td>{k.check}</td></tr>)}</tbody>
              </table></div>
            </>
          )}

          <div className="field"><span className="field-label">What do you want?</span>
            <Segmented label="Output" value={template} onChange={setTemplate} options={(Object.keys(TEMPLATES) as Template[]).map((k) => ({ value: k, label: TEMPLATES[k].label }))} />
          </div>
          <Field label="Your question (optional)" hint="Something specific to answer as well">{(id) => <input id={id} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Is the firewall the problem?" />}</Field>

          <details className="mb-small">
            <summary>What the model sees ({prep.kept} of {prep.lines} lines, about {promptTokens.toLocaleString()} tokens)</summary>
            <div className="tool-grid">
              <Field label="Log type">{(id) => <select id={id} value={typeOverride} onChange={(e) => setTypeOverride(e.target.value as LogType | '')}><option value="">Detect ({LOG_TYPES[detected]})</option>{(Object.keys(LOG_TYPES) as LogType[]).map((k) => <option key={k} value={k}>{LOG_TYPES[k]}</option>)}</select>}</Field>
              <Field label={`Context: ${context} lines around each error`}>{(id) => <input id={id} type="range" min={0} max={10} value={context} onChange={(e) => setContext(Number(e.target.value))} />}</Field>
              <Field label={`Budget: ${budget.toLocaleString()} characters`} hint="Small models get slower and less accurate with long input">{(id) => <input id={id} type="range" min={1000} max={16000} step={500} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />}</Field>
            </div>
            <Check label="Redact IPs, hostnames, emails, users and secrets first" hint="Not needed for privacy (nothing leaves the page), but it stops the model repeating values and keeps a copied answer safe to share" checked={doRedact} onChange={setDoRedact} />
            <p className="note">{prep.repeats > 0 && `${prep.repeats} repeated lines collapsed. `}{prep.truncated && 'Trimmed to the budget, keeping the start and the end. '}Lines with errors and their context are kept; the rest is left out.</p>
            <pre className="rd-preview mono" aria-label="Prepared log">{prep.text}</pre>
          </details>

          <div className="btn-row">
            {running
              ? <button type="button" className="btn ghost" onClick={m.interrupt}>Stop</button>
              : <button type="button" className="btn" disabled={m.status !== 'ready'} onClick={() => void run()}>{answer ? 'Ask again' : TEMPLATES[template].label}</button>}
            {m.status !== 'ready' && !running && <span className="note">Load a model above first. The known codes above work without one.</span>}
            {stats && <span className="note">{stats.interrupted ? 'Stopped' : 'Done'} in {(stats.ms / 1000).toFixed(1)} s on {m.device === 'webgpu' ? 'your GPU' : 'your CPU'}.</span>}
          </div>
          {err && <p className="st-error" role="alert">{err}</p>}

          {(answer || running) && (
            <>
              <div className="le-answer" aria-live="polite">{shown || '…'}{running && <span className="le-caret">▍</span>}</div>
              {!running && answer && (
                <>
                  {prep.items.length > 0 && <Check label="Show real values in the answer" hint="Swap placeholders like [IP_1] back to the originals, here in the page" checked={restoreVals} onChange={setRestoreVals} />}
                  <OutputBox tool={TOOL} label="Answer" value={shown} filename="log-explanation.md" minRows={6} wrap />
                </>
              )}
              <p className="note">Small models make mistakes and can sound confident when they’re wrong. Treat the answer as a starting point and check it against the log.</p>
            </>
          )}
        </>
      )}
      <p className="note">Runs a small language model in your browser; the log never leaves this page. For structured searching across many logs, build queries with the <Link href="/apps/log-query-translator">log query translator</Link>; to share a log with a cloud AI safely, use the <Link href="/apps/ai-paste-redactor">AI paste redactor</Link>.</p>
    </div>
  )
}
