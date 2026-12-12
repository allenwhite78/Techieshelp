'use client'
import { Field, OutputBox, ToolBar, useUrlState, useDebounced, type ToolProps, SourceLinks } from './kit'
import { ENTRIES } from './WinErrors.data'
import { KIND_LABEL, LAST_CHECKED, SOURCES, hex, hresultFromWin32, learnSearch, lookup } from './WinErrors.logic'

const TOOL = 'windows-error-translator'
const EXAMPLES = ['0x80070005', '0x800f0922', '0xC0000234', 'DPC_WATCHDOG_VIOLATION', '1603', '0x7B', 'trust relationship']

export default function WinErrors({ query }: ToolProps) {
  const [s, set, reset] = useUrlState({ q: '0x80070005' }, query)
  const q = useDebounced(s.q, 120)
  const r = lookup(q)
  const decoded = r.decoded.filter((d) => d.kind !== 'small')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ q: '0x80070005' })} onClear={() => reset({ q: '' })} share />
      <Field label="Error code, stop code or keyword" hint="Hex (0x80070005), decimal (-2147024891 or 1603), a stop code name, or words from the message">
        {(id) => <input id={id} className="mono" value={s.q} onChange={(e) => set({ q: e.target.value })} placeholder="0x80070005" autoComplete="off" spellCheck={false} autoFocus />}
      </Field>
      <div className="pill-row" style={{ marginTop: -8 }}>
        {EXAMPLES.map((e) => <button key={e} type="button" className={`pill ${s.q === e ? 'on' : ''}`} onClick={() => set({ q: e })}>{e}</button>)}
      </div>

      {decoded.map((d) => (
        <dl key={d.value} className="decode" aria-label="Code structure">
          <dt>Hex</dt><dd>{d.hex}</dd>
          <dt>Decimal</dt><dd>{d.decimal} (signed {d.signed})</dd>
          <dt>Type</dt><dd>{d.kind === 'ntstatus' ? 'NTSTATUS' : 'HRESULT'} · {d.severity}</dd>
          <dt>Facility</dt><dd>{d.facility?.code} · {d.facility?.name}</dd>
          <dt>Code</dt><dd>{d.code} ({hex(d.code ?? 0, 4)}){d.win32 != null ? ` → Win32 error ${d.win32}` : ''}</dd>
        </dl>
      ))}

      <div aria-live="polite" style={{ display: 'grid', gap: 14 }}>
        {r.matches.map(({ entry: e, via }) => (
          <article key={`${e.kind}-${e.code}`} className="err-card">
            <h3>
              <span className="mono accent">{e.kind === 'win32' ? `${e.code}` : hex(e.code)}</span>
              <span className="mono">{e.name}</span>
              <span className="kind">{KIND_LABEL[e.kind]}</span>
            </h3>
            {via !== 'exact' && via !== 'search' && <small className="muted">Matched as {via}</small>}
            <p style={{ margin: 0 }}>{e.meaning}</p>
            {e.kind === 'win32' && e.code > 0 && <small className="muted mono">As an HRESULT: {hex(hresultFromWin32(e.code))} · decimal {hresultFromWin32(e.code) | 0}</small>}
            {e.causes?.length ? <div><strong>Likely causes</strong><ul>{e.causes.map((c) => <li key={c}>{c}</li>)}</ul></div> : null}
            {e.checks?.length ? (
              <OutputBox tool={TOOL} label="Things to check" value={e.checks.join('\n')} minRows={Math.min(e.checks.length, 6)} />
            ) : null}
            <a href={learnSearch(e.kind === 'stop' ? `bug check ${e.name}` : e.name)} target="_blank" rel="noopener noreferrer" style={{ fontSize: 14 }}>Search Microsoft Learn for {e.name} ↗</a>
          </article>
        ))}
      </div>

      {q.trim() && !r.matches.length && (
        <p className="callout info">
          <strong>Not in the offline list</strong>
          {decoded.length ? 'The structure above tells you which part of Windows raised it (the facility). ' : ''}
          Try the code exactly as shown, or <a href={learnSearch(q.trim())} target="_blank" rel="noopener noreferrer">search Microsoft Learn for “{q.trim()}”</a>.
          For any code, <span className="mono">certutil -error {q.trim().split(/\s/)[0]}</span> on a Windows machine prints the system’s own message text.
        </p>
      )}

      <p className="note">
        {ENTRIES.length} common Win32, HRESULT, NTSTATUS, Windows Update and stop codes, looked up entirely in your browser. Names and values follow the Windows SDK headers and Microsoft’s error reference (checked {LAST_CHECKED}); causes are the usual suspects from experience, not a diagnosis.<SourceLinks sources={SOURCES} /> Replace &lt;placeholders&gt; in commands before running them.
      </p>
    </div>
  )
}
