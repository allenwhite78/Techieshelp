'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps, SourceLinks } from './kit'
import { LAST_CHECKED, PROVIDERS, SOURCES, buildDkim, buildDmarc, buildSpf, checkSpf, splitTxt, type Built, type DmarcInput, type SpfInput } from './EmailAuth.logic'

const TOOL = 'email-auth-records'
const SAMPLE = {
  tab: 'spf', domain: 'contoso.com',
  providers: 'm365,sendgrid', includes: '', ip4: '203.0.113.10', ip6: '', a: false, mx: false, all: '-all',
  selector: 's1', keyType: 'rsa',
  p: 'none', sp: '', pct: 100, rua: 'dmarc-reports@contoso.com', ruf: '', adkim: 'r', aspf: 'r', fo: '0',
  check: 'v=spf1 include:spf.protection.outlook.com ptr ip4:203.0.113.10 +all',
}
const CLEAR = { ...SAMPLE, domain: '', providers: '', ip4: '', rua: '', check: '' }
const SAMPLE_KEY = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAvJxW8m3Yqk0yQ0C6m1u4lmJw9cE7zH9mB0x1o2Kp4c8dT0v3Y8sR6tW5xQ2aZ1nB9gH7kL3mN5pQ8rS0tU2vW4xY6zA8bC0dE2fG4hI6jK8lM0nO2pQ4rS6tU8vW0xY2zA4bC6dE8fG0hI2jK4lM6nO8pQ0rS2tU4vW6xY8zA0bC2dE4fG6hI8jK0lM2nO4pQ6rS8tU0vW2xY4zA6bC8dE0fG2hI4jK6lM8nO0pQ2rS4tU6vW8xY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8rS0tU2vW4xY6zA8bC0dE2fG4hI6jK8lM0nO2pQ4rS6tU8vW0xY2zA4bC6dE8fG0hI2jK4lM6nO8pQ0rS2wIDAQAB'

function Records({ r, domain }: { r: Built; domain: string }) {
  const fqdn = r.host === '@' ? `${domain || 'example.com'}.` : `${r.host}.`
  return (
    <>
      <div className="table-wrap">
        <table className="result" aria-live="polite">
          <thead><tr><th>Host / name</th><th>Type</th><th>Value</th></tr></thead>
          <tbody><tr><td className="mono">{r.host}</td><td>{r.type}</td><td className="mono" style={{ whiteSpace: 'normal', wordBreak: 'break-all' }}>{r.value}</td></tr></tbody>
        </table>
      </div>
      <div className="tool-cols">
        <OutputBox tool={TOOL} label="Record value" value={r.value} minRows={2} wrap />
        <OutputBox tool={TOOL} label="BIND zone-file line" value={`${fqdn} 3600 IN ${r.type} ${splitTxt(r.value)}`} filename="dns-record.txt" minRows={2} wrap />
      </div>
      {r.warnings.map((w) => <div key={w} className={`alert ${/PRIVATE|\+all|permanent error/.test(w) ? 'danger' : ''}`}>{w}</div>)}
    </>
  )
}

export default function EmailAuth({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(SAMPLE, query, '1', 'hash')
  const [key, setKey] = useState(SAMPLE_KEY) // keys stay out of the URL
  const providers = s.providers.split(',').filter(Boolean)
  const domain = s.domain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')
  const toggle = (k: string, on: boolean) => set({ providers: (on ? [...providers, k] : providers.filter((p) => p !== k)).join(',') })

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { reset({ ...SAMPLE, tab: s.tab }); setKey(SAMPLE_KEY) }} onClear={() => { reset({ ...CLEAR, tab: s.tab }); setKey('') }} share>
        <Segmented label="Record" value={s.tab as 'spf' | 'dkim' | 'dmarc' | 'check'} onChange={(tab) => set({ tab })} options={[{ value: 'spf', label: 'SPF' }, { value: 'dkim', label: 'DKIM' }, { value: 'dmarc', label: 'DMARC' }, { value: 'check', label: 'Check SPF' }]} />
      </ToolBar>

      {s.tab !== 'check' && (
        <Field label="Your domain" hint="The domain in your From: address">
          {(id) => <input id={id} className="mono" value={s.domain} onChange={(e) => set({ domain: e.target.value })} placeholder="contoso.com" />}
        </Field>
      )}

      {s.tab === 'spf' && (() => {
        const input: SpfInput = { providers, includes: s.includes, ip4: s.ip4, ip6: s.ip6, a: s.a, mx: s.mx, all: s.all as SpfInput['all'] }
        return (
          <>
            <div className="tool-section-title">Who sends email as {domain || 'your domain'}?</div>
            <div className="check-grid">
              {PROVIDERS.map((p) => <Check key={p.key} label={p.label} hint={`include:${p.include}`} checked={providers.includes(p.key)} onChange={(v) => toggle(p.key, v)} />)}
              <Check label="This domain’s MX servers" hint="mx" checked={s.mx} onChange={(mx) => set({ mx })} />
              <Check label="This domain’s A record" hint="a (e.g. the web server sends mail)" checked={s.a} onChange={(a) => set({ a })} />
            </div>
            <p className="note">Provider includes last checked {LAST_CHECKED}. Confirm in your provider’s documentation, as they occasionally change.<SourceLinks sources={SOURCES} /></p>
            <div className="tool-grid">
              <Field label="Your own sending IPs (IPv4)" hint="Space or comma-separated; ranges allowed">{(id) => <input id={id} className="mono" value={s.ip4} onChange={(e) => set({ ip4: e.target.value })} placeholder="203.0.113.10 198.51.100.0/24" />}</Field>
              <Field label="IPv6 (optional)">{(id) => <input id={id} className="mono" value={s.ip6} onChange={(e) => set({ ip6: e.target.value })} placeholder="2001:db8::/32" />}</Field>
              <Field label="Other includes" hint="Domains from other services’ setup guides">{(id) => <input id={id} className="mono" value={s.includes} onChange={(e) => set({ includes: e.target.value })} placeholder="_spf.example-crm.com" />}</Field>
              <div className="field">
                <span className="field-label">Everything else</span>
                <Segmented label="All policy" value={s.all as SpfInput['all']} onChange={(all) => set({ all })} options={[{ value: '-all', label: '-all (fail)' }, { value: '~all', label: '~all (soft fail)' }, { value: '?all', label: '?all (neutral)' }]} />
                <small>-all is strongest. Use ~all while you check reports.</small>
              </div>
            </div>
            <Records r={buildSpf(domain, input)} domain={domain} />
          </>
        )
      })()}

      {s.tab === 'dkim' && (() => {
        const r = buildDkim(domain, s.selector, key, s.keyType as 'rsa' | 'ed25519')
        return (
          <>
            <div className="alert">Microsoft 365 and Google Workspace generate DKIM for you: copy the records from their admin centres (Microsoft 365 uses two CNAMEs, selector1 and selector2). Use this for servers and services that give you a public key.</div>
            <div className="tool-grid">
              <Field label="Selector" hint="From your mail system, e.g. s1, mail, google">{(id) => <input id={id} className="mono" value={s.selector} onChange={(e) => set({ selector: e.target.value })} />}</Field>
              <div className="field"><span className="field-label">Key type</span><Segmented label="Key type" value={s.keyType as 'rsa' | 'ed25519'} onChange={(keyType) => set({ keyType })} options={[{ value: 'rsa', label: 'RSA' }, { value: 'ed25519', label: 'Ed25519' }]} /><small>{r.bits ? `Looks like a ${r.bits}-bit key` : 'RSA 2048 is the most widely supported'}</small></div>
            </div>
            <Field label="Public key" hint="PEM or base64. Never paste a private key.">
              {(id) => <textarea id={id} value={key} onChange={(e) => setKey(e.target.value)} spellCheck={false} style={{ minHeight: 120 }} placeholder="-----BEGIN PUBLIC KEY----- …" />}
            </Field>
            {key.trim() && <Records r={r} domain={domain} />}
          </>
        )
      })()}

      {s.tab === 'dmarc' && (() => {
        const d: DmarcInput = { p: s.p as DmarcInput['p'], sp: s.sp as DmarcInput['sp'], pct: s.pct, rua: s.rua, ruf: s.ruf, adkim: s.adkim as 'r' | 's', aspf: s.aspf as 'r' | 's', fo: s.fo as '0' | '1' }
        return (
          <>
            <div className="tool-grid">
              <div className="field"><span className="field-label">Policy for failing mail</span><Segmented label="Policy" value={d.p} onChange={(p) => set({ p })} options={[{ value: 'none', label: 'none (monitor)' }, { value: 'quarantine', label: 'quarantine' }, { value: 'reject', label: 'reject' }]} /><small>Start with none, then quarantine, then reject</small></div>
              <Field label="Aggregate reports to (rua)" hint="One or more addresses">{(id) => <input id={id} className="mono" value={s.rua} onChange={(e) => set({ rua: e.target.value })} placeholder="dmarc@contoso.com" />}</Field>
              <Field label="Apply to % of failing mail">{(id) => <input id={id} type="number" min={0} max={100} value={s.pct} onChange={(e) => set({ pct: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />}</Field>
              <div className="field"><span className="field-label">Subdomain policy (sp)</span><Segmented label="Subdomain policy" value={d.sp || 'same'} onChange={(v) => set({ sp: v === 'same' ? '' : v })} options={[{ value: 'same', label: 'same as p' }, { value: 'none', label: 'none' }, { value: 'quarantine', label: 'quarantine' }, { value: 'reject', label: 'reject' }]} /></div>
              <div className="field"><span className="field-label">Alignment</span><div className="check-grid"><Check label="Strict DKIM alignment" hint="adkim=s" checked={d.adkim === 's'} onChange={(v) => set({ adkim: v ? 's' : 'r' })} /><Check label="Strict SPF alignment" hint="aspf=s" checked={d.aspf === 's'} onChange={(v) => set({ aspf: v ? 's' : 'r' })} /></div></div>
              <Field label="Forensic reports to (ruf, optional)">{(id) => <input id={id} className="mono" value={s.ruf} onChange={(e) => set({ ruf: e.target.value })} />}</Field>
            </div>
            <Records r={buildDmarc(domain, d)} domain={domain} />
          </>
        )
      })()}

      {s.tab === 'check' && (() => {
        const c = checkSpf(s.check)
        return (
          <>
            <Field label="Existing SPF record" hint="Paste the TXT value (from your DNS host or a DNS lookup)">
              {(id) => <textarea id={id} className="mono" value={s.check} onChange={(e) => set({ check: e.target.value })} spellCheck={false} style={{ minHeight: 90 }} placeholder="v=spf1 include:spf.protection.outlook.com -all" />}
            </Field>
            {s.check.trim() && (
              <>
                <div className={`status ${c.ok ? 'good' : 'bad'}`}>{c.ok ? `✓ Looks good · ${c.lookups} direct lookup${c.lookups === 1 ? '' : 's'}` : `✕ ${c.problems.length} problem${c.problems.length === 1 ? '' : 's'} · ${c.lookups} direct lookup${c.lookups === 1 ? '' : 's'}`}</div>
                {c.problems.map((p) => <div key={p} className={`alert ${/\+all|must start|more than once/.test(p) ? 'danger' : ''}`}>{p}</div>)}
                <div className="table-wrap">
                  <table className="result">
                    <thead><tr><th>Term</th><th>Meaning</th><th>DNS lookup</th></tr></thead>
                    <tbody>{c.mechanisms.map((m, i) => <tr key={i}><td className="mono accent">{m.term}</td><td style={{ whiteSpace: 'normal' }}>{m.note}</td><td>{m.lookup ? 'Yes' : ''}</td></tr>)}</tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )
      })()}
    </div>
  )
}
