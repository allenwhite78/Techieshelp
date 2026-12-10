'use client'
/**
 * "What you see vs what the internet sees" (build-handoff-network-tools.md A.5).
 * The pasted output stays in this component's state: never in the URL, storage, analytics or any request.
 */
import { useEffect, useId, useMemo, useState } from 'react'
import { track } from '@/lib/track'
import { fmtTtl, type DohOk } from '../doh'
import { FORMAT_LABELS, MAX_PASTE, OS_LABELS, localCommand, parseLocal, type LocalResult, type Os } from './parse'
import { compare, type RowStatus } from './compare'

const STATUS: Record<RowStatus, { icon: string; label: string }> = {
  same: { icon: '✓', label: 'Same' },
  different: { icon: '⚠', label: 'Different' },
  'only-internal': { icon: 'ⓘ', label: 'Only internal' },
  'only-public': { icon: 'ⓘ', label: 'Only public' },
  ttl: { icon: '⏱', label: 'Same data, different TTL' },
}
const RESULT_EVENT: Record<string, string> = { same: 'same', cache: 'cache', split: 'split', 'only-internal': 'different', 'only-public': 'different', different: 'different', 'local-only': 'different' }

function CopyCmd({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="copy-btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        } catch {
          /* clipboard blocked */
        }
      }}
    >
      {done ? 'Copied ✓' : 'Copy'}
    </button>
  )
}

export default function LocalCompare(p: { tool: string; name: string; type: string; pub: DohOk | null; providerLabel?: string; open?: boolean; onParsed?: (r: LocalResult | null) => void }) {
  const uid = useId()
  const [os, setOs] = useState<Os>('powershell')
  const [server, setServer] = useState('')
  const [paste, setPaste] = useState('')
  const parsed = useMemo(() => (paste.trim() ? parseLocal(paste) : null), [paste])
  const result = useMemo(() => (parsed && parsed.format !== 'unknown' ? compare(p.name, p.type, parsed, p.pub) : null), [parsed, p.name, p.type, p.pub])
  const cmd = localCommand(os, p.name || 'contoso.com', p.type, server.trim() || undefined)
  const serverOk = !server.trim() || /^[0-9a-fA-F.:]+$|^[a-z0-9.-]+$/i.test(server.trim())

  const { onParsed } = p
  useEffect(() => {
    onParsed?.(parsed && parsed.format !== 'unknown' ? parsed : null)
  }, [parsed, onParsed])
  const diagnosis = result?.diagnosis
  useEffect(() => {
    // one anonymous event per distinct outcome: no names, values or output
    if (diagnosis) track('app_use', { app: p.tool, action: 'local_compare', result: RESULT_EVENT[diagnosis] })
  }, [diagnosis, p.tool])

  return (
    <details className="ca-section lc" open={p.open}>
      <summary><span>Seeing something different in the office? Compare with your own DNS</span></summary>
      <div className="ca-section-body">
        <p className="muted">A browser can’t ask your office DNS directly, so run one command on your computer and paste what it prints. The output never leaves this page.</p>
        <div className="seg" role="tablist" aria-label="Your operating system">
          {(Object.keys(OS_LABELS) as Os[]).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={os === k} className={os === k ? 'on' : ''} onClick={() => setOs(k)}>{OS_LABELS[k]}</button>
          ))}
        </div>
        <figure className="output lc-cmd">
          <div className="output-bar"><span>Run this</span><span className="output-actions"><CopyCmd text={cmd} /></span></div>
          <pre className="mono" tabIndex={0}>{cmd}</pre>
        </figure>
        <div className="field lc-server">
          <label htmlFor={`${uid}-s`}>Ask a specific DNS server (optional)</label>
          <input id={`${uid}-s`} className="mono" value={server} onChange={(e) => setServer(e.target.value.slice(0, 100))} placeholder="10.0.0.5" spellCheck={false} aria-invalid={!serverOk} />
          <small className={serverOk ? '' : 'err'} aria-live="polite">{serverOk ? 'Leave blank to use your computer’s normal DNS.' : 'Use an IP address or host name.'}</small>
        </div>
        <div className="field">
          <label htmlFor={`${uid}-p`}>Paste the output</label>
          <textarea id={`${uid}-p`} className="mono" rows={7} value={paste} maxLength={MAX_PASTE} onChange={(e) => setPaste(e.target.value)} spellCheck={false} placeholder="Paste everything the command printed" />
          <small aria-live="polite">{parsed ? `Read as: ${FORMAT_LABELS[parsed.format]}${parsed.server ? ` · answered by ${parsed.serverName ? `${parsed.serverName} ` : ''}${parsed.server}` : ''}` : 'Stays in this page only.'}</small>
        </div>
        {parsed && parsed.format === 'unknown' && (
          <div className="err-card" role="alert">
            {parsed.warnings[0] ?? 'We don’t recognise this output, so we won’t guess.'} Run exactly: <code className="mono">{localCommand('powershell', p.name || 'contoso.com', p.type)}</code>
          </div>
        )}
        {parsed && parsed.format !== 'unknown' && parsed.warnings.map((w) => <p key={w} className="muted">⚠ {w}</p>)}
        {result && (
          <div className="lc-result" aria-live="polite">
            <div className={`callout lc-diag d-${result.diagnosis}`}>
              <strong>{result.title}</strong>
              <p>{result.detail}</p>
              {result.commands && (
                <ul className="lc-flush">
                  {result.commands.map((c) => <li key={c.label}>{c.label}: <code className="mono">{c.command}</code></li>)}
                </ul>
              )}
            </div>
            {result.rows.length > 0 && (
              <div className="table-wrap">
                <table className="result">
                  <thead><tr><th>Type</th><th>What you see</th><th>What the internet sees{p.providerLabel ? ` (via ${p.providerLabel})` : ''}</th><th>Status</th></tr></thead>
                  <tbody>
                    {result.rows.map((r) => (
                      <tr key={r.type}>
                        <td className="mono">{r.type}</td>
                        <td className="mono lc-vals">{r.local.length ? r.local.map((v) => <div key={v}>{v}</div>) : <span className="muted">none</span>}{r.localTtl !== undefined && <small className="muted">TTL {fmtTtl(r.localTtl)}</small>}</td>
                        <td className="mono lc-vals">{p.pub ? (r.public.length ? r.public.map((v) => <div key={v}>{v}</div>) : <span className="muted">none</span>) : <span className="muted">not available</span>}{r.publicTtl !== undefined && <small className="muted">TTL {fmtTtl(r.publicTtl)}</small>}</td>
                        <td>{p.pub ? <span className={`lc-st s-${r.status}`}>{STATUS[r.status].icon} {STATUS[r.status].label}</span> : '–'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </details>
  )
}
