'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { PERMISSION_FEATURES, REFERRER, SERVERS, buildHeaders, render, type HeaderOpts, type Server } from './SecurityHeaders.logic'

const TOOL = 'security-headers'
const SAMPLE = {
  server: 'nginx',
  hsts: true, hstsAge: 31536000, hstsSub: true, hstsPreload: false,
  csp: true, cspReportOnly: true,
  scriptSrc: 'https://www.googletagmanager.com', styleSrc: 'https://fonts.googleapis.com', imgSrc: 'data: https:', fontSrc: 'https://fonts.gstatic.com',
  connectSrc: 'https://*.google-analytics.com https://*.analytics.google.com', frameSrc: '',
  unsafeInlineScripts: false, unsafeInlineStyles: true, unsafeEval: false,
  frameAncestors: 'none', frameAncestorsList: '', upgrade: true, reportUri: '',
  referrer: 'strict-origin-when-cross-origin', permissions: 'camera,microphone,geolocation,payment,usb,browsing-topics',
  xfo: 'DENY', coop: true, corp: 'off', coep: false,
}
const STRICT = { ...SAMPLE, scriptSrc: '', styleSrc: '', imgSrc: 'data:', fontSrc: '', connectSrc: '', unsafeInlineStyles: false, cspReportOnly: false }

export default function SecurityHeaders({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(SAMPLE, query, '1', 'hash')
  const o = s as unknown as HeaderOpts
  const { headers, warnings } = buildHeaders(o)
  const server = (SERVERS.find((x) => x.key === s.server) ?? SERVERS[0])
  const perms = s.permissions.split(',').filter(Boolean)
  const togglePerm = (p: string, on: boolean) => set({ permissions: (on ? [...perms, p] : perms.filter((x) => x !== p)).join(',') })

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(SAMPLE)} onClear={() => reset(STRICT)} share>
        <button type="button" className="btn ghost sm" onClick={() => reset(STRICT)}>Strict preset (self only)</button>
      </ToolBar>

      <div className="tool-cols">
        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <div className="tool-section-title">HTTPS (HSTS)</div>
          <div className="check-grid">
            <Check label="Strict-Transport-Security" hint="Force HTTPS for returning visitors" checked={s.hsts} onChange={(hsts) => set({ hsts })} />
            {s.hsts && <Check label="Include subdomains" checked={s.hstsSub} onChange={(hstsSub) => set({ hstsSub })} />}
            {s.hsts && <Check label="Preload" hint="Only after every subdomain is HTTPS" checked={s.hstsPreload} onChange={(hstsPreload) => set({ hstsPreload })} warn />}
          </div>
          {s.hsts && <Segmented label="HSTS max-age" value={String(s.hstsAge) as '31536000' | '63072000' | '86400'} onChange={(v) => set({ hstsAge: Number(v) })} options={[{ value: '86400', label: '1 day (testing)' }, { value: '31536000', label: '1 year' }, { value: '63072000', label: '2 years' }]} />}

          <div className="tool-section-title">Content-Security-Policy</div>
          <div className="check-grid">
            <Check label="Enable CSP" checked={s.csp} onChange={(csp) => set({ csp })} />
            {s.csp && <Check label="Report-only (test mode)" hint="Logs violations, blocks nothing" checked={s.cspReportOnly} onChange={(cspReportOnly) => set({ cspReportOnly })} />}
          </div>
          {s.csp && (
            <>
              <p className="note" style={{ margin: 0 }}><code>{"'self'"}</code> is always included. Add the external origins each kind of resource loads from.</p>
              <div className="tool-grid">
                <Field label="Scripts (script-src)">{(id) => <input id={id} className="mono" value={s.scriptSrc} onChange={(e) => set({ scriptSrc: e.target.value })} placeholder="https://cdn.example.com" />}</Field>
                <Field label="Styles (style-src)">{(id) => <input id={id} className="mono" value={s.styleSrc} onChange={(e) => set({ styleSrc: e.target.value })} />}</Field>
                <Field label="Images (img-src)">{(id) => <input id={id} className="mono" value={s.imgSrc} onChange={(e) => set({ imgSrc: e.target.value })} />}</Field>
                <Field label="Fonts (font-src)">{(id) => <input id={id} className="mono" value={s.fontSrc} onChange={(e) => set({ fontSrc: e.target.value })} />}</Field>
                <Field label="APIs & analytics (connect-src)">{(id) => <input id={id} className="mono" value={s.connectSrc} onChange={(e) => set({ connectSrc: e.target.value })} />}</Field>
                <Field label="Embedded frames (frame-src)">{(id) => <input id={id} className="mono" value={s.frameSrc} onChange={(e) => set({ frameSrc: e.target.value })} placeholder="https://www.youtube-nocookie.com" />}</Field>
              </div>
              <div className="check-grid">
                <Check label="Allow inline styles" hint="'unsafe-inline' in style-src (common)" checked={s.unsafeInlineStyles} onChange={(unsafeInlineStyles) => set({ unsafeInlineStyles })} />
                <Check label="Allow inline scripts" hint="Weakens XSS protection" checked={s.unsafeInlineScripts} onChange={(unsafeInlineScripts) => set({ unsafeInlineScripts })} warn />
                <Check label="Allow eval()" hint="'unsafe-eval'" checked={s.unsafeEval} onChange={(unsafeEval) => set({ unsafeEval })} warn />
                <Check label="Upgrade insecure requests" checked={s.upgrade} onChange={(upgrade) => set({ upgrade })} />
              </div>
              <div className="field">
                <span className="field-label">Who may embed your pages (frame-ancestors)</span>
                <Segmented label="frame-ancestors" value={s.frameAncestors as HeaderOpts['frameAncestors']} onChange={(frameAncestors) => set({ frameAncestors })} options={[{ value: 'none', label: 'Nobody' }, { value: 'self', label: 'Same site' }, { value: 'custom', label: 'Specific sites' }]} />
                {s.frameAncestors === 'custom' && <input className="mono" value={s.frameAncestorsList} onChange={(e) => set({ frameAncestorsList: e.target.value })} placeholder="https://partner.example.com" aria-label="Allowed embedders" />}
              </div>
              <Field label="Report URI (optional)" hint="Where browsers send violation reports">{(id) => <input id={id} className="mono" value={s.reportUri} onChange={(e) => set({ reportUri: e.target.value })} placeholder="https://example.report-uri.com/r/d/csp/enforce" />}</Field>
            </>
          )}

          <div className="tool-section-title">Other headers</div>
          <div className="tool-grid">
            <Field label="Referrer-Policy">{(id) => <select id={id} value={s.referrer} onChange={(e) => set({ referrer: e.target.value })}>{REFERRER.map((r) => <option key={r}>{r}</option>)}</select>}</Field>
            <div className="field"><span className="field-label">X-Frame-Options (older browsers)</span><Segmented label="X-Frame-Options" value={s.xfo as HeaderOpts['xfo']} onChange={(xfo) => set({ xfo })} options={[{ value: 'DENY', label: 'DENY' }, { value: 'SAMEORIGIN', label: 'SAMEORIGIN' }, { value: 'off', label: 'Off' }]} /></div>
          </div>
          <div className="field">
            <span className="field-label">Disable browser features (Permissions-Policy)</span>
            <div className="pill-row">{PERMISSION_FEATURES.map((p) => <button key={p} type="button" className={`pill ${perms.includes(p) ? 'on' : ''}`} aria-pressed={perms.includes(p)} onClick={() => togglePerm(p, !perms.includes(p))}>{p}</button>)}</div>
          </div>
          <div className="check-grid">
            <Check label="Cross-Origin-Opener-Policy" hint="Isolate your window from popups" checked={s.coop} onChange={(coop) => set({ coop })} />
            <Check label="Cross-Origin-Embedder-Policy" hint="Advanced: can break embeds" checked={s.coep} onChange={(coep) => set({ coep })} warn />
          </div>
        </div>

        <div className="sticky-col">
          <div className="field">
            <span className="field-label">Server</span>
            <select value={s.server} onChange={(e) => set({ server: e.target.value as Server })} aria-label="Server">{SERVERS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>
          </div>
          <OutputBox tool={TOOL} label={`${server.label} · ${server.file}`} value={render(server.key, headers)} filename={server.file} minRows={12} wrap />
          {warnings.map((w) => <div key={w} className={`alert ${/No Content-Security/.test(w) ? 'danger' : ''}`}>{w}</div>)}
          <div className="table-wrap">
            <table className="result"><thead><tr><th>Header</th><th>Value</th></tr></thead>
              <tbody>{headers.map(([k, v]) => <tr key={k}><td className="mono">{k}</td><td className="mono" style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>{v}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      </div>
      <p className="note">Roll out in stages: start CSP in report-only mode, fix what it reports, then enforce. Test with your browser’s developer tools (Console and Network tabs).</p>
    </div>
  )
}
