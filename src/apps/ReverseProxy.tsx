'use client'
import { Check, Field, OutputBox, Segmented, SourceLinks, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DEFAULTS, FILES, LAST_CHECKED, SOURCES, check, commands, generate, type Inputs, type Server } from './ReverseProxy.logic'

const TOOL = 'reverse-proxy-generator'
const SERVERS: { value: Server; label: string }[] = [
  { value: 'nginx', label: 'Nginx' }, { value: 'apache', label: 'Apache' }, { value: 'caddy', label: 'Caddy' },
  { value: 'traefik', label: 'Traefik (Docker)' }, { value: 'haproxy', label: 'HAProxy' }, { value: 'iis', label: 'IIS (ARR)' },
]

export default function ReverseProxy(_: ToolProps) {
  // Domains and backend addresses are kept in this browser rather than in a share link.
  const [i, setI, clear] = useLocalDraft<Inputs>('reverse-proxy', DEFAULTS)
  const set = (p: Partial<Inputs>) => setI((x) => ({ ...x, ...p }))
  const issues = check(i)
  const err = (f: keyof Inputs) => issues.find((x) => x.field === f)?.msg ?? null
  const txt = (k: 'domain' | 'upstream' | 'path' | 'allow' | 'service', label: string, hint?: string) => (
    <Field label={label} hint={hint} error={err(k)}>{(id) => <input id={id} className="mono" value={i[k]} aria-invalid={!!err(k)} onChange={(e) => set({ [k]: e.target.value } as Partial<Inputs>)} spellCheck={false} />}</Field>
  )
  const num = (k: 'maxBodyMB' | 'timeoutSec', label: string, hint?: string) => (
    <Field label={label} hint={hint} error={err(k)}>{(id) => <input id={id} className="mono" inputMode="numeric" value={i[k]} aria-invalid={!!err(k)} onChange={(e) => set({ [k]: Number(e.target.value) || 0 } as Partial<Inputs>)} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setI(DEFAULTS)} onClear={() => { clear(); setI(DEFAULTS) }} />
      <div className="field"><span className="field-label">Proxy</span><Segmented label="Proxy server" value={i.server} onChange={(v) => set({ server: v })} options={SERVERS} /></div>
      <div className="tool-grid">
        {txt('domain', 'Public domain', 'What users type, e.g. app.example.com')}
        {txt('upstream', 'Backend (upstream)', 'Where the app listens, e.g. http://127.0.0.1:3000')}
        {txt('path', 'Path', '/ for the whole site, or /grafana to proxy only that path')}
        {i.server === 'traefik' ? txt('service', 'Compose service name') : txt('allow', 'Only allow (optional)', 'IPs or CIDRs, e.g. 10.0.0.0/8. Blank = everyone')}
        {num('maxBodyMB', 'Upload limit (MB)', 'Nginx defaults to 1 MB, which breaks most uploads. 0 means no limit')}
        {num('timeoutSec', 'Backend timeout (seconds)', 'Raise for long reports or exports')}
      </div>
      <div className="tool-grid">
        <div className="field">
          <Check label="HTTPS with a redirect from HTTP" checked={i.tls} onChange={(v) => set({ tls: v })} hint={i.server === 'caddy' || i.server === 'traefik' ? 'Certificates are issued automatically' : 'Certificate paths assume Let’s Encrypt (certbot)'} />
          <Check label="WebSockets" checked={i.websockets} onChange={(v) => set({ websockets: v })} hint="Needed for live dashboards, chat and most modern web apps" />
          <Check label="Compression" checked={i.compress} onChange={(v) => set({ compress: v })} />
        </div>
        <div className="field">
          <Check label="Security headers" checked={i.securityHeaders} onChange={(v) => set({ securityHeaders: v })} hint="nosniff, frame options, referrer and permissions policies" />
          <Check label="HSTS" checked={i.hsts} onChange={(v) => set({ hsts: v })} hint="Only once HTTPS works for this domain and its subdomains" />
        </div>
      </div>
      {i.server === 'traefik' && i.allow && <p className="note">IP allow list: {i.allow}</p>}
      <OutputBox tool={TOOL} label={FILES[i.server]} value={issues.length ? '' : generate(i)} placeholder="Fix the highlighted fields to generate the config" filename={FILES[i.server]} minRows={16} />
      <OutputBox tool={TOOL} label="Install and test" value={issues.length ? '' : commands(i)} minRows={3} />
      <p className="note">The backend sees requests coming from the proxy, so configure the app to trust X-Forwarded-For and X-Forwarded-Proto from the proxy’s address only (for example, ASP.NET ForwardedHeaders, Express “trust proxy”, Django SECURE_PROXY_SSL_HEADER). Kept in this browser only. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
