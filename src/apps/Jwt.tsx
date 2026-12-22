'use client'
import { useEffect, useState } from 'react'
import { Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { ALG_NOTES, CLAIMS, LAST_CHECKED, SOURCES, decodeJwt, isTimeClaim, timing, warningsFor } from './Jwt.logic'

const TOOL = 'jwt-decoder'
// A harmless example token (not from any real system).
const enc = (o: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
function sample() {
  const now = Math.floor(Date.now() / 1000)
  return `${enc({ alg: 'RS256', typ: 'JWT', kid: 'example-key-1' })}.${enc({ aud: 'api://example-api', iss: 'https://login.microsoftonline.com/00000000-0000-0000-0000-000000000000/v2.0', iat: now - 600, nbf: now - 600, exp: now + 3000, name: 'Jane Doe', oid: '11111111-2222-3333-4444-555555555555', preferred_username: 'jane.doe@contoso.com', scp: 'User.Read Files.Read', tid: '00000000-0000-0000-0000-000000000000', ver: '2.0' })}.ZXhhbXBsZS1zaWduYXR1cmU`
}

export default function Jwt(_: ToolProps) {
  // Tokens are credentials: never in the URL, never sent anywhere.
  const [token, setToken] = useState('')
  const [now, setNow] = useState(() => Date.now() / 1000)
  useEffect(() => { const id = setInterval(() => setNow(Date.now() / 1000), 1000); return () => clearInterval(id) }, [])
  const r = token.trim() ? decodeJwt(token) : null
  const j = r?.ok ? r.jwt : null
  const t = j ? timing(j.payload, now) : null
  const alg = j ? String(j.header.alg ?? '') : ''

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setToken(sample())} onClear={() => setToken('')} />
      <Field label="JSON Web Token" hint="Decoded in your browser only. The token is never stored or sent." error={r && !r.ok ? r.error : null}>
        {(id) => <textarea id={id} className="mono" rows={4} value={token} onChange={(e) => setToken(e.target.value)} placeholder="eyJhbGciOi…" spellCheck={false} autoComplete="off" style={{ wordBreak: 'break-all' }} />}
      </Field>

      {j && t && (
        <>
          <div className={`callout ${t.state === 'valid' ? 'tip' : 'warning'}`} aria-live="polite">
            <strong>{t.state === 'valid' ? 'Not expired' : t.state === 'expired' ? 'Expired' : t.state === 'not-yet' ? 'Not yet valid' : 'Never expires'}</strong>
            {t.text}{t.lifetimeMin ? `. Lifetime ${t.lifetimeMin >= 120 ? `${Math.round(t.lifetimeMin / 60)} hours` : `${t.lifetimeMin} minutes`}.` : '.'}
            {alg && <div className="muted" style={{ fontSize: 14 }}><span className="mono">{alg}</span>: {ALG_NOTES[alg] ?? 'Check the issuer’s documentation for this algorithm.'} This tool decodes only; it doesn’t check the signature.</div>}
          </div>
          {warningsFor(j, now).map((w) => <p key={w} className="callout warning" style={{ margin: '6px 0' }}>{w}</p>)}

          <h3>Claims</h3>
          <div className="table-wrap">
            <table className="result">
              <thead><tr><th>Claim</th><th>Value</th><th>Meaning</th></tr></thead>
              <tbody>{Object.entries(j.payload).map(([k, v]) => (
                <tr key={k}>
                  <td className="mono">{k}</td>
                  <td className="mono" style={{ whiteSpace: 'normal', wordBreak: 'break-word', fontSize: 13.5 }}>
                    {Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v)}
                    {isTimeClaim(k) && typeof v === 'number' && <div className="muted">{new Date(v * 1000).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'medium' })} (your time)</div>}
                  </td>
                  <td style={{ whiteSpace: 'normal', fontSize: 14 }} className="muted">{CLAIMS[k] ?? ''}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className="tool-cols">
            <OutputBox tool={TOOL} label="Header" value={JSON.stringify(j.header, null, 2)} filename="jwt-header.json" mime="application/json" minRows={4} />
            <OutputBox tool={TOOL} label="Payload" value={JSON.stringify(j.payload, null, 2)} filename="jwt-payload.json" mime="application/json" minRows={4} />
          </div>
        </>
      )}
      <p className="note">Anyone can read a JWT’s contents: signing stops tampering, it doesn’t hide anything. Don’t put secrets in tokens, and treat a pasted token like a password until it expires. Algorithms and Entra ID claims last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
