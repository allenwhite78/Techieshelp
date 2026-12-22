'use client'
import { useCallback, useEffect, useState } from 'react'

/**
 * Engagement → Site stats → Settings (claude/proposal-site-stats.md §4): size against the cap, the date range
 * held, the nightly job's runs, CSV export, and clearing a range or everything (type DELETE to confirm).
 */
type Status = {
  settings: { collect: boolean; dailyMonths: number; monthlyYears: number | 'forever'; capMb: number }
  size: { tables: { table: string; rows: number; bytes: number }[]; totalBytes: number; capBytes: number; level: 'ok' | 'amber' | 'red'; daily: { from: string | null; to: string | null }; monthly: { from: string | null; to: string | null } }
  log: { at: string; kind: string; who: string; detail: string }[]
  collector: { env: boolean; collect: boolean; paused: boolean; buffered: number; accepted: number; dropped: number; flushes: number; failures: number; lastFlush: string | null; lastError: string | null }
}

const mb = (b: number) => `${(b / 1048576).toFixed(b < 10 * 1048576 ? 2 : 1)} MB`
const today = () => new Date().toISOString().slice(0, 10)
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10)
const box: React.CSSProperties = { border: '1px solid var(--theme-elevation-150)', borderRadius: 8, padding: '16px 20px', margin: '0 0 20px' }
const notice = (tone: 'amber' | 'red' | 'info'): React.CSSProperties => ({
  ...box, borderColor: tone === 'red' ? 'var(--theme-error-500)' : tone === 'amber' ? 'var(--theme-warning-500)' : 'var(--theme-elevation-250)',
  background: tone === 'red' ? 'var(--theme-error-50)' : tone === 'amber' ? 'var(--theme-warning-50)' : 'transparent',
})
const btn: React.CSSProperties = { padding: '6px 14px', borderRadius: 6, border: '1px solid var(--theme-elevation-300)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer', font: 'inherit' }
const input: React.CSSProperties = { padding: '5px 8px', borderRadius: 6, border: '1px solid var(--theme-elevation-300)', background: 'var(--theme-input-bg)', color: 'var(--theme-text)', font: 'inherit' }

export function SiteStatsPanel() {
  const [s, setS] = useState<Status | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('')
  const [from, setFrom] = useState(daysAgo(30))
  const [to, setTo] = useState(today())
  const [scope, setScope] = useState<'range' | 'all'>('range')
  const [itemStats, setItemStats] = useState(false)
  const [confirm, setConfirm] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/site-stats/status', { credentials: 'same-origin' })
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? `HTTP ${r.status}`)
      setS((await r.json()) as Status)
      setErr('')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Couldn’t load site stats.')
    }
  }, [])
  useEffect(() => { void load() }, [load])

  const post = async (action: string, body: unknown) => {
    setBusy(action); setMsg('')
    try {
      const r = await fetch(`/api/site-stats/${action}`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      const j = (await r.json().catch(() => ({}))) as { error?: string; rows?: number }
      if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`)
      setMsg(action === 'clear' ? `Cleared ${j.rows ?? 0} rows.` : 'The nightly job ran.')
      setConfirm('')
      await load()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'That didn’t work.')
    } finally {
      setBusy('')
    }
  }
  const exportHref = (f: string, t: string) => `/api/site-stats/export?from=${encodeURIComponent(f)}&to=${encodeURIComponent(t)}`
  const held = s?.size.monthly.from ?? s?.size.daily.from ?? null

  if (err) return <div style={notice('red')} role="alert">Site stats: {err}</div>
  if (!s) return <div style={box}>Loading site stats…</div>
  const pct = s.size.capBytes ? Math.round((s.size.totalBytes / s.size.capBytes) * 100) : 0
  const c = s.collector
  return (
    <div style={{ marginBottom: 24 }}>
      {!c.env && <div style={notice('info')}>Collection is off on this server: <code>SITE_STATS=off</code> is set. It wins over the switch below.</div>}
      {c.env && !s.settings.collect && <div style={notice('info')}>Collection is switched off below. The beacon isn’t served and hits are dropped.</div>}
      {s.size.level === 'red' && <div style={notice('red')} role="alert"><b>Collection is paused: the stats tables have reached the size cap.</b> Export and clear a date range, or raise the cap, and it resumes within 10 minutes. The site itself is unaffected.</div>}
      {s.size.level === 'amber' && <div style={notice('amber')}><b>Over 90% of the size cap.</b> The nightly job is rolling up the oldest daily totals early.</div>}

      <section style={box} aria-labelledby="ss-size">
        <h3 id="ss-size" style={{ marginTop: 0 }}>Size</h3>
        <p><b>{mb(s.size.totalBytes)}</b> of {mb(s.size.capBytes)} ({pct}%). Daily totals: {s.size.daily.from ? `${s.size.daily.from} to ${s.size.daily.to}` : 'none yet'}. Monthly totals: {s.size.monthly.from ? `${s.size.monthly.from.slice(0, 7)} to ${s.size.monthly.to?.slice(0, 7)}` : 'none yet'}.</p>
        <table style={{ borderCollapse: 'collapse', width: '100%', maxWidth: 640 }}>
          <thead><tr><th style={{ textAlign: 'left' }}>Table</th><th style={{ textAlign: 'right' }}>Rows (about)</th><th style={{ textAlign: 'right' }}>On disk</th></tr></thead>
          <tbody>{s.size.tables.map((t) => <tr key={t.table}><td><code>{t.table}</code></td><td style={{ textAlign: 'right' }}>{t.rows.toLocaleString('en-GB')}</td><td style={{ textAlign: 'right' }}>{mb(t.bytes)}</td></tr>)}</tbody>
        </table>
        <p style={{ marginBottom: 0, opacity: 0.8 }}>
          This server since it started: {c.accepted.toLocaleString('en-GB')} hits accepted, {c.flushes.toLocaleString('en-GB')} batched writes, {c.dropped.toLocaleString('en-GB')} dropped{c.failures ? `, ${c.failures} failed writes (last: ${c.lastError})` : ''}. {c.buffered} waiting to be written.
        </p>
      </section>

      <section style={box} aria-labelledby="ss-export">
        <h3 id="ss-export" style={{ marginTop: 0 }}>Export as CSV</h3>
        <p>Pages, referrers, landings, devices, browsers, 404s and events for a date range, from the daily and monthly totals.</p>
        <div style={{ display: 'flex', gap: 12, alignItems: 'end', flexWrap: 'wrap' }}>
          <label>From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={input} /></label>
          <label>To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} style={input} /></label>
          <a href={exportHref(from, to)} style={btn} download>Download CSV</a>
        </div>
      </section>

      <section style={box} aria-labelledby="ss-clear">
        <h3 id="ss-clear" style={{ marginTop: 0 }}>Clear site stats</h3>
        <p>Clearing deletes site stats only (never content or other engagement data). It can’t be undone, so download the CSV first.</p>
        <fieldset style={{ border: 0, padding: 0, margin: '0 0 12px' }}>
          <legend style={{ marginBottom: 6 }}>What to clear</legend>
          <label style={{ marginRight: 16 }}><input type="radio" name="ss-scope" checked={scope === 'range'} onChange={() => setScope('range')} /> The date range above ({from} to {to})</label>
          <label><input type="radio" name="ss-scope" checked={scope === 'all'} onChange={() => setScope('all')} /> All site stats{held ? ` (everything since ${held})` : ''}</label>
        </fieldset>
        <label style={{ display: 'block', marginBottom: 12 }}><input type="checkbox" checked={itemStats} onChange={(e) => setItemStats(e.target.checked)} /> Also set item stats views and uses to zero for {scope === 'all' ? 'all days' : 'the same days'}</label>
        <p style={{ marginBottom: 6 }}><a href={scope === 'all' ? exportHref(held ?? '2000-01-01', today()) : exportHref(from, to)} download>Download the CSV for what will be cleared</a></p>
        <div style={{ display: 'flex', gap: 12, alignItems: 'end', flexWrap: 'wrap' }}>
          <label>Type <b>DELETE</b> to confirm <input value={confirm} onChange={(e) => setConfirm(e.target.value)} style={input} autoComplete="off" aria-describedby="ss-clear" /></label>
          <button type="button" style={{ ...btn, borderColor: 'var(--theme-error-500)' }} disabled={confirm !== 'DELETE' || !!busy}
            onClick={() => void post('clear', scope === 'all' ? { range: 'all', confirm, itemStats } : { from, to, confirm, itemStats })}>
            {busy === 'clear' ? 'Clearing…' : scope === 'all' ? 'Clear all site stats' : 'Clear this date range'}
          </button>
        </div>
      </section>

      <section style={box} aria-labelledby="ss-runs">
        <h3 id="ss-runs" style={{ marginTop: 0 }}>Nightly job and audit trail</h3>
        <p>Once a day, just after midnight (UTC), the job deletes yesterday’s visitor hashes and salt, rolls daily totals older than the retention period into monthly totals, deletes old monthly totals and checks the size cap.</p>
        <button type="button" style={btn} disabled={!!busy} onClick={() => void post('run', {})}>{busy === 'run' ? 'Running…' : 'Run it now'}</button>
        {msg && <p role="status">{msg}</p>}
        <table style={{ borderCollapse: 'collapse', width: '100%', marginTop: 12 }}>
          <thead><tr><th style={{ textAlign: 'left' }}>When (UTC)</th><th style={{ textAlign: 'left' }}>What</th><th style={{ textAlign: 'left' }}>Who</th><th style={{ textAlign: 'left' }}>Details</th></tr></thead>
          <tbody>{s.log.length ? s.log.map((l, i) => <tr key={i}><td>{l.at.slice(0, 16)}</td><td>{l.kind}</td><td>{l.who}</td><td>{l.detail}</td></tr>) : <tr><td colSpan={4}>Nothing yet.</td></tr>}</tbody>
        </table>
      </section>
    </div>
  )
}
