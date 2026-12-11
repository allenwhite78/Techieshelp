'use client'
import Link from '../components/Link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Field, OutputBox, ToolBar, useRunShortcut, useUrlState, type ToolProps } from './kit'
import { PROVIDERS, cleanName, fmtTtl, query, queryMany, type DohOk, type DohResult, type Provider } from './kit/doh'
import { BlockedPanel, useNetwork } from './kit/doh-ui'
import LocalCompare from './kit/local-compare/LocalCompare'
import type { LocalResult } from './kit/local-compare/parse'
import { PROBES, summarise, verdict, type Summary } from './DnsPropagation.logic'
import { track } from '@/lib/track'

const TOOL = 'dns-propagation-checker'
const TYPES = ['A', 'AAAA', 'CNAME', 'MX', 'NS', 'TXT', 'CAA', 'SOA', 'SRV']
const DEFAULTS = { name: '', type: 'A' }

function sampleSummary(): Summary {
  const ok = (vals: string[], ttl: number, scope: number | null): DohOk => ({ ok: true, provider: 'google', name: 'www.contoso.com', type: 'A', rcode: 0, ms: 20, flags: { tc: false, rd: true, ra: true, ad: false, cd: false }, answers: vals.map((v) => ({ name: 'www.contoso.com', type: 'A', ttl, data: v })), authority: [], ...(scope !== null ? { ecs: { subnet: '', scope } } : {}) })
  const results: { probe: (typeof PROBES)[number]; result: DohResult }[] = PROBES.map((probe, i) => ({ probe, result: ok(i === 0 ? ['192.0.2.10'] : ['198.51.100.20'], i === 0 ? 42 : 300 - i * 11, probe.ecs ? 0 : null) }))
  return summarise('A', results)
}

export default function DnsPropagation({ query: q }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, q, '1', 'hash')
  const [sum, setSum] = useState<(Summary & { at: number; sample?: boolean }) | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [local, setLocal] = useState<LocalResult | null>(null)
  const [pub, setPub] = useState<DohOk | null>(null)
  const net = useNetwork()
  const runId = useRef(0)
  const parsed = cleanName(s.name)

  useEffect(() => {
    if (!sum) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [sum])

  const run = useCallback(async () => {
    if (!s.name.trim()) return setErr('Enter a domain or host name.')
    if (parsed.error) return setErr(parsed.error)
    setErr(null)
    const id = ++runId.current
    setBusy(true)
    const working = await net.check('google')
    if (id !== runId.current) return
    if (!working) {
      setSum(null)
      setBusy(false)
      return
    }
    // A provider blocked on this network shows its error in its own rows.
    const probes = PROBES
    const res = await queryMany(probes, (p) => query(p.provider as Provider, parsed.name, s.type, { ecs: p.ecs }))
    if (id !== runId.current) return
    const results = probes.map((probe, i) => ({ probe, result: res[i] }))
    setSum({ ...summarise(s.type, results), at: Date.now() })
    const first = res.find((r): r is DohOk => r.ok) ?? null
    setPub(first)
    setNow(Date.now())
    setBusy(false)
    track('app_use', { app: TOOL, action: 'run' })
  }, [s.name, s.type, parsed, net])
  useRunShortcut(() => void run())

  const sample = () => {
    runId.current++
    reset({ name: 'www.contoso.com', type: 'A' })
    setErr(null)
    setBusy(false)
    setSum({ ...sampleSummary(), at: Date.now(), sample: true })
    setPub(null)
  }
  const clear = () => {
    runId.current++
    reset()
    setSum(null)
    setErr(null)
    setBusy(false)
    setPub(null)
  }

  const elapsed = sum ? Math.floor((now - sum.at) / 1000) : 0
  const left = (ttl: number | null) => (ttl === null ? null : Math.max(0, ttl - elapsed))
  const localVals = local ? [...new Set(local.records.filter((r) => r.type === s.type).map((r) => r.value))] : null
  const text = sum ? sum.rows.map((r) => `${r.probe.label}\t${r.state === 'ok' ? r.values.join(', ') : r.state}\t${r.ttl ?? ''}`).join('\n') : ''

  return (
    <div className="tool lk">
      <ToolBar tool={TOOL} onSample={sample} onClear={clear} share />
      <div className="lk-form">
        <Field label="Domain or host name" error={err} hint="The name whose change you’re waiting for, such as www.contoso.com">
          {(id) => <input id={id} className="mono" value={s.name} onChange={(e) => set({ name: e.target.value.slice(0, 300) })} onKeyDown={(e) => e.key === 'Enter' && void run()} placeholder="www.contoso.com" spellCheck={false} autoCapitalize="off" autoComplete="off" aria-invalid={Boolean(err)} />}
        </Field>
        <Field label="Record type">
          {(id) => <select id={id} value={s.type} onChange={(e) => set({ type: e.target.value })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>}
        </Field>
      </div>
      <p className="muted lk-note">
        Nothing is looked up until you press the button. Then your browser asks {PROVIDERS.cloudflare.short} and {PROVIDERS.google.short} over DNS-over-HTTPS, including Google with a sample client network for each region; nothing goes to Techies Help (privacy: <a href={PROVIDERS.cloudflare.policy} target="_blank" rel="noopener noreferrer">Cloudflare</a>, <a href={PROVIDERS.google.policy} target="_blank" rel="noopener noreferrer">Google</a>). Don’t enter internal host names.
      </p>
      <div className="lk-actions">
        <button type="button" className="btn" onClick={() => void run()} disabled={busy}>{busy ? 'Checking…' : sum && !sum.sample ? 'Check again' : 'Check propagation'}</button>
        <span className="muted lk-kbd">or press Ctrl+Enter</span>
      </div>

      <div className="lk-results" aria-live="polite" aria-busy={busy}>
        {net.blocked && net.report && <BlockedPanel report={net.report} />}
        {sum && (
          <>
            <div className="lk-head">
              <h3>Across major public resolvers</h3>
              {sum.sample && <span className="pill">Sample data, no network</span>}
            </div>
            <p className="lk-verdict"><strong>{verdict(sum)}</strong>{sum.minTtl !== null && <span className="muted"> Cached answers can change in {fmtTtl(left(sum.minTtl) ?? 0)}.</span>}</p>
            <p className="muted lk-note">Resolver and region-simulated view, not physical probes. Regions use EDNS Client Subnet on Google Public DNS.</p>
            <div className="table-wrap">
              <table className="result lk-table">
                <thead><tr><th>Resolver or region</th><th>Answer</th><th>Cache time left</th><th>Status</th></tr></thead>
                <tbody>
                  {sum.rows.map((r) => (
                    <tr key={r.probe.key}>
                      <td>{r.probe.label}{r.probe.note && <small className="muted lk-sub">{r.probe.note}</small>}</td>
                      <td className="mono lk-data">{r.state === 'ok' ? r.values.map((v) => <div key={v}>{v}</div>) : r.state === 'error' ? <span className="muted">{r.error}</span> : <span className="muted">{r.state === 'nxdomain' ? 'NXDOMAIN (doesn’t exist)' : r.state === 'servfail' ? 'SERVFAIL' : `No ${s.type} record`}</span>}</td>
                      <td className="mono"><span className="lk-mlabel">Cache time left: </span>{r.ttl !== null ? fmtTtl(left(r.ttl) ?? 0) : '–'}</td>
                      <td>{r.state === 'error' ? '–' : r.matches ? <span className="lc-st s-same">✓ Matches most</span> : <span className="lc-st s-different">⚠ Different</span>}{r.probe.ecs && r.scope === 0 && <small className="muted lk-sub">Same everywhere</small>}</td>
                    </tr>
                  ))}
                  {localVals && (
                    <tr className="lk-you">
                      <td>What you see<small className="muted lk-sub">{local?.server ? `Your DNS, ${local.server}` : 'From the output you pasted'}</small></td>
                      <td className="mono lk-data">{local?.status === 'nxdomain' ? <span className="muted">NXDOMAIN</span> : localVals.length ? localVals.map((v) => <div key={v}>{v}</div>) : <span className="muted">none</span>}</td>
                      <td className="mono">{local?.records.find((r) => r.type === s.type && r.ttl !== undefined)?.ttl !== undefined ? fmtTtl(local!.records.find((r) => r.type === s.type && r.ttl !== undefined)!.ttl!) : '–'}</td>
                      <td>{[...localVals].sort().join('\n') === [...sum.consensus].sort().join('\n') ? <span className="lc-st s-same">✓ Matches most</span> : <span className="lc-st s-different">⚠ Different</span>}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <OutputBox tool={TOOL} label="Results as text" value={text} filename={`propagation-${parsed.name || 'check'}.tsv`} minRows={3} />
          </>
        )}
      </div>
      <LocalCompare tool={TOOL} name={parsed.name || 'www.contoso.com'} type={s.type} pub={pub} providerLabel={pub ? PROVIDERS[pub.provider].short : undefined} onParsed={setLocal} />
      <p className="note">
        Related: <Link href="/apps/dns-lookup">DNS Lookup</Link> · <Link href="/apps/dns-record-generator">DNS Record &amp; Zone File Generator</Link> · <Link href="/apps/mail-flow-troubleshooter">Email Delivery Troubleshooter</Link>
      </p>
    </div>
  )
}
