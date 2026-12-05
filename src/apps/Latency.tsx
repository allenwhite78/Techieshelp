'use client'
import { Field, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, ROUTES, calc, check, duration, mbps, type Inputs } from './Latency.logic'

const TOOL = 'latency-throughput-calculator'
const WHY = {
  link: 'A single stream can fill the link: the window covers the bandwidth-delay product and loss is low.',
  window: 'The TCP window is too small for this round-trip time. The sender has to wait for acknowledgements before sending more, so the link sits idle.',
  loss: 'Packet loss is the limit: each loss halves the congestion window, and on a long path it takes many round trips to grow back.',
}

export default function Latency({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS as Inputs, query)
  const i: Inputs = { ...s, rttMode: s.rttMode === 'measured' ? 'measured' : 'distance' }
  const issues = check(i)
  const err = (f: keyof Inputs) => issues.find((x) => x.field === f)?.msg ?? null
  const r = calc(i)
  const num = (k: keyof Inputs, label: string, hint?: string) => (
    <Field label={label} hint={hint} error={err(k)}>
      {(id) => <input id={id} className="mono" inputMode="decimal" value={String(s[k])} aria-invalid={!!err(k)} onChange={(e) => set({ [k]: Number(e.target.value) || 0 } as never)} />}
    </Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} share />
      <Segmented label="Round-trip time" value={i.rttMode} onChange={(v) => set({ rttMode: v })} options={[{ value: 'distance', label: 'Estimate from distance' }, { value: 'measured', label: 'I measured it (ping)' }]} />
      {i.rttMode === 'distance' && (
        <div className="field" style={{ marginTop: 10 }}>
          <span className="field-label">Common routes</span>
          <div className="pill-row">{ROUTES.map((x) => <button key={x.label} type="button" className={`pill ${s.distanceKm === x.km ? 'on' : ''}`} onClick={() => set({ distanceKm: x.km })}>{x.label}</button>)}</div>
        </div>
      )}
      <div className="tool-grid" style={{ marginTop: 10 }}>
        {i.rttMode === 'distance' ? (
          <>
            {num('distanceKm', 'Distance (km, straight line)')}
            {num('routeFactor', 'Route factor', 'Fibre rarely runs straight: 1.2 to 1.5 is typical')}
          </>
        ) : num('rttMs', 'Round-trip time (ms)', 'From ping or a TCP handshake')}
        {num('linkMbps', 'Link speed (Mbps)')}
        {num('windowKB', 'TCP window (KB)', '64 without window scaling; modern OSes auto-tune to several MB')}
        {num('lossPct', 'Packet loss (%)', '0.01% is a good WAN; 1% is poor')}
        {num('mss', 'MSS (bytes)', '1460 on a normal 1500-byte MTU')}
        {num('transferGB', 'Data to transfer (GB)')}
      </div>

      {issues.length === 0 && (
        <>
          <div className="stat-row" aria-live="polite">
            <div className="stat"><span className="stat-label">Round trip</span><span className="stat-value mono">{r.rtt.toFixed(1)} ms</span></div>
            <div className="stat"><span className="stat-label">One TCP stream</span><span className="stat-value mono">{mbps(r.perStream)}</span></div>
            <div className="stat"><span className="stat-label">Link used</span><span className="stat-value mono">{r.utilisationPct.toFixed(r.utilisationPct < 10 ? 1 : 0)}%</span></div>
            <div className="stat"><span className="stat-label">Streams to fill it</span><span className="stat-value mono">{r.streams}</span></div>
          </div>
          <p className={`status ${r.limitedBy === 'link' ? 'good' : 'bad'}`}>Limited by the {r.limitedBy}. {WHY[r.limitedBy]}</p>
          <div className="table-wrap">
            <table className="result">
              <thead><tr><th>Limit</th><th>Throughput</th><th>What sets it</th></tr></thead>
              <tbody>
                <tr className={r.limitedBy === 'link' ? 'bad' : ''}><td>Link</td><td className="mono">{mbps(s.linkMbps)}</td><td>The circuit you pay for</td></tr>
                <tr className={r.limitedBy === 'window' ? 'bad' : ''}><td>TCP window</td><td className="mono">{mbps(r.win)}</td><td>Window ÷ RTT. To fill the link you need a window of at least <span className="mono">{r.windowNeededKB >= 1024 ? `${(r.windowNeededKB / 1024).toFixed(1)} MB` : `${r.windowNeededKB.toFixed(0)} KB`}</span> (the bandwidth-delay product).</td></tr>
                <tr className={r.limitedBy === 'loss' ? 'bad' : ''}><td>Packet loss</td><td className="mono">{mbps(r.loss)}</td><td>Mathis formula: MSS ÷ RTT × 1.22 ÷ √loss</td></tr>
              </tbody>
            </table>
          </div>
          <dl className="kv">
            <dt>{s.transferGB} GB with one stream</dt><dd className="mono">{duration(r.singleStreamSeconds)}</dd>
            <dt>{s.transferGB} GB at full link speed</dt><dd className="mono">{duration(r.fullLinkSeconds)}</dd>
          </dl>
          <p className="note">To go faster over distance: use parallel streams (robocopy /MT, AzCopy, aws s3 cp, rclone --transfers), make sure window scaling is on, or use a WAN-optimised protocol. Estimates use classic Reno-style TCP behaviour; BBR copes with loss better. Light travels about 200 km per millisecond in fibre.</p>
        </>
      )}
    </div>
  )
}
