'use client'
import Link from '../components/Link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { OutputBox, ToolBar, type ToolProps } from './kit'
import { PROVIDERS, probeState, query, resetDohState, type Provider } from './kit/doh'
import { SAMPLE_REPORT, describeIp, ipv6Readiness, readEcho, type Echo, type NetReport, type ProtoState } from './WhatsMyIp.logic'
import { track } from '@/lib/track'

const TOOL = 'whats-my-ip'

async function echo(url: string, timeoutMs = 6000): Promise<Echo | null> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { cache: 'no-store', signal: ctrl.signal, credentials: 'omit' })
    return res.ok ? readEcho(await res.json()) : null
  } catch {
    return null
  } finally {
    clearTimeout(t)
  }
}

const PROBE: Record<string, string> = { ok: '✓ Reachable', blocked: '✗ Blocked or unreachable', intercepted: '✗ Intercepted (a block page answered)', 'rate-limited': '⚠ Rate limited', error: '⚠ Error' }

export default function WhatsMyIp(_: ToolProps) {
  const [r, setR] = useState<NetReport & { sample?: boolean }>({ main: null, v4: { state: 'pending' }, v6: { state: 'pending' }, doh: null })
  const [busy, setBusy] = useState(false)
  const [dohBusy, setDohBusy] = useState(false)
  const runId = useRef(0)

  const run = useCallback(async () => {
    const id = ++runId.current
    setBusy(true)
    setR({ main: null, v4: { state: 'pending' }, v6: { state: 'pending' }, doh: null })
    const main = await echo('/api/whoami')
    if (id !== runId.current) return
    const proto = async (h: string | null | undefined): Promise<ProtoState> => {
      if (!h) return { state: 'not-set-up' }
      const e = await echo(`https://${h}/api/whoami`)
      return e?.ip ? { state: 'ok', ip: e.ip } : { state: 'fail' }
    }
    const [v4, v6] = await Promise.all([proto(main?.hosts?.v4), proto(main?.hosts?.v6)])
    if (id !== runId.current) return
    setR((x) => ({ ...x, main, v4, v6 }))
    setBusy(false)
  }, [])

  // Our own server only, so this runs straight away (no third party involved).
  useEffect(() => {
    void run()
  }, [run])

  const testDoh = async () => {
    setDohBusy(true)
    resetDohState()
    const [cf, gg] = await Promise.all([query('cloudflare', 'example.com', 'A', { timeoutMs: 4000 }), query('google', 'example.com', 'A', { timeoutMs: 4000 })])
    setR((x) => ({ ...x, doh: { cloudflare: probeState(cf), google: probeState(gg) } }))
    setDohBusy(false)
    track('app_use', { app: TOOL, action: 'doh_test' })
  }

  const score = ipv6Readiness(r)
  const report = [
    `Your IP (as this site sees it): ${r.main?.ip ?? 'unknown'} (IPv${r.main?.family ?? '?'})`,
    `IPv4: ${state(r.v4, r.main, 4)}`,
    `IPv6: ${state(r.v6, r.main, 6)}`,
    `IPv6 readiness: ${score.label}`,
    `Secure DNS (DoH): ${r.doh ? Object.entries(r.doh).map(([k, v]) => `${k} ${v}`).join(', ') : 'not tested'}`,
  ].join('\n')

  return (
    <div className="tool lk">
      <ToolBar
        tool={TOOL}
        onSample={() => { runId.current++; setBusy(false); setR({ ...SAMPLE_REPORT, sample: true }) }}
        onClear={() => void run()}
      />
      <div className="lk-results" aria-live="polite" aria-busy={busy}>
        <div className="lk-head">
          <h3>Your connection</h3>
          {r.sample && <span className="pill">Sample data, no network</span>}
          <button type="button" className="btn ghost sm" onClick={() => void run()} disabled={busy}>{busy ? 'Checking…' : 'Check again'}</button>
        </div>
        <div className="lk-myip">
          <span className="stat-label">Your public IP address</span>
          <span className="mono lk-bigip">{r.main?.ip ?? (busy ? '…' : 'Couldn’t tell')}</span>
          {r.main?.ip && <span className="muted">{describeIp(r.main.ip)}</span>}
        </div>
        <div className="stat-row">
          <div className="stat"><span className="stat-label">IPv4</span><span className="stat-value mono lk-small">{state(r.v4, r.main, 4)}</span></div>
          <div className="stat"><span className="stat-label">IPv6</span><span className="stat-value mono lk-small">{state(r.v6, r.main, 6)}</span></div>
          <div className="stat"><span className="stat-label">Browser used</span><span className="stat-value mono">{r.main?.family ? `IPv${r.main.family}` : '–'}</span></div>
        </div>
        <div className={`callout lk-score sc-${score.level}`}>
          <strong>{score.label}</strong>
          <p>{score.detail}</p>
        </div>
        <h3>Secure DNS from this network</h3>
        <p className="muted lk-note">
          Tests whether your network lets the browser use DNS-over-HTTPS, which our DNS tools need. It sends one lookup for example.com to {PROVIDERS.cloudflare.short} and {PROVIDERS.google.short}; nothing goes to Techies Help.
        </p>
        <div className="lk-actions"><button type="button" className="btn" onClick={() => void testDoh()} disabled={dohBusy}>{dohBusy ? 'Testing…' : 'Test secure DNS'}</button></div>
        {r.doh && (
          <div className="table-wrap">
            <table className="result lk-table">
              <thead><tr><th>Resolver</th><th>From this network</th></tr></thead>
              <tbody>{(Object.keys(r.doh) as Provider[]).map((p) => <tr key={p}><td className="mono">{new URL(PROVIDERS[p].url).hostname}</td><td>{PROBE[r.doh![p]!]}</td></tr>)}</tbody>
            </table>
          </div>
        )}
        {r.doh && !Object.values(r.doh).includes('ok') && <p className="err-card">Your network blocks secure DNS from the browser, which is common with corporate web filtering. Our DNS tools will still explain output you paste from your own computer.</p>}
        <OutputBox tool={TOOL} label="Network report" value={report} filename="network-report.txt" minRows={5} />
      </div>
      <p className="muted lk-note">
        Your address comes from our server’s view of this connection. It isn’t logged, stored or sent to analytics. Behind a VPN or proxy you’ll see its address instead.
      </p>
      <p className="note">
        Related: {r.main?.ip ? <Link href={`/apps/rdap-lookup#v=1&q=${encodeURIComponent(r.main.ip)}`}>Who owns this IP? (RDAP Lookup)</Link> : <Link href="/apps/rdap-lookup">RDAP Lookup</Link>} · <Link href="/apps/reverse-dns-checker">Reverse DNS Check</Link> · <Link href="/apps/ipv6-planner">IPv6 Address Planner</Link>
      </p>
    </div>
  )
}

function state(p: ProtoState, main: Echo | null, family: 4 | 6) {
  if (p.state === 'pending') return '…'
  if (p.state === 'ok') return `✓ ${p.ip}`
  if (p.state === 'not-set-up') return main?.family === family && main.ip ? `✓ ${main.ip}` : 'Test coming soon'
  return '✗ Not working'
}
