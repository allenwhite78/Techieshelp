'use client'
import Link from '../components/Link'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Check, Field, OutputBox, ToolBar, useRunShortcut, useUrlState, type ToolProps } from './kit'
import { PROVIDERS, RECORD_TYPES, cleanName, fmtTtl, parseIp, query, queryMany, reverseName, type DohOk, type DohResult, type Provider } from './kit/doh'
import { BlockedPanel, ResolverChoice, SwitchedNote, useNetwork } from './kit/doh-ui'
import LocalCompare from './kit/local-compare/LocalCompare'
import { COMMON, SAMPLE, SAMPLE_NAME, TYPE_HELP, asText, explain, rcodeName, summary } from './DnsLookup.logic'
import { track } from '@/lib/track'

const TOOL = 'dns-lookup'
const DEFAULTS = { name: '', type: 'A', resolver: 'cloudflare', dnssec: false }

export default function DnsLookup({ query: q }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, q, '1', 'hash')
  const resolver: Provider = s.resolver === 'google' ? 'google' : 'cloudflare'
  const [results, setResults] = useState<{ provider: Provider; items: DohOk[]; sample?: boolean } | null>(null)
  const [fails, setFails] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [view, setView] = useState<'explained' | 'raw'>('explained')
  const [err, setErr] = useState<string | null>(null)
  const net = useNetwork()
  const runId = useRef(0)

  const ip = useMemo(() => parseIp(s.name), [s.name])
  const parsed: { name: string; error?: string } = useMemo(() => (ip ? { name: reverseName(ip) } : cleanName(s.name)), [ip, s.name])
  const type = ip ? 'PTR' : s.type
  const types = useMemo(() => (type === 'COMMON' ? [...COMMON] : [type]), [type])

  const run = useCallback(async () => {
    if (!s.name.trim()) return setErr('Enter a domain, host name or IP address.')
    if (parsed.error) return setErr(parsed.error)
    setErr(null)
    const id = ++runId.current
    setBusy(true)
    setFails([])
    const provider = await net.check(resolver)
    if (id !== runId.current) return
    if (!provider) {
      setResults(null)
      setBusy(false)
      return
    }
    const res: DohResult[] = await queryMany(types, (t) => query(provider, parsed.name, t, { dnssec: s.dnssec }))
    if (id !== runId.current) return
    setResults({ provider, items: res.filter((r): r is DohOk => r.ok) })
    setFails([...new Set(res.filter((r) => !r.ok).map((r) => (r.ok ? '' : r.message)))])
    setBusy(false)
    track('app_use', { app: TOOL, action: 'run' })
  }, [s.name, s.dnssec, parsed, resolver, types, net])
  useRunShortcut(() => void run())

  const sample = () => {
    runId.current++
    reset({ name: SAMPLE_NAME, type: 'COMMON' })
    setErr(null)
    setFails([])
    setBusy(false)
    setResults({ provider: 'cloudflare', items: COMMON.map((t) => SAMPLE[t]), sample: true })
  }
  const clear = () => {
    runId.current++
    reset()
    setResults(null)
    setErr(null)
    setFails([])
    setBusy(false)
  }

  const label = results ? PROVIDERS[results.provider].label : ''
  const single = results && results.items.length === 1 ? results.items[0] : null

  return (
    <div className="tool lk">
      <ToolBar tool={TOOL} onSample={sample} onClear={clear} share />
      <div className="lk-form">
        <Field label="Domain, host name or IP address" error={err} hint={ip ? `An IP address: we’ll look up its reverse DNS name (${reverseName(ip)}).` : 'For example contoso.com, www.contoso.com or _dmarc.contoso.com'}>
          {(id) => (
            <input
              id={id}
              className="mono"
              value={s.name}
              onChange={(e) => set({ name: e.target.value.slice(0, 300) })}
              onKeyDown={(e) => e.key === 'Enter' && void run()}
              placeholder="contoso.com"
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              aria-invalid={Boolean(err)}
            />
          )}
        </Field>
        <Field label="Record type" hint={ip ? 'PTR (reverse DNS) for IP addresses' : TYPE_HELP[s.type] ?? 'A, AAAA, CNAME, MX, NS, TXT, CAA and SOA together'}>
          {(id) => (
            <select id={id} value={ip ? 'PTR' : s.type} disabled={Boolean(ip)} onChange={(e) => set({ type: e.target.value })}>
              <option value="COMMON">Common records (8 types)</option>
              {RECORD_TYPES.map((t) => <option key={t} value={t}>{t}: {TYPE_HELP[t]}</option>)}
            </select>
          )}
        </Field>
      </div>
      <ResolverChoice value={resolver} onChange={(v) => set({ resolver: v })} what="the name you look up" />
      <Check label="Include DNSSEC signatures" checked={s.dnssec} onChange={(v) => set({ dnssec: v })} hint="Asks for RRSIG records too, so you can see the signatures." />
      <div className="lk-actions">
        <button type="button" className="btn" onClick={() => void run()} disabled={busy}>{busy ? 'Looking up…' : 'Look up'}</button>
        <span className="muted lk-kbd">or press Ctrl+Enter</span>
      </div>

      <div className="lk-results" aria-live="polite" aria-busy={busy}>
        {net.blocked && net.report && <BlockedPanel report={net.report} />}
        {net.switched && results && !results.sample && <SwitchedNote to={net.switched} />}
        {fails.map((f) => <div key={f} className="err-card" role="alert">{f}</div>)}
        {results && (
          <>
            <div className="lk-head">
              <h3>What the internet sees <span className="muted">(via {label})</span></h3>
              {results.sample && <span className="pill">Sample data, no network</span>}
              <div className="seg" role="tablist" aria-label="View">
                <button type="button" role="tab" aria-selected={view === 'explained'} className={view === 'explained' ? 'on' : ''} onClick={() => setView('explained')}>Explained</button>
                <button type="button" role="tab" aria-selected={view === 'raw'} className={view === 'raw' ? 'on' : ''} onClick={() => setView('raw')}>Raw</button>
              </div>
            </div>
            {view === 'explained' ? (
              results.items.map((r) => <Answer key={r.type} r={r} showType={results.items.length > 1} />)
            ) : (
              <OutputBox tool={TOOL} label="dig-style output" value={asText(results.items, label)} filename={`dns-${parsed.name || 'lookup'}.txt`} minRows={8} />
            )}
          </>
        )}
      </div>

      {type !== 'COMMON' ? (
        <LocalCompare tool={TOOL} name={parsed.name || SAMPLE_NAME} type={type} pub={single ?? null} providerLabel={results ? PROVIDERS[results.provider].short : undefined} />
      ) : (
        <p className="muted">To compare with your own DNS, choose one record type.</p>
      )}
      <p className="note">
        Related: <Link href="/apps/dns-propagation-checker">DNS Propagation Checker</Link> · <Link href="/apps/dns-record-generator">DNS Record &amp; Zone File Generator</Link> · <Link href="/apps/email-auth-record-generator">SPF, DKIM &amp; DMARC Record Generator</Link> · <Link href="/apps/mail-flow-troubleshooter">Email Delivery Troubleshooter</Link>
      </p>
    </div>
  )
}

function Answer({ r, showType }: { r: DohOk; showType: boolean }) {
  const rows = r.answers.length ? r.answers : r.authority
  return (
    <section className="lk-answer" aria-label={`${r.type} records`}>
      <div className="lk-answer-head">
        {showType && <span className="mono lk-type">{r.type}</span>}
        <span className={`lk-rcode ${r.rcode === 0 ? 'ok' : 'bad'}`}>{rcodeName(r.rcode)}</span>
        {r.flags.ad && <span className="pill" title="The resolver checked the DNSSEC signatures and they’re valid">DNSSEC ✓</span>}
        {r.flags.tc && <span className="pill">Truncated</span>}
        <span className="muted">{summary(r)}</span>
      </div>
      {rows.length > 0 && (
        <div className="table-wrap">
          <table className="result lk-table">
            <thead><tr><th>Name</th>{showType || !r.answers.length ? <th>Type</th> : null}<th>Value</th><th>TTL</th><th>What it means</th></tr></thead>
            <tbody>
              {rows.map((a, i) => (
                <tr key={`${a.type}-${a.data}-${i}`} className={a.type !== r.type && r.answers.length ? 'lk-chain' : undefined}>
                  <td className="mono">{a.name}</td>
                  {showType || !r.answers.length ? <td className="mono">{a.type}</td> : null}
                  <td className="mono lk-data">{a.data}</td>
                  <td className="mono">{fmtTtl(a.ttl)}</td>
                  <td>{!r.answers.length ? 'From the zone’s SOA record: how long resolvers remember that the answer was empty.' : explain(a)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {r.comment && <p className="muted lk-note">Resolver note: {r.comment}</p>}
    </section>
  )
}
