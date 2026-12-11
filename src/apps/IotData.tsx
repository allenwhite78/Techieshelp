'use client'
import Link from '../components/Link'
import { Check, Field, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, ENGINES, FORMATS, PROTOS, advice, byBatch, byProtocol, calc, fmtBps, fmtBytes, payloadBytes, readingBytes, storage, type Engine, type Format, type Inputs, type Proto } from './IotData.logic'

const TOOL = 'iot-data-volume'
const PARTS = [
  { k: 'payload', label: 'Payload', c: 'var(--lime)' },
  { k: 'protocol', label: 'Protocol headers', c: 'var(--violet)' },
  { k: 'security', label: 'TLS / DTLS', c: 'var(--cyan)' },
  { k: 'transport', label: 'IP / TCP / UDP', c: 'var(--amber)' },
  { k: 'acks', label: 'ACKs', c: 'var(--rose)' },
] as const
const fmtInt = (s: number) => (s >= 86400 ? `${+(s / 86400).toFixed(1)} days` : s >= 3600 ? `${+(s / 3600).toFixed(1)} h` : s >= 60 ? `${+(s / 60).toFixed(1)} min` : `${s} s`)

function tcpBatchNote(s: Inputs) {
  if (s.proto !== 'mqtt-tls' && s.proto !== 'mqtt-tcp') return null
  return <p className="muted" style={{ fontSize: 14 }}>Once messages are further apart than the {s.keepalive}-second keep-alive, the client sends pings in between, so bigger batches can use more data. Raise the keep-alive to match the send interval.</p>
}

export default function IotData({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const r = calc(s)
  const st = storage(s)
  const tips = advice(s)
  const tcp = s.proto === 'mqtt-tls' || s.proto === 'mqtt-tcp'
  const num = (k: keyof Inputs, label: string, hint?: React.ReactNode, step: number | string = 'any', min = 0) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={min} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(min, Number(e.target.value) || 0) } as Partial<Inputs>)} />}</Field>
  )
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <h3>Fleet and readings</h3>
      <div className="tool-grid">
        {num('devices', 'Devices', undefined, 1)}
        {num('interval', 'Reading every (seconds)', fmtInt(s.interval), 1, 1)}
        {num('fields', 'Values per reading', 'e.g. temperature, humidity, battery, RSSI', 1)}
        {num('batch', 'Readings per message', s.batch > 1 ? `A message every ${fmtInt(s.interval * s.batch)}` : 'Send each reading on its own', 1, 1)}
        <Field label="Payload format" hint={`${readingBytes(s)} bytes a reading, ${payloadBytes(s)} bytes a message`}>{(id) => <select id={id} value={s.format} onChange={(e) => set({ format: e.target.value as Format })}>{FORMATS.map((f) => <option key={f.k} value={f.k}>{f.label}</option>)}</select>}</Field>
        {s.format === 'custom' && num('custom', 'Bytes per reading', undefined, 1)}
      </div>
      <h3>Connection</h3>
      <div className="tool-grid">
        <Field label="Protocol">{(id) => <select id={id} value={s.proto} onChange={(e) => set({ proto: e.target.value as Proto })}>{PROTOS.map((p) => <option key={p.k} value={p.k}>{p.label}</option>)}</select>}</Field>
        {(tcp || s.proto === 'coap-dtls') && <Field label={tcp ? 'QoS' : 'Message type'}>{(id) => <select id={id} value={s.qos} onChange={(e) => set({ qos: Number(e.target.value) })}><option value={0}>{tcp ? 'QoS 0 (at most once)' : 'Non-confirmable'}</option><option value={1}>{tcp ? 'QoS 1 (at least once)' : 'Confirmable (ACKed)'}</option></select>}</Field>}
        {tcp && num('topic', 'Topic length (characters)', 'e.g. contoso/site-12/sensor-0042/telemetry is 37', 1)}
        {tcp && num('keepalive', 'Keep-alive (seconds)', 'Pings are only sent when the link is idle this long', 1)}
        {s.proto !== 'lorawan' && num('reconnects', 'Reconnects per device per day', 'Sleepy or cellular devices often reconnect each time they wake', 1)}
      </div>
      {s.proto !== 'lorawan' && <div className="tool-grid">
        <Check label="IPv6" checked={s.ipv6} onChange={(v) => set({ ipv6: v })} />
        {s.proto !== 'mqtt-tcp' && <Check label="Client certificates (mutual TLS)" hint="Adds the device certificate to each handshake" checked={s.mtls} onChange={(v) => set({ mtls: v })} />}
      </div>}

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Per device a month</span><span className="stat-value mono">{fmtBytes(r.deviceMonth)}</span></div>
        <div className="stat"><span className="stat-label">Fleet a month</span><span className="stat-value mono">{fmtBytes(r.fleetMonth)}</span></div>
        <div className="stat"><span className="stat-label">Average fleet bandwidth</span><span className="stat-value mono">{fmtBps(r.fleetBps)}</span></div>
        <div className="stat"><span className="stat-label">Useful data</span><span className={`stat-value mono${r.efficiency < 0.3 ? ' bad' : ''}`}>{(r.efficiency * 100).toFixed(0)}%</span></div>
      </div>

      <h3>One message: {r.m.total} bytes</h3>
      <div className="vram-bar" role="img" aria-label="Bytes per message by layer">
        {PARTS.map((p) => <span key={p.k} style={{ width: `${(r.m[p.k] / r.m.total) * 100}%`, background: p.c }} title={`${p.label}: ${r.m[p.k]} B`} />)}
      </div>
      <p className="vram-legend">{PARTS.filter((p) => r.m[p.k] > 0).map((p) => <span key={p.k} style={{ display: 'contents' }}><span style={{ background: p.c }} />{p.label} {r.m[p.k]} B </span>)}</p>
      <p className="muted" style={{ fontSize: 14 }}>
        {Math.round(r.msgsDay).toLocaleString('en-GB')} messages per device a day; {fmtBytes(r.deviceDay)} a day including{' '}
        {r.shares.ping > 0 ? `${Math.round(r.shares.ping * 100)}% keep-alives and ` : ''}{Math.round(r.shares.reconnect * 100)}% reconnects. Fleet: {Math.round(r.msgsMonthFleet).toLocaleString('en-GB')} messages a month.
        {s.proto !== 'lorawan' && <> Billing meters: {r.azureUnits} × 4 KB Azure IoT Hub message{r.azureUnits > 1 ? 's' : ''} and {r.awsUnits} × 5 KB AWS IoT Core message{r.awsUnits > 1 ? 's' : ''} per message.</>}
      </p>
      {tips.length > 0 && <ul className="vram-warn">{tips.map((t, i) => <li key={i}>{t}</li>)}</ul>}

      <h3>Same fleet, other protocols</h3>
      <div className="table-wrap"><table className="result compact">
        <thead><tr><th>Protocol</th><th>Bytes a message</th><th>Per device a month</th><th>Fleet a month</th><th>Useful</th></tr></thead>
        <tbody>{byProtocol(s).map((p) => <tr key={p.k} className={p.k === s.proto ? 'on' : undefined}><td><button type="button" className="linkish" onClick={() => set({ proto: p.k })}>{p.label}</button></td><td className="mono">{p.r.m.total}</td><td className="mono">{fmtBytes(p.r.deviceMonth)}</td><td className="mono">{fmtBytes(p.r.fleetMonth)}</td><td className="mono">{(p.r.efficiency * 100).toFixed(0)}%</td></tr>)}</tbody>
      </table></div>

      <h3>Effect of batching</h3>
      <div className="table-wrap"><table className="result compact">
        <thead><tr><th>Readings a message</th><th>Message every</th><th>Keep-alive pings a day</th><th>Per device a month</th><th>Useful</th></tr></thead>
        <tbody>{byBatch(s).map(({ b, r: x }) => <tr key={b} className={b === s.batch ? 'on' : undefined}><td><button type="button" className="linkish" onClick={() => set({ batch: b })}>{b}</button></td><td>{fmtInt(s.interval * b)}</td><td className="mono">{Math.round(x.pingsDay).toLocaleString('en-GB')}</td><td className="mono">{fmtBytes(x.deviceMonth)}</td><td className="mono">{(x.efficiency * 100).toFixed(0)}%</td></tr>)}</tbody>
      </table></div>
      {tcpBatchNote(s)}

      <h3>Storage</h3>
      <div className="tool-grid">
        <Field label="Stored in" hint={st.engine.note}>{(id) => <select id={id} value={s.engine} onChange={(e) => set({ engine: e.target.value as Engine })}>{ENGINES.map((e) => <option key={e.k} value={e.k}>{e.label}</option>)}</select>}</Field>
        {num('rawDays', 'Keep raw readings (days)', undefined, 1)}
        {num('minDays', '1-minute roll-ups (days)', s.interval >= 60 ? 'Not needed: raw is already a minute or slower' : 'Min, max, mean and count per minute', 1)}
        {num('hourDays', 'Hourly roll-ups (days)', `${(s.hourDays / 365).toFixed(1)} years`, 1)}
      </div>
      <div className="stat-row">
        <div className="stat"><span className="stat-label">Raw ({s.rawDays} days)</span><span className="stat-value mono">{fmtBytes(st.raw)}</span></div>
        {st.mins > 0 && <div className="stat"><span className="stat-label">Minute roll-ups</span><span className="stat-value mono">{fmtBytes(st.mins)}</span></div>}
        <div className="stat"><span className="stat-label">Hourly roll-ups</span><span className="stat-value mono">{fmtBytes(st.hours)}</span></div>
        <div className="stat"><span className="stat-label">Total once steady</span><span className="stat-value mono">{fmtBytes(st.total)}</span></div>
      </div>
      <p className="muted" style={{ fontSize: 14 }}>{Math.round(st.readingsDay).toLocaleString('en-GB')} readings a day at about {st.perReading} bytes each stored. Keeping everything raw for {Math.max(s.rawDays, s.minDays, s.hourDays)} days instead would take {fmtBytes(st.withoutRollups)}.</p>

      <p className="note">Assumptions: TLS 1.3 records (22 bytes), TCP/IP with timestamp options (52 bytes IPv4, 72 IPv6), one TCP ACK per segment, a full handshake of about 5 KB with the server certificate chain on each reconnect (session resumption is smaller), DTLS 1.2 with AES-CCM-8, and a 13-byte LoRaWAN frame. Real figures vary with Nagle, delayed ACKs, TCP options and certificate sizes. Mobile operators may round each session up, so measure a device on a real SIM. For LoRaWAN airtime see the <Link href="/apps/lorawan-airtime">airtime calculator</Link>, for battery life the <Link href="/apps/iot-battery-calculator">battery calculator</Link>, and for topic layout the <Link href="/apps/mqtt-topic-designer">MQTT topic designer</Link>.</p>
    </div>
  )
}
