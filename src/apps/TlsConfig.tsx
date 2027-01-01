'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, SourceLinks, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, LAST_CHECKED, LEVELS, SOURCES, generate, testCommands, type Inputs, type Level, type Server } from './TlsConfig.logic'

const TOOL = 'tls-config-generator'
const SERVERS: { value: Server; label: string }[] = [
  { value: 'nginx', label: 'Nginx' }, { value: 'apache', label: 'Apache' }, { value: 'haproxy', label: 'HAProxy' },
  { value: 'caddy', label: 'Caddy' }, { value: 'traefik', label: 'Traefik' }, { value: 'iis', label: 'IIS / Windows' },
]
const EXT: Record<Server, string> = { nginx: 'conf', apache: 'conf', haproxy: 'cfg', caddy: 'Caddyfile', traefik: 'yml', iis: 'ps1' }

export default function TlsConfig({ query }: ToolProps) {
  // The domain is left out of share links; only the profile choices are shared.
  const [s, set, reset] = useUrlState({ level: DEFAULTS.level, server: DEFAULTS.server, hsts: DEFAULTS.hsts, hstsPreload: DEFAULTS.hstsPreload, stapling: DEFAULTS.stapling }, query)
  const [domain, setDomain] = useState(DEFAULTS.domain)
  const level = (Object.keys(LEVELS).includes(s.level) ? s.level : 'intermediate') as Level
  const server = (SERVERS.some((x) => x.value === s.server) ? s.server : 'nginx') as Server
  const i: Inputs = { ...s, level, server, domain }
  const L = LEVELS[level]
  const domainErr = domain && !/^[a-z0-9.*-]+$/i.test(domain) ? 'Use a host name such as www.example.com' : null

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { reset(); setDomain(DEFAULTS.domain) }} share />
      <div className="field">
        <span className="field-label">Compatibility</span>
        <Segmented label="Compatibility level" value={level} onChange={(v) => set({ level: v })} options={[{ value: 'modern', label: 'Modern (TLS 1.3)' }, { value: 'intermediate', label: 'Intermediate (recommended)' }, { value: 'old', label: 'Old (legacy clients)' }]} />
      </div>
      <div className="field">
        <span className="field-label">Server</span>
        <Segmented label="Server" value={server} onChange={(v) => set({ server: v })} options={SERVERS} />
      </div>
      <div className="tool-grid">
        <Field label="Domain" hint="Used in the config only; not included in share links" error={domainErr}>
          {(id) => <input id={id} className="mono" value={domain} onChange={(e) => setDomain(e.target.value)} spellCheck={false} />}
        </Field>
        <div className="field">
          <Check label="HSTS (Strict-Transport-Security)" checked={s.hsts} onChange={(v) => set({ hsts: v })} hint="Tells browsers to always use HTTPS for two years" />
          <Check label="HSTS preload and includeSubDomains" checked={s.hstsPreload} onChange={(v) => set({ hstsPreload: v })} warn hint="Only if every subdomain serves HTTPS. Hard to undo once preloaded." />
          <Check label="OCSP stapling" checked={s.stapling} onChange={(v) => set({ stapling: v })} hint="Let’s Encrypt no longer runs OCSP, so leave off for its certificates" />
        </div>
      </div>
      <dl className="kv" aria-live="polite">
        <dt>Protocols</dt><dd className="mono">{L.protocols.join(', ')}</dd>
        <dt>Oldest clients supported</dt><dd>{L.clients}</dd>
        <dt>Certificate key</dt><dd className="mono">{L.certKey}</dd>
      </dl>
      {level === 'old' && <p className="alert danger">The guidelines removed this profile in version 6.0. “Old” enables TLS 1.0, TLS 1.1 and 3DES, which PCI DSS and most security baselines prohibit. Use it only on a separate endpoint for clients that can’t be upgraded.</p>}
      <OutputBox tool={TOOL} label={`${SERVERS.find((x) => x.value === server)!.label} configuration`} value={domainErr ? '' : generate(i)} filename={`tls-${server}.${EXT[server]}`} minRows={14} />
      <OutputBox tool={TOOL} label="Test it" value={domainErr ? '' : testCommands(i)} filename="tls-test.sh" minRows={5} />
      <p className="note">Modern and intermediate follow the Server Side TLS guidelines 6.0, which began at Mozilla. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /> TLS 1.3 cipher suites are fixed and secure by default, so modern profiles don’t list them. After changing settings, test with an external scanner such as SSL Labs.</p>
    </div>
  )
}
