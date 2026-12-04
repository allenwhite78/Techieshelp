'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { track } from '@/lib/track'
import { Check, Field, OutputBox, Segmented, ToolBar, useDebounced, type ToolProps } from './kit'
import { SAMPLES, detect, formatXml, transform, type Action, type Format, type Indent, type Outcome } from './ConfigFormatter.logic'

const TOOL = 'config-formatter'
const EXT: Record<Format, string> = { json: 'json', yaml: 'yaml', xml: 'xml' }

// Configs can contain secrets: no URL state, no storage, nothing in analytics (APP_PRINCIPLES 1.5).
export default function ConfigFormatter(_: ToolProps) {
  const [input, setInput] = useState(SAMPLES.json)
  const [mode, setMode] = useState<'auto' | Format>('auto')
  const [action, setAction] = useState<Action>('format')
  const [indent, setIndent] = useState<Indent>('2')
  const [sort, setSort] = useState(false)
  const [mounted, setMounted] = useState(false)
  const ta = useRef<HTMLTextAreaElement>(null)
  useEffect(() => setMounted(true), [])

  const text = useDebounced(input, 120)
  const from: Format = mode === 'auto' ? detect(text) : mode
  const effAction: Action = from === 'xml' && (action === 'json' || action === 'yaml') ? 'format' : action
  const result: Outcome | null = useMemo(() => {
    if (from !== 'xml') return transform(text, from, effAction, indent, sort)
    if (!mounted) return null // XML needs the browser's DOMParser
    return formatXml(text, effAction === 'minify' ? 'minify' : 'format', indent, new DOMParser())
  }, [text, from, effAction, indent, sort, mounted])

  const outFormat: Format = effAction === 'json' ? 'json' : effAction === 'yaml' ? 'yaml' : from
  const jump = (line?: number, col?: number) => {
    const el = ta.current
    if (!el || !line) return
    const lines = input.split('\n')
    const pos = lines.slice(0, line - 1).reduce((a, l) => a + l.length + 1, 0) + Math.max(0, (col ?? 1) - 1)
    el.focus()
    el.setSelectionRange(pos, Math.min(pos + 1, input.length))
  }

  return (
    <div className="tool">
      <ToolBar
        tool={TOOL}
        onSample={() => { const f: Format = mode === 'auto' ? (from === 'json' ? 'yaml' : from === 'yaml' ? 'xml' : 'json') : mode; setInput(SAMPLES[f]) }}
        onClear={() => setInput('')}
      />

      <div className="tool-grid">
        <div className="field">
          <span className="field-label">Input format</span>
          <Segmented label="Input format" value={mode} onChange={setMode} options={[{ value: 'auto', label: `Auto${mode === 'auto' && input.trim() ? ` (${from.toUpperCase()})` : ''}` }, { value: 'json', label: 'JSON' }, { value: 'yaml', label: 'YAML' }, { value: 'xml', label: 'XML' }]} />
        </div>
        <div className="field">
          <span className="field-label">Output</span>
          <Segmented
            label="Output"
            value={effAction}
            onChange={(a) => { setAction(a); track('app_use', { app: TOOL, action: `action_${a}` }) }}
            options={[
              { value: 'format', label: 'Format' },
              { value: 'minify', label: 'Minify' },
              ...(from !== 'xml' ? [{ value: 'json' as Action, label: '→ JSON' }, { value: 'yaml' as Action, label: '→ YAML' }] : []),
            ]}
          />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="field" style={{ minWidth: 220 }}>
          <span className="field-label">Indent</span>
          <Segmented label="Indent" value={indent} onChange={setIndent} options={[{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 'tab', label: 'Tab' }]} />
        </div>
        {from !== 'xml' && <Check label="Sort keys A–Z" checked={sort} onChange={setSort} />}
      </div>

      <div className="tool-cols">
        <Field label={`Input (${input.length.toLocaleString()} characters)`} hint="Paste JSON, YAML or XML. Processed in your browser only.">
          {(id) => (
            <textarea id={id} ref={ta} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} style={{ minHeight: 360 }} aria-invalid={result ? !result.ok : false} placeholder='{"paste": "json, yaml or xml here"}' />
          )}
        </Field>
        <div style={{ display: 'grid', gap: 10 }}>
          <div className={`status ${result && !result.ok ? 'bad' : 'good'}`} aria-live="polite">
            {!result ? ' ' : result.ok ? <>✓ {result.summary}</> : (
              <>
                ✕ {result.problem.message}
                {result.problem.line && (
                  <button type="button" className="copy-btn" style={{ marginLeft: 8 }} onClick={() => jump(result.problem.line, result.problem.col)}>
                    Go to line {result.problem.line}{result.problem.col ? `:${result.problem.col}` : ''}
                  </button>
                )}
              </>
            )}
          </div>
          <OutputBox tool={TOOL} label={`Output · ${outFormat.toUpperCase()}`} value={result && result.ok ? result.output : ''} filename={`formatted.${EXT[outFormat]}`} mime={outFormat === 'json' ? 'application/json' : 'text/plain'} minRows={14} placeholder={result && !result.ok ? 'Fix the error to see the output' : undefined} />
        </div>
      </div>
      <p className="note">Converting YAML to JSON drops comments and anchors, because JSON has no equivalent. XML files that declare entities aren’t processed, to protect against entity-expansion attacks.</p>
    </div>
  )
}
