'use client'
import { useMemo, useState } from 'react'
import { Field, OutputBox, ToolBar, useDebounced, type ToolProps } from './kit'
import dynamic from 'next/dynamic'
import { MAX_INPUT, SAMPLE_HEADERS, analyze } from './HeaderAnalyzer.logic'
import { emailAuthScene } from './HeaderAnalyzer.scene'
import { track } from '@/lib/track'

// The player is large; load it only when someone asks for the animation.
const WalkthroughPlayer = dynamic(() => import('@/walkthroughs/Player'), { ssr: false, loading: () => <p className="muted">Loading the player…</p> })

const TOOL = 'header-analyzer'
const ICON = { ok: '✓', info: 'i', warn: '!', bad: '✕' } as const
const secs = (s?: number) => (s === undefined ? '' : s < 60 ? `+${Math.round(s)}s` : `+${Math.floor(s / 60)}m ${Math.round(s % 60)}s`)

// Headers contain names, addresses and IPs: no URL state, nothing stored (APP_PRINCIPLES 1.5).
export default function HeaderAnalyzer(_: ToolProps) {
  const [raw, setRaw] = useState(SAMPLE_HEADERS)
  const text = useDebounced(raw, 150)
  const a = useMemo(() => analyze(text), [text])
  const [showAnim, setShowAnim] = useState(false)
  const [mask, setMask] = useState(true)
  const scene = useMemo(() => (showAnim ? emailAuthScene(a, { mask }) : null), [a, mask, showAnim])
  const canAnimate = a.auth.some((x) => ['spf', 'dkim', 'dmarc'].includes(x.method))
  const verdict = a.findings.some((f) => f.level === 'bad') ? 'bad' : a.findings.some((f) => f.level === 'warn') ? 'warn' : 'good'
  const report = [
    ...a.summary.map((s) => `${s.label}: ${s.value}`),
    '',
    'Findings:',
    ...a.findings.map((f) => `[${f.level.toUpperCase()}] ${f.text}`),
    '',
    'Route (oldest first):',
    ...a.hops.map((h, i) => `${i + 1}. ${h.from ?? '?'}${h.fromIp ? ` [${h.fromIp}]` : ''} → ${h.by ?? '?'}${h.with ? ` (${h.with})` : ''}${h.delay !== undefined ? ` ${secs(h.delay)}` : ''}`),
  ].join('\n')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setRaw(SAMPLE_HEADERS)} onClear={() => setRaw('')} />
      <div className="alert">How to get headers: Outlook: open the message › File › Properties › Internet headers. Outlook on the web / new Outlook: ⋯ › View › View message details. Gmail: ⋮ › Show original.</div>
      <Field label="Raw message headers" hint="Paste everything from the first Received: line down. Analysed in your browser; nothing is uploaded." error={raw.length > MAX_INPUT ? 'That’s more than 512 KB: paste only the headers, not the message body' : null}>
        {(id) => <textarea id={id} value={raw} onChange={(e) => setRaw(e.target.value)} spellCheck={false} style={{ minHeight: 220 }} placeholder="Received: from …" />}
      </Field>

      {a.headers.length > 0 && (
        <>
          <div className={`status ${verdict === 'good' ? 'good' : 'bad'}`} aria-live="polite">
            {verdict === 'bad' ? '✕ Strong warning signs: treat this message as suspicious' : verdict === 'warn' ? '! Some things to check before trusting this message' : '✓ Authentication passed and nothing unusual found'}
          </div>
          <div className="tool-cols">
            <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
              <div className="field-label">Findings</div>
              <ul className="findings">{a.findings.map((f) => <li key={f.text} className={f.level === 'info' ? '' : f.level}>{ICON[f.level]} {f.text}</li>)}</ul>
              {a.auth.length > 0 && (
                <div className="table-wrap">
                  <table className="result">
                    <thead><tr><th>Check</th><th>Result</th><th>Domain</th></tr></thead>
                    <tbody>{a.auth.map((x, i) => <tr key={i} className={x.result === 'pass' ? '' : 'bad'}><td>{x.method.toUpperCase()}</td><td className="mono">{x.result}</td><td className="mono">{x.props['header.from'] ?? x.props['header.d'] ?? x.props['smtp.mailfrom'] ?? ''}</td></tr>)}</tbody>
                  </table>
                </div>
              )}
            </div>
            <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
              <div className="field-label">Message</div>
              <dl className="kv">{a.summary.map((s) => <div key={s.label} style={{ display: 'contents' }}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl>
            </div>
          </div>

          {a.hops.length > 0 && (
            <div>
              <div className="field-label" style={{ marginBottom: 10 }}>Route: {a.hops.length} hops, oldest first</div>
              <ol className="hops">
                {a.hops.map((h, i) => (
                  <li key={i}>
                    <div className="mono" style={{ overflowWrap: 'anywhere' }}><b>{h.from ?? 'unknown'}</b>{h.fromIp && <span className="accent"> [{h.fromIp}]</span>} → {h.by ?? 'unknown'}</div>
                    <div className={`delay ${(h.delay ?? 0) > 300 ? 'slow' : ''}`}>{h.with ?? ''} {h.date ? h.date.toISOString().replace('T', ' ').slice(0, 19) + ' UTC' : ''} {secs(h.delay)}</div>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {canAnimate && (
            <section className="ha-anim" aria-labelledby="ha-anim-title">
              <div className="field-label" id="ha-anim-title">Animation</div>
              {!showAnim ? (
                <button type="button" className="btn sm" onClick={() => { setShowAnim(true); track('app_use', { app: TOOL, action: 'animate' }) }}>
                  ▶ Show me how this email was checked
                </button>
              ) : (
                <>
                  <label className="ha-mask">
                    <input type="checkbox" checked={mask} onChange={(e) => setMask(e.target.checked)} /> Mask domains, server names and IP addresses
                  </label>
                  <p className="muted" style={{ margin: 0, fontSize: 14 }}>
                    {mask ? 'Real values are replaced with placeholders such as sender.example and 192.0.2.10, so you can export the video or GIF and share it safely.' : 'Showing the real values from these headers. Exports will include them too: check before you share.'} Built in your browser from what the receiving server recorded; nothing is uploaded.
                  </p>
                  {scene && <WalkthroughPlayer key={`${mask}:${scene.steps.map((s) => s.caption).join("|")}`} scene={scene} />}
                </>
              )}
            </section>
          )}
          <OutputBox tool={TOOL} label="Report" value={report} filename="header-report.txt" minRows={6} wrap />
        </>
      )}
      <p className="note">Header analysis shows how a message was sent and authenticated. It can’t prove a message is safe: a sender’s real account can be compromised. If in doubt, contact the sender another way.</p>
    </div>
  )
}
