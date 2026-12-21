'use client'
import Link from '../components/Link'
import { Check, Field, SourceLinks, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, LAST_CHECKED, SOURCES, advice, byFleet, compare, usd, type Inputs } from './IotCost.logic'

const TOOL = 'iot-platform-cost'

export default function IotCost({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const c = compare(s)
  const tips = advice(s)
  const num = (k: keyof Inputs, label: string, hint?: React.ReactNode, step: number | string = 'any', max?: number) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} max={max} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Math.min(max ?? Infinity, Number(e.target.value) || 0)) } as Partial<Inputs>)} />}</Field>
  )
  const cheaper = c.a.best && c.a.best.monthly < c.w.total ? 'azure' : 'aws'
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <h3>Your fleet</h3>
      <div className="tool-grid">
        {num('devices', 'Devices', undefined, 1)}
        {num('d2c', 'Messages per device a day (device to cloud)', `One every ${s.d2c ? (1440 / s.d2c).toFixed(s.d2c > 1440 ? 2 : 0) : '–'} minutes`, 1)}
        {num('sizeKb', 'Average message size (KB)', undefined, 0.1)}
        {num('c2d', 'Commands per device a day (cloud to device)', undefined, 1)}
        {num('twin', 'Twin or shadow operations per device a day', 'Reads and updates of device state', 1)}
        {num('minutes', 'Minutes connected per device a day', '1,440 = always connected', 1, 1440)}
      </div>
      <details className="mb-small">
        <summary>AWS rules and prices; Azure prices (list examples, last checked {LAST_CHECKED})</summary>
        <div className="tool-grid">
          {num('rules', 'Messages processed by AWS rules (%)', undefined, 5, 100)}
          {num('actions', 'Actions per rule (AWS)', 'e.g. write to S3 and Timestream = 2', 1)}
          {num('awsConn', 'AWS connectivity ($ per million minutes)')}
          {num('awsMsg', 'AWS messaging ($ per million, 5 KB blocks)', '20% less after 1 billion a month, 30% less after 5 billion')}
          {num('awsShadow', 'AWS shadow and registry ($ per million, 1 KB blocks)')}
          {num('awsRule', 'AWS rules triggered ($ per million)')}
          {num('awsAction', 'AWS rule actions ($ per million)')}
          {num('azB1', 'Azure IoT Hub B1 ($ per unit a month)', 'B2 and B3 scale from this')}
          {num('azS1', 'Azure IoT Hub S1 ($ per unit a month)', 'S2 and S3 scale from this')}
        </div>
        <Check label="Use AWS IoT Basic Ingest for messages going straight to rules" hint="No messaging charge; rules charges still apply" checked={s.basicIngest} onChange={(v) => set({ basicIngest: v })} />
      </details>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Azure IoT Hub a month</span><span className="stat-value mono" style={cheaper === 'azure' ? { color: 'var(--lime)' } : undefined}>{c.a.best ? usd(c.a.best.monthly) : 'Doesn’t fit'}</span><span className="muted mono" style={{ fontSize: 12 }}>{c.a.best ? `${c.a.best.units} × ${c.a.best.label}` : ''}</span></div>
        <div className="stat"><span className="stat-label">AWS IoT Core a month</span><span className="stat-value mono" style={cheaper === 'aws' ? { color: 'var(--lime)' } : undefined}>{usd(c.w.total)}</span><span className="muted mono" style={{ fontSize: 12 }}>pay per use</span></div>
        <div className="stat"><span className="stat-label">Per device a month</span><span className="stat-value mono">{usd(c.perDeviceAzure)} / {usd(c.perDeviceAws)}</span><span className="muted mono" style={{ fontSize: 12 }}>Azure / AWS</span></div>
      </div>
      {tips.length > 0 && <ul className="vram-warn">{tips.map((t, i) => <li key={i}>{t}</li>)}</ul>}

      <h3>Azure IoT Hub tiers</h3>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Azure IoT Hub tiers"><table className="result compact">
        <thead><tr><th>Tier</th><th>Messages a day used</th><th>Units</th><th>Monthly</th><th>Why not</th></tr></thead>
        <tbody>{c.a.rows.map((r) => <tr key={r.key} className={c.a.best?.key === r.key ? 'on' : undefined}><td>{r.label}</td><td className="mono">{Math.round(r.perDayUsed).toLocaleString('en-GB')}{r.key === 'F1' ? ' (0.5 KB blocks)' : ''}</td><td className="mono">{r.units}</td><td className="mono">{r.ok ? usd(r.monthly) : '–'}</td><td className="muted">{r.why}</td></tr>)}</tbody>
      </table></div>

      <h3>AWS IoT Core breakdown</h3>
      <div className="table-wrap"><table className="result compact">
        <tbody>
          <tr><td>Connectivity</td><td className="mono">{usd(c.w.conn)}</td></tr>
          <tr><td>Messaging ({Math.round(c.w.msgsMonth).toLocaleString('en-GB')} billed messages)</td><td className="mono">{usd(c.w.messaging)}</td></tr>
          <tr><td>Device shadow and registry</td><td className="mono">{usd(c.w.shadow)}</td></tr>
          <tr><td>Rules engine</td><td className="mono">{usd(c.w.rules)}</td></tr>
        </tbody>
      </table></div>

      <h3>As the fleet grows</h3>
      <div className="table-wrap"><table className="result compact">
        <thead><tr><th>Devices</th><th>Azure IoT Hub</th><th>Tier</th><th>AWS IoT Core</th></tr></thead>
        <tbody>{byFleet(s).map((r) => <tr key={r.devices}><td className="mono">{r.devices.toLocaleString('en-GB')}</td><td className="mono">{usd(r.azure)}</td><td className="mono">{r.tier}</td><td className="mono">{usd(r.aws)}</td></tr>)}</tbody>
      </table></div>
      <p className="note">IoT Hub is priced per unit with a daily message quota (paid tiers count messages in 4 KB blocks, and twin operations and commands count too); IoT Core is pay-per-use, with messages in 5 KB blocks. AWS accounts opened since 15 July 2025 get sign-up credits instead of a monthly free allowance, so none is included. Prices are list examples in US dollars for a typical US or EU region, last checked {LAST_CHECKED}; check your region and agreement. Neither includes downstream storage, analytics or data transfer. To size the traffic itself, use the <Link href="/apps/iot-data-volume">sensor data volume calculator</Link>.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
