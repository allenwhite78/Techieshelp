'use client'
import Link from '../components/Link'
import { useCallback, useRef, useState } from 'react'
import { Field, OutputBox, ToolBar, useRunShortcut, useUrlState, type ToolProps } from './kit'
import { SAMPLE_RDAP, WEB_CLIENT, bootstrapFile, daysUntil, expiryNote, findServer, objectUrl, parseTarget, readRdap, MAX_BYTES, type Bootstrap, type Report, type Target } from './Rdap.logic'
import { track } from '@/lib/track'

const TOOL = 'rdap-lookup'
const DEFAULTS = { q: '' }
const boots = new Map<string, Promise<Bootstrap | null>>()

async function getJson(url: string, accept: string): Promise<{ json?: unknown; error?: 'blocked' | 'notfound' | 'http' | 'big' | 'bad'; status?: number }> {
  try {
    const res = await fetch(url, { headers: { accept }, credentials: 'omit', referrerPolicy: 'no-referrer' })
    if (res.status === 404) return { error: 'notfound', status: 404 }
    if (!res.ok) return { error: 'http', status: res.status }
    const text = await res.text()
    if (text.length > MAX_BYTES) return { error: 'big' }
    try {
      return { json: JSON.parse(text) }
    } catch {
      return { error: 'bad' }
    }
  } catch {
    return { error: 'blocked' }
  }
}

function bootstrap(url: string): Promise<Bootstrap | null> {
  if (!boots.has(url)) {
    const p = getJson(url, 'application/json').then((r) => (r.json && Array.isArray((r.json as Bootstrap).services) ? (r.json as Bootstrap) : null))
    p.then((b) => !b && boots.delete(url))
    boots.set(url, p)
  }
  return boots.get(url)!
}

type State = { report: Report; url?: string; raw: string; sample?: boolean } | { fail: string; links: { label: string; href: string }[] }

export default function Rdap({ query: q }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, q, '1', 'hash')
  const [state, setState] = useState<State | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const runId = useRef(0)

  const run = useCallback(async () => {
    const t = parseTarget(s.q)
    if (!t.target) return setErr(t.error ?? 'Enter a domain, IP address or AS number.')
    setErr(null)
    const target: Target = t.target
    const id = ++runId.current
    setBusy(true)
    setState(null)
    const fallback = [{ label: 'Open in the RDAP.org web client', href: WEB_CLIENT(target.kind, target.query) }]
    const boot = await bootstrap(bootstrapFile(target.kind, target.ip))
    if (id !== runId.current) return
    if (!boot) {
      setBusy(false)
      return setState({ fail: 'Couldn’t load the IANA list of RDAP servers. Your network or a browser extension may be blocking data.iana.org.', links: fallback })
    }
    const base = findServer(target, boot)
    if (!base) {
      setBusy(false)
      return setState({ fail: target.kind === 'domain' ? `.${target.tld} doesn’t publish RDAP yet (some country-code domains don’t), so look it up on the registry’s own WHOIS site.` : 'No RDAP server is listed for this address or AS number. It may be reserved or private.', links: target.kind === 'domain' ? [{ label: `IANA’s page for .${target.tld}`, href: `https://www.iana.org/domains/root/db/${target.tld}.html` }] : fallback })
    }
    const url = objectUrl(base, target)
    const r = await getJson(url, 'application/rdap+json, application/json')
    if (id !== runId.current) return
    setBusy(false)
    track('app_use', { app: TOOL, action: 'run' })
    if (r.error === 'notfound') return setState({ fail: target.kind === 'domain' ? 'Not found: this domain isn’t registered (or the registry hides unregistered names).' : 'Not found in the registry.', links: [] })
    if (r.error === 'blocked') return setState({ fail: `This registry (${new URL(base).hostname}) doesn’t allow lookups from a web page, or your network blocked the request. We don’t route lookups through our server, so open the record directly instead:`, links: [{ label: 'Open the RDAP record (JSON)', href: url }, ...fallback] })
    if (r.error) return setState({ fail: r.error === 'big' ? 'The registry’s answer was too large to show.' : r.status === 429 ? 'The registry is rate-limiting lookups. Wait a minute and try again.' : `The registry answered with an error${r.status ? ` (HTTP ${r.status})` : ''}.`, links: [{ label: 'Open the RDAP record', href: url }] })
    const report = readRdap(target.kind, r.json)
    if (!report) return setState({ fail: 'The registry’s answer wasn’t a valid RDAP record.', links: [{ label: 'Open the RDAP record', href: url }] })
    setState({ report, url, raw: JSON.stringify(r.json, null, 2).slice(0, 200_000) })
  }, [s.q])
  useRunShortcut(() => void run())

  return (
    <div className="tool lk">
      <ToolBar
        tool={TOOL}
        onSample={() => { runId.current++; reset({ q: 'contoso.com' }); setErr(null); setBusy(false); setState({ report: readRdap('domain', SAMPLE_RDAP)!, raw: JSON.stringify(SAMPLE_RDAP, null, 2), sample: true }) }}
        onClear={() => { runId.current++; reset(); setState(null); setErr(null); setBusy(false) }}
        share
      />
      <Field label="Domain, IP address or AS number" error={err} hint="For example contoso.com, 192.0.2.1, 2001:db8::1 or AS64500">
        {(id) => <input id={id} className="mono" value={s.q} onChange={(e) => set({ q: e.target.value.slice(0, 300) })} onKeyDown={(e) => e.key === 'Enter' && void run()} placeholder="contoso.com" spellCheck={false} autoCapitalize="off" autoComplete="off" aria-invalid={Boolean(err)} />}
      </Field>
      <p className="muted lk-note">
        Nothing is looked up until you press the button. Then your browser asks IANA which registry holds the record, and fetches it from that registry’s RDAP server. Nothing goes to Techies Help.
      </p>
      <div className="lk-actions">
        <button type="button" className="btn" onClick={() => void run()} disabled={busy}>{busy ? 'Looking up…' : 'Look up'}</button>
        <span className="muted lk-kbd">or press Ctrl+Enter</span>
      </div>
      <div className="lk-results" aria-live="polite" aria-busy={busy}>
        {state && 'fail' in state && (
          <div className="err-card" role="alert">
            {state.fail}
            {state.links.length > 0 && <ul>{state.links.map((l) => <li key={l.href}><a href={l.href} target="_blank" rel="noopener noreferrer nofollow">{l.label}</a></li>)}</ul>}
          </div>
        )}
        {state && 'report' in state && <ReportView r={state.report} url={state.url} raw={state.raw} sample={state.sample} />}
      </div>
      <p className="note">
        Related: <Link href="/apps/dns-lookup">DNS Lookup</Link> · <Link href="/apps/whats-my-ip">What’s My IP &amp; IPv6 Test</Link> · <Link href="/apps/reverse-dns-checker">Reverse DNS &amp; FCrDNS Check</Link>
      </p>
    </div>
  )
}

const fmtDate = (iso?: string) => {
  if (!iso) return '–'
  const t = Date.parse(iso)
  return Number.isFinite(t) ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : iso
}

function ReportView({ r, url, raw, sample }: { r: Report; url?: string; raw: string; sample?: boolean }) {
  const exp = expiryNote(daysUntil(r.expires))
  return (
    <section aria-label="RDAP record">
      <div className="lk-head">
        <h3 className="mono">{r.name.toLowerCase()}</h3>
        {sample && <span className="pill">Sample data, no network</span>}
      </div>
      <div className="stat-row">
        {r.kind === 'domain' && <div className="stat"><span className="stat-label">Registrar</span><span className="stat-value lk-small">{r.registrar ?? '–'}</span></div>}
        {r.kind === 'domain' && <div className="stat"><span className="stat-label">Registered</span><span className="stat-value lk-small">{fmtDate(r.registered)}</span></div>}
        {r.kind === 'domain' && <div className="stat"><span className="stat-label">Expires</span><span className="stat-value lk-small">{fmtDate(r.expires)}</span></div>}
        {r.kind !== 'domain' && <div className="stat"><span className="stat-label">Organisation</span><span className="stat-value lk-small">{r.org ?? '–'}</span></div>}
        {r.kind !== 'domain' && <div className="stat"><span className="stat-label">{r.kind === 'ip' ? 'Network' : 'Range'}</span><span className="stat-value mono lk-small">{r.range ?? '–'}</span></div>}
        {r.kind !== 'domain' && r.country && <div className="stat"><span className="stat-label">Country</span><span className="stat-value mono">{r.country}</span></div>}
        {r.kind === 'domain' && <div className="stat"><span className="stat-label">DNSSEC</span><span className="stat-value lk-small">{r.dnssec === undefined ? '–' : r.dnssec ? 'Signed' : 'Not signed'}</span></div>}
      </div>
      {exp && <p className={`lk-exp e-${exp.level}`}><strong>{exp.text}.</strong>{exp.level !== 'ok' && ' Check auto-renew is on and the payment card is current.'}</p>}
      {r.status.length > 0 && (
        <div className="table-wrap">
          <table className="result lk-table">
            <thead><tr><th>Status</th><th>What it means</th></tr></thead>
            <tbody>{r.status.map((x) => <tr key={x.code}><td className="mono">{x.code}</td><td>{x.help ?? '–'}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      <div className="table-wrap">
        <table className="result lk-table">
          <tbody>
            {r.handle && <tr><th scope="row">Handle</th><td className="mono">{r.handle}</td></tr>}
            {r.type && <tr><th scope="row">Allocation type</th><td className="mono">{r.type}</td></tr>}
            {r.nameservers.length > 0 && <tr><th scope="row">Nameservers</th><td className="mono">{r.nameservers.map((n) => <div key={n}>{n}</div>)}</td></tr>}
            {r.ianaId && <tr><th scope="row">IANA registrar ID</th><td className="mono">{r.ianaId}</td></tr>}
            {r.abuse && (r.abuse.email || r.abuse.phone) && <tr><th scope="row">Abuse contact</th><td className="mono">{[r.abuse.email, r.abuse.phone].filter(Boolean).join(' · ')}</td></tr>}
            {r.updated && <tr><th scope="row">Last changed</th><td>{fmtDate(r.updated)}</td></tr>}
            {r.events.filter((e) => !['registration', 'expiration', 'last changed', 'last update of RDAP database'].includes(e.action)).map((e) => <tr key={e.action + e.date}><th scope="row">{e.action}</th><td>{fmtDate(e.date)}</td></tr>)}
          </tbody>
        </table>
      </div>
      {r.related && <p className="muted">The registrar has its own record too: <a href={r.related} target="_blank" rel="noopener noreferrer nofollow">open the registrar’s RDAP record</a>.</p>}
      {url && <p className="muted lk-note">Source: <span className="mono">{url}</span></p>}
      <OutputBox tool={TOOL} label="Raw RDAP response" value={raw} filename={`rdap-${r.name.toLowerCase() || 'record'}.json`} mime="application/json" minRows={4} />
    </section>
  )
}
