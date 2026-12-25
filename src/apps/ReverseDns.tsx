'use client'
import Link from '../components/Link'
import { useCallback, useRef, useState } from 'react'
import { Field, OutputBox, ToolBar, useRunShortcut, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { PROVIDERS, query, reverseName, type DohOk, type Provider } from './kit/doh'
import { BlockedPanel, ResolverChoice, SwitchedNote, useNetwork } from './kit/doh-ui'
import LocalCompare from './kit/local-compare/LocalCompare'
import { LAST_CHECKED, SOURCES, MAX_IPS, SAMPLE_RESULTS, SAMPLE_TEXT, checkIp, parseIps, type IpCheck } from './ReverseDns.logic'
import { track } from '@/lib/track'

const TOOL = 'reverse-dns-checker'
const DEFAULTS = { ips: '', resolver: 'cloudflare' }
const STATUS: Record<IpCheck['status'], { icon: string; label: string; cls: string }> = {
  pass: { icon: '✓', label: 'FCrDNS passes', cls: 's-same' },
  fail: { icon: '✗', label: 'Doesn’t match', cls: 's-different' },
  'no-ptr': { icon: '✗', label: 'No reverse DNS', cls: 's-different' },
  skipped: { icon: 'ⓘ', label: 'Not public', cls: 's-only-internal' },
  error: { icon: '⚠', label: 'Lookup failed', cls: 's-different' },
}

export default function ReverseDns({ query: q }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, q, '1', 'hash')
  const resolver: Provider = s.resolver === 'google' ? 'google' : 'cloudflare'
  const [rows, setRows] = useState<{ provider: Provider; items: IpCheck[]; sample?: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [pub, setPub] = useState<DohOk | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const net = useNetwork()
  const runId = useRef(0)
  const parsed = parseIps(s.ips)
  const first = parsed.items.find((i) => i.ip)?.ip ?? null

  const run = useCallback(async () => {
    if (!parsed.items.length) return setErr('Enter at least one IP address.')
    const bad = parsed.items.filter((i) => !i.ip).map((i) => i.input)
    if (bad.length) return setErr(`Not an IP address: ${bad.slice(0, 3).join(', ')}${bad.length > 3 ? '…' : ''}`)
    setErr(null)
    const id = ++runId.current
    setBusy(true)
    const provider = await net.check(resolver)
    if (id !== runId.current) return
    if (!provider) {
      setRows(null)
      setBusy(false)
      return
    }
    const items: IpCheck[] = []
    const firstName = first ? reverseName(first) : ''
    setPub(null)
    for (const it of parsed.items) {
      items.push(
        await checkIp(it.input, it.ip, async (name, type) => {
          const r = await query(provider, name, type)
          if (r.ok && type === 'PTR' && name === firstName && id === runId.current) setPub(r)
          return r
        }),
      )
      if (id !== runId.current) return
      setRows({ provider, items: [...items] })
    }
    setBusy(false)
    track('app_use', { app: TOOL, action: 'run' })
  }, [parsed, resolver, net, first])
  useRunShortcut(() => void run())

  const text = rows ? rows.items.map((r) => `${r.input}\t${r.ptrs.join(' ') || '-'}\t${r.forward.map((f) => f.addresses.join(' ')).join(' ') || '-'}\t${STATUS[r.status].label}`).join('\n') : ''

  return (
    <div className="tool lk">
      <ToolBar
        tool={TOOL}
        onSample={() => { runId.current++; reset({ ips: SAMPLE_TEXT }); setErr(null); setBusy(false); setRows({ provider: 'cloudflare', items: SAMPLE_RESULTS, sample: true }) }}
        onClear={() => { runId.current++; reset(); setRows(null); setErr(null); setBusy(false); setPub(null) }}
        share
      />
      <Field label={`IP addresses (up to ${MAX_IPS})`} error={err} hint={parsed.extra ? `Only the first ${MAX_IPS} will be checked.` : 'One per line: IPv4 or IPv6, such as your mail server’s outbound address.'}>
        {(id) => <textarea id={id} className="mono" rows={4} value={s.ips} onChange={(e) => set({ ips: e.target.value.slice(0, 2000) })} placeholder={'192.0.2.25\n2001:db8::25'} spellCheck={false} aria-invalid={Boolean(err)} />}
      </Field>
      <ResolverChoice value={resolver} onChange={(v) => set({ resolver: v })} what="each IP’s reverse DNS name and the names it points to" />
      <div className="lk-actions">
        <button type="button" className="btn" onClick={() => void run()} disabled={busy}>{busy ? 'Checking…' : 'Check reverse DNS'}</button>
        <span className="muted lk-kbd">or press Ctrl+Enter</span>
      </div>
      <div className="lk-results" aria-live="polite" aria-busy={busy}>
        {net.blocked && net.report && <BlockedPanel report={net.report} />}
        {net.switched && rows && !rows.sample && <SwitchedNote to={net.switched} />}
        {rows && (
          <>
            <div className="lk-head">
              <h3>What the internet sees <span className="muted">(via {PROVIDERS[rows.provider].label})</span></h3>
              {rows.sample && <span className="pill">Sample data, no network</span>}
            </div>
            <div className="table-wrap">
              <table className="result lk-table">
                <thead><tr><th>IP address</th><th>Reverse DNS (PTR)</th><th>PTR name resolves to</th><th>Result</th></tr></thead>
                <tbody>
                  {rows.items.map((r) => (
                    <tr key={r.input}>
                      <td className="mono">{r.ip?.text ?? r.input}</td>
                      <td className="mono lk-data">{r.ptrs.length ? r.ptrs.map((p) => <div key={p}>{p}</div>) : <span className="muted">{r.status === 'skipped' ? '–' : 'none'}</span>}</td>
                      <td className="mono lk-data">{r.forward.length ? r.forward.map((f) => <div key={f.name}>{f.addresses.length ? f.addresses.join(', ') : <span className="muted">{f.error ?? 'no address'}</span>}</div>) : <span className="muted">–</span>}</td>
                      <td>
                        <span className={`lc-st ${STATUS[r.status].cls}`}>{STATUS[r.status].icon} {r.error ? r.error : STATUS[r.status].label}</span>
                        {r.notes.map((n) => <small key={n} className="lk-sub">{n}</small>)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <OutputBox tool={TOOL} label="Results as text" value={text} filename="reverse-dns.tsv" minRows={2} />
          </>
        )}
      </div>
      <LocalCompare tool={TOOL} name={first ? reverseName(first) : '25.2.0.192.in-addr.arpa'} type="PTR" pub={pub} providerLabel={rows ? PROVIDERS[rows.provider].short : undefined} />
      <p className="note">
        Related: <Link href="/apps/dns-lookup">DNS Lookup</Link> · <Link href="/apps/mail-flow-troubleshooter">Email Delivery Troubleshooter</Link> · <Link href="/apps/email-header-analyzer">Email Header Analyzer</Link>. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
