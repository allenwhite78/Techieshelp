'use client'
import { useEffect, useId, useState, type ReactNode } from 'react'
import { track } from '@/lib/track'
import { downloadText } from './download'
import ExportButtons, { type ExportSpec } from './export/ExportButtons'

export { useUrlState, readQuery, readHash, urlHas, toQueryString, type Query, type UrlMode } from './url-state'

/** Props every coded tool receives. `query` is the page's search params (for shared links). */
/** Site-wide switches an admin can flip (Site settings → Diagram notations). */
export type NotationSettings = { archimate: boolean; archimate4: boolean; aws: boolean; azure: boolean }
export const ALL_NOTATIONS_ON: NotationSettings = { archimate: true, archimate4: true, aws: true, azure: true }
export type ToolProps = { query?: Record<string, string | string[] | undefined>; slug?: string; notations?: NotationSettings }

export { downloadText, downloadBlob } from './download'
export { SourceLinks, type Source } from './sources'
export type { ExportSpec }

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/** Load sample / Clear / Copy link — the standard bar above every tool (principles 3.3, 3.4, 5.4). */
export function ToolBar(p: { tool: string; onSample?: () => void; onClear?: () => void; share?: boolean; children?: ReactNode }) {
  const [shared, setShared] = useState(false)
  return (
    <div className="toolbar" role="toolbar" aria-label="Tool actions">
      {p.onSample && (
        <button type="button" className="btn ghost sm" onClick={() => { p.onSample!(); track('app_use', { app: p.tool, action: 'load_sample' }) }}>
          ↺ Load sample
        </button>
      )}
      {p.onClear && (
        <button type="button" className="btn ghost sm" onClick={() => { p.onClear!(); track('app_use', { app: p.tool, action: 'clear' }) }}>
          Clear
        </button>
      )}
      {p.children}
      {p.share && (
        <button
          type="button"
          className="btn ghost sm toolbar-end"
          onClick={async () => {
            if (await copyText(window.location.href)) {
              setShared(true)
              track('app_use', { app: p.tool, action: 'share_link' })
              setTimeout(() => setShared(false), 1800)
            }
          }}
        >
          {shared ? 'Link copied ✓' : '🔗 Copy link to this result'}
        </button>
      )}
    </div>
  )
}

/** Labelled field with hint and an inline error that always reserves its space (no layout shift). */
export function Field(p: { label: string; hint?: ReactNode; error?: string | null; children: (id: string) => ReactNode; className?: string }) {
  const id = useId()
  return (
    <div className={`field ${p.className ?? ''}`}>
      <label htmlFor={id}>{p.label}</label>
      {p.children(id)}
      <small className={p.error ? 'err' : ''} aria-live="polite">{p.error || p.hint || ' '}</small>
    </div>
  )
}

/** Output panel with Copy and optional Download (principle 3.2). Monospace, stable height. */
export function OutputBox(p: {
  tool: string
  label: string
  value: string
  filename?: string
  mime?: string
  minRows?: number
  placeholder?: string
  wrap?: boolean
  /** Extra formats. Markdown output gets Word automatically; PowerPoint and images are opt-in. */
  exports?: ExportSpec
}) {
  const [copied, setCopied] = useState(false)
  const empty = !p.value
  const isMd = p.mime === 'text/markdown' || /\.md$/i.test(p.filename ?? '')
  const spec: ExportSpec = { ...p.exports, word: isMd && p.exports?.word !== false, slides: isMd && !!p.exports?.slides }
  const showExports = !!p.filename && (spec.word || spec.slides || !!spec.image)
  return (
    <figure className="output">
      <div className="output-bar">
        <span>{p.label}</span>
        <span className="output-actions">
          <button
            type="button"
            className="copy-btn"
            disabled={empty}
            onClick={async () => {
              if (await copyText(p.value)) {
                setCopied(true)
                track('app_use', { app: p.tool, action: 'copy' })
                setTimeout(() => setCopied(false), 1500)
              }
            }}
          >
            {copied ? 'Copied ✓' : 'Copy'}
          </button>
          {p.filename && (
            <button
              type="button"
              className="copy-btn"
              disabled={empty}
              onClick={() => {
                downloadText(p.filename!, p.value, p.mime)
                track('app_use', { app: p.tool, action: 'download' })
              }}
            >
              Download
            </button>
          )}
          {showExports && <ExportButtons tool={p.tool} markdown={isMd ? p.value : ''} filename={p.filename!} spec={spec} />}
        </span>
      </div>
      <pre aria-live="polite" tabIndex={0} aria-label={p.label} style={{ minHeight: `${(p.minRows ?? 4) * 1.6 + 2}em`, whiteSpace: p.wrap ? 'pre-wrap' : 'pre' }}>
        {empty ? <span className="muted">{p.placeholder ?? 'Output appears here'}</span> : p.value}
      </pre>
    </figure>
  )
}

/** Ctrl/⌘ + Enter shortcut (principle 3.5). */
export function useRunShortcut(run: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        run()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [run])
}

/** Debounce a fast-changing value (for live output on large inputs). */
export function useDebounced<T>(value: T, ms = 150): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}

/** Segmented control (radio group). */
export function Segmented<T extends string>(p: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="radiogroup" aria-label={p.label}>
      {p.options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={p.value === o.value} className={p.value === o.value ? 'on' : ''} onClick={() => p.onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Checkbox with label and optional help text. */
export function Check(p: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; hint?: ReactNode; warn?: boolean }) {
  const id = useId()
  return (
    <div className={`check ${p.warn && p.checked ? 'warn' : ''}`}>
      <input id={id} type="checkbox" checked={p.checked} onChange={(e) => p.onChange(e.target.checked)} />
      <label htmlFor={id}>
        <span>{p.label}</span>
        {p.hint && <small>{p.hint}</small>}
      </label>
    </div>
  )
}
