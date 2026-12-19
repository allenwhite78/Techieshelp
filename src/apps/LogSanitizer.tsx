'use client'
import { useCallback, useMemo, useRef, useState } from 'react'
import Link from '../components/Link'
import { track } from '@/lib/track'
import { Check, Field, OutputBox, Segmented, ToolBar, useDebounced, useRunShortcut, type ToolProps } from './kit'
import { DEFAULT_KEEP, KINDS, MAX_INPUT, SAMPLE_LOG, sanitize, type Kind, type Options, type Result } from './LogSanitizer.logic'

const TOOL = 'log-sanitizer'
const LIVE_LIMIT = 300 * 1024 // above this, sanitise on demand rather than on every keystroke
const allOn = Object.fromEntries(KINDS.map((k) => [k.kind, true])) as Record<Kind, boolean>

// Sensitive tool: no URL state, no localStorage, no input in analytics (APP_PRINCIPLES 1.5).
export default function LogSanitizer(_: ToolProps) {
  const [input, setInput] = useState(SAMPLE_LOG)
  const [kinds, setKinds] = useState(allOn)
  const [style, setStyle] = useState<Options['style']>('tokens')
  const [terms, setTerms] = useState('Contoso, Project Falcon')
  const [keep, setKeep] = useState(DEFAULT_KEEP.join(', '))
  const [manual, setManual] = useState<Result | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const big = input.length > LIVE_LIMIT
  const tooBig = input.length > MAX_INPUT
  const opts: Options = useMemo(
    () => ({ kinds, style, terms: terms.split(/[,\n]/), keepDomains: keep.split(/[,\s]+/) }),
    [kinds, style, terms, keep],
  )
  const debounced = useDebounced(input, 120)
  const live = useMemo(() => (big ? null : sanitize(debounced, opts)), [big, debounced, opts])
  const result = big ? manual : live

  const run = useCallback(() => {
    if (!big) return
    setManual(sanitize(input, opts))
    track('app_use', { app: TOOL, action: 'run' })
  }, [big, input, opts])
  useRunShortcut(run)

  const total = result ? Object.values(result.counts).reduce((a, b) => a + b, 0) : 0
  const mappingCsv = result ? ['token,type,original', ...result.mapping.map((m) => `${m.token},${m.kind},"${m.original.replace(/"/g, '""')}"`)].join('\n') : ''

  const loadFile = (f: File) => {
    if (f.size > MAX_INPUT) return alertTooBig()
    f.text().then((t) => { setInput(t); setManual(null) })
    track('app_use', { app: TOOL, action: 'open_file' })
  }
  const alertTooBig = () => setInput(`(File is larger than ${MAX_INPUT / 1024 / 1024} MB. Split it and sanitise it in parts.)`)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setInput(SAMPLE_LOG); setTerms('Contoso, Project Falcon'); setManual(null) }} onClear={() => { setInput(''); setManual(null) }}>
        <button type="button" className="btn ghost sm" onClick={() => fileRef.current?.click()}>Open file…</button>
        <input ref={fileRef} type="file" accept=".log,.txt,.json,.xml,.yaml,.yml,.conf,.cfg,.ini,.csv,text/*" hidden onChange={(e) => e.target.files?.[0] && loadFile(e.target.files[0])} />
      </ToolBar>

      <div className="tool-cols">
        <div style={{ display: 'grid', gap: 14 }}>
          <Field label="Log or config to clean" hint={`${(input.length / 1024).toFixed(1)} KB · paste, drop a file, or open one. Nothing is uploaded.`} error={tooBig ? `Too large: the limit is ${MAX_INPUT / 1024 / 1024} MB` : null}>
            {(id) => (
              <textarea
                id={id}
                value={input}
                spellCheck={false}
                onChange={(e) => { setInput(e.target.value); setManual(null) }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) loadFile(f) }}
                placeholder="Paste a log, config file or error output…"
                style={{ minHeight: 300 }}
                aria-invalid={tooBig}
              />
            )}
          </Field>
          {big && (
            <button type="button" className="btn primary" onClick={run}>Sanitise ({(input.length / 1024).toFixed(0)} KB) · Ctrl+Enter</button>
          )}
        </div>
        <div style={{ display: 'grid', gap: 14 }}>
          <OutputBox tool={TOOL} label={result ? `Sanitised · ${total} value${total === 1 ? '' : 's'} replaced` : 'Sanitised'} value={result?.output ?? ''} filename="sanitised.log" minRows={12} wrap placeholder={big ? 'Large input: press Sanitise' : undefined} />
          {result && (
            <div className="pill-row" aria-label="What was replaced">
              {KINDS.filter((k) => result.counts[k.kind] > 0).map((k) => <span key={k.kind} className="chip">{k.label}: {result.counts[k.kind]}</span>)}
            </div>
          )}
        </div>
      </div>

      <div className="tool-section-title">What to remove</div>
      <div className="check-grid">
        {KINDS.map((k) => (
          <Check key={k.kind} label={k.label} hint={k.hint} checked={kinds[k.kind]} onChange={(v) => setKinds({ ...kinds, [k.kind]: v })} />
        ))}
      </div>

      <div className="tool-grid">
        <Field label="Custom terms to hide" hint="Comma-separated: company, product, server or project names">
          {(id) => <input id={id} value={terms} onChange={(e) => setTerms(e.target.value)} placeholder="Contoso, FIN-SQL-01, Project Falcon" />}
        </Field>
        <Field label="Public domains to keep" hint="These stay readable. A tenant name in front of them is still hidden.">
          {(id) => <input id={id} value={keep} onChange={(e) => setKeep(e.target.value)} className="mono" />}
        </Field>
      </div>

      <div className="field">
        <span className="field-label">Replacement style</span>
        <Segmented
          label="Replacement style"
          value={style}
          options={[{ value: 'tokens', label: 'Consistent tokens ([IP-1], [HOST-2])' }, { value: 'redact', label: 'Redact everything ([REDACTED-IP])' }]}
          onChange={setStyle}
        />
        <small>Consistent tokens keep the log readable: the same server is always [HOST-1], so support can still follow what happened.</small>
      </div>

      {result && result.mapping.length > 0 && (
        <details className="faq">
          <summary>Show the token map ({result.mapping.length}) · stays on this device</summary>
          <div style={{ padding: '0 16px 16px', display: 'grid', gap: 12 }}>
            <div className="alert">This maps tokens back to the real values. Keep it to yourself: don’t send it with the sanitised log.</div>
            <div className="table-wrap">
              <table className="result">
                <thead><tr><th>Token</th><th>Type</th><th>Original</th></tr></thead>
                <tbody>{result.mapping.slice(0, 500).map((m) => <tr key={m.token}><td className="mono accent">{m.token}</td><td>{m.kind}</td><td className="mono">{m.original}</td></tr>)}</tbody>
              </table>
            </div>
            <OutputBox tool={TOOL} label="Token map (CSV)" value={mappingCsv} filename="token-map.csv" mime="text/csv" minRows={2} />
          </div>
        </details>
      )}
      <p className="note">Always review the output before sharing. Pattern matching catches the common cases, but can’t know every name that matters to your organisation. Add those as custom terms. To redact or clean whole PDF, Word or Excel files in your browser, use <Link href="/document-studio">Document Studio</Link>.</p>
    </div>
  )
}
