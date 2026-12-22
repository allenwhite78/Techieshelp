'use client'
import { useState } from 'react'
import { Field, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { LAST_CHECKED, SOURCES, STATUS_CLASSES } from './HttpReference.data'
import { parseResponse, searchHeaders, searchStatuses } from './HttpReference.logic'

const TOOL = 'http-reference'
const LOOK: Record<string, string> = { client: 'Look at the client or request', server: 'Look at the server or app', proxy: 'Look at the proxy, gateway or load balancer', either: 'Could be either side' }

export default function HttpReference({ query }: ToolProps) {
  const [s, set, reset] = useUrlState({ tab: 'codes', q: '' }, query)
  const tab = (['codes', 'headers', 'paste'].includes(s.tab) ? s.tab : 'codes') as 'codes' | 'headers' | 'paste'
  const [pasted, setPasted] = useState('')
  const codes = searchStatuses(s.q)
  const headers = searchHeaders(s.q)
  const parsed = parseResponse(pasted)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { set({ tab: 'paste' }); setPasted('HTTP/1.1 502 Bad Gateway\nServer: nginx\nContent-Type: text/html\nCache-Control: no-store\nX-Request-ID: 7f3e9c1a\nStrict-Transport-Security: max-age=31536000') }} onClear={() => { reset({ tab, q: '' }); setPasted('') }} share />
      <Segmented label="Show" value={tab} onChange={(v) => set({ tab: v })} options={[{ value: 'codes', label: 'Status codes' }, { value: 'headers', label: 'Headers' }, { value: 'paste', label: 'Explain a response' }]} />

      {tab !== 'paste' && (
        <Field label={tab === 'codes' ? 'Search codes' : 'Search headers'} hint={tab === 'codes' ? 'A number (502), a class (4xx) or words (timeout, cloudflare)' : 'A name (Vary) or a topic (cors, caching, security)'}>
          {(id) => <input id={id} type="search" className="mono" value={s.q} onChange={(e) => set({ q: e.target.value })} autoComplete="off" />}
        </Field>
      )}

      {tab === 'codes' && (
        <div className="ref-list" aria-live="polite">
          {codes.length === 0 && <p className="muted">No match. Non-standard codes vary by product: check the vendor’s documentation.</p>}
          {codes.map((c) => (
            <div key={c.code} className="err-card">
              <h3><span className="mono">{c.code}</span> {c.name} <span className="kind">{c.source ?? STATUS_CLASSES[String(c.code)[0]]}</span></h3>
              <p style={{ margin: 0 }}>{c.meaning}</p>
              {c.causes && <p style={{ margin: 0 }} className="muted"><b>Common causes:</b> {c.causes}</p>}
              {c.look && <p style={{ margin: 0, fontSize: 14 }}>→ {LOOK[c.look]}</p>}
            </div>
          ))}
        </div>
      )}

      {tab === 'headers' && (
        <div className="ref-list">
          {headers.map((h) => (
            <div key={h.name} className="err-card">
              <h3><span className="mono">{h.name}</span> <span className="kind">{h.dir === 'both' ? 'request & response' : h.dir}</span> <span className="kind">{h.group}</span></h3>
              <p style={{ margin: 0 }}>{h.meaning}</p>
              {h.example && <pre className="mono" style={{ fontSize: 13, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{h.example}</pre>}
              {h.tip && <p style={{ margin: 0 }} className="muted">Tip: {h.tip}</p>}
            </div>
          ))}
        </div>
      )}

      {tab === 'paste' && (
        <>
          <Field label="Paste response headers" hint="From curl -I, browser developer tools (Network → Headers) or a proxy log. Stays in your browser">
            {(id) => <textarea id={id} className="mono" rows={7} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder={'HTTP/2 504\ncontent-type: text/html\n…'} spellCheck={false} />}
          </Field>
          <div className="ref-list">
            {parsed.statuses.map((c, i) => (
              <div key={`s${i}`} className="err-card">
                <h3><span className="mono">{c.code}</span> {c.name}</h3>
                <p style={{ margin: 0 }}>{c.meaning}</p>
                {c.causes && <p style={{ margin: 0 }} className="muted"><b>Common causes:</b> {c.causes}</p>}
              </div>
            ))}
            {parsed.headers.map(({ header: h, value }, i) => (
              <div key={`h${i}`} className="err-card">
                <h3><span className="mono">{h.name}</span> <span className="kind">{h.group}</span></h3>
                <p className="mono" style={{ margin: 0, fontSize: 13, overflowWrap: 'anywhere' }}>{value}</p>
                <p style={{ margin: 0 }}>{h.meaning}</p>
                {h.tip && <p style={{ margin: 0 }} className="muted">Tip: {h.tip}</p>}
              </div>
            ))}
            {parsed.unknown.length > 0 && <p className="muted">Not in the reference (usually app- or vendor-specific): <span className="mono">{parsed.unknown.join(', ')}</span></p>}
          </div>
        </>
      )}
      <p className="note">Standard codes from RFC 9110 and related RFCs, plus common non-standard codes from IIS, Nginx and Cloudflare. Default timeouts quoted are the vendors’ defaults and may differ in your setup. Standard codes last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
