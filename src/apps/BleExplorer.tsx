'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from '../components/Link'
import { Field, ToolBar, type ToolProps } from './kit'
import { OPTIONAL_SERVICES, decode, display, encodeWrite, errorHelp, hex, nameOf, parseUuid, propList, supportMessage, type Props } from './BleExplorer.logic'

const TOOL = 'ble-explorer'

// Minimal Web Bluetooth types (not in TypeScript’s DOM library).
interface Char extends EventTarget { uuid: string; properties: Props; value?: DataView; readValue(): Promise<DataView>; writeValueWithResponse(v: BufferSource): Promise<void>; writeValueWithoutResponse(v: BufferSource): Promise<void>; startNotifications(): Promise<Char>; stopNotifications(): Promise<Char> }
interface Service { uuid: string; getCharacteristics(): Promise<Char[]> }
interface Gatt { connected: boolean; connect(): Promise<Gatt>; disconnect(): void; getPrimaryServices(): Promise<Service[]> }
interface Device extends EventTarget { id: string; name?: string; gatt?: Gatt }
interface BluetoothLike { requestDevice(o: { acceptAllDevices?: boolean; filters?: unknown[]; optionalServices?: (string | number)[] }): Promise<Device> }

type CharView = { key: string; uuid: string; props: Props; value: number[] | null; notifying: boolean; log: { t: number; v: number[] }[] }
type ServiceView = { uuid: string; chars: CharView[] }

const u = (n: number) => `0000${n.toString(16).padStart(4, '0')}-0000-1000-8000-00805f9b34fb`
const enc = (s: string) => Array.from(new TextEncoder().encode(s))
const SAMPLE: { name: string; services: ServiceView[] } = {
  name: 'Contoso Env Sensor (sample)',
  services: [
    { uuid: u(0x180a), chars: [
      { key: 's1', uuid: u(0x2a29), props: { read: true }, value: enc('Contoso'), notifying: false, log: [] },
      { key: 's2', uuid: u(0x2a24), props: { read: true }, value: enc('ENV-200'), notifying: false, log: [] },
      { key: 's3', uuid: u(0x2a26), props: { read: true }, value: enc('1.4.2'), notifying: false, log: [] },
    ] },
    { uuid: u(0x180f), chars: [{ key: 's4', uuid: u(0x2a19), props: { read: true, notify: true }, value: [87], notifying: false, log: [] }] },
    { uuid: u(0x181a), chars: [
      { key: 's5', uuid: u(0x2a6e), props: { read: true, notify: true }, value: [0x5c, 0x08], notifying: true, log: [{ t: Date.now() - 2000, v: [0x5a, 0x08] }, { t: Date.now() - 1000, v: [0x5c, 0x08] }] },
      { key: 's6', uuid: u(0x2a6f), props: { read: true, notify: true }, value: [0xd4, 0x12], notifying: false, log: [] },
    ] },
    { uuid: '6e400001-b5a3-f393-e0a9-e50e24dcca9e', chars: [
      { key: 's7', uuid: '6e400002-b5a3-f393-e0a9-e50e24dcca9e', props: { write: true, writeWithoutResponse: true }, value: null, notifying: false, log: [] },
      { key: 's8', uuid: '6e400003-b5a3-f393-e0a9-e50e24dcca9e', props: { notify: true }, value: enc('ok\n'), notifying: false, log: [] },
    ] },
  ],
}

export default function BleExplorer(_: ToolProps) {
  const [support, setSupport] = useState<string | null>('Checking browser support…')
  const [device, setDevice] = useState<{ name: string; id: string } | null>(null)
  const [services, setServices] = useState<ServiceView[]>([])
  const [demo, setDemo] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [namePrefix, setNamePrefix] = useState('')
  const [extra, setExtra] = useState('')
  const [writeText, setWriteText] = useState<Record<string, string>>({})
  const [writeAs, setWriteAs] = useState<Record<string, 'hex' | 'text' | 'uint8' | 'uint16'>>({})
  const devRef = useRef<Device | null>(null)
  const chars = useRef(new Map<string, Char>())
  const listening = useRef(new Set<string>())

  useEffect(() => { setSupport(supportMessage(navigator as unknown as { bluetooth?: unknown }, window.isSecureContext)) }, [])

  const updateChar = useCallback((key: string, f: (c: CharView) => CharView) => setServices((ss) => ss.map((s) => ({ ...s, chars: s.chars.map((c) => (c.key === key ? f(c) : c)) }))), [])

  const fail = (e: unknown) => setError(errorHelp((e as Error).message || String(e)))

  const onDisconnected = useCallback(() => {
    setBusy('')
    setServices((ss) => ss.map((s) => ({ ...s, chars: s.chars.map((c) => ({ ...c, notifying: false })) })))
    setError('The device disconnected. Press Reconnect, or move it closer and wake it up.')
  }, [])

  const discover = async (d: Device) => {
    const gatt = await d.gatt!.connect()
    const svcs = await gatt.getPrimaryServices()
    const views: ServiceView[] = []
    chars.current.clear()
    listening.current.clear()
    for (const s of svcs) {
      let cs: Char[] = []
      try { cs = await s.getCharacteristics() } catch { /* some services expose none */ }
      views.push({ uuid: s.uuid, chars: cs.map((c, i) => { const key = `${s.uuid}/${c.uuid}/${i}`; chars.current.set(key, c); return { key, uuid: c.uuid, props: c.properties, value: null, notifying: false, log: [] } }) })
    }
    setServices(views)
  }

  const connect = async () => {
    setError(''); setDemo(false)
    const bt = (navigator as unknown as { bluetooth?: BluetoothLike }).bluetooth
    if (!bt) return
    const extras = extra.split(/[\s,]+/).filter(Boolean).map(parseUuid)
    if (extras.some((x) => x === null)) { setError('Extra services must be 16-bit (0x180F) or 128-bit UUIDs.'); return }
    try {
      setBusy('Choose a device…')
      const opts = namePrefix.trim() ? { filters: [{ namePrefix: namePrefix.trim() }], optionalServices: [...OPTIONAL_SERVICES, ...(extras as (string | number)[])] } : { acceptAllDevices: true, optionalServices: [...OPTIONAL_SERVICES, ...(extras as (string | number)[])] }
      const d = await bt.requestDevice(opts)
      devRef.current?.removeEventListener('gattserverdisconnected', onDisconnected)
      devRef.current = d
      d.addEventListener('gattserverdisconnected', onDisconnected)
      setDevice({ name: d.name || 'Unnamed device', id: d.id })
      setBusy('Connecting and discovering services…')
      await discover(d)
    } catch (e) { fail(e) } finally { setBusy('') }
  }

  const reconnect = async () => { if (!devRef.current) return; setError(''); setBusy('Reconnecting…'); try { await discover(devRef.current) } catch (e) { fail(e) } finally { setBusy('') } }
  const disconnect = () => { devRef.current?.gatt?.disconnect(); setServices([]); setDevice(null); setDemo(false); setError('') }

  const read = async (c: CharView) => {
    if (demo) return
    try { const v = await chars.current.get(c.key)!.readValue(); updateChar(c.key, (x) => ({ ...x, value: Array.from(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) })) } catch (e) { fail(e) }
  }
  const toggleNotify = async (c: CharView) => {
    if (demo) { updateChar(c.key, (x) => ({ ...x, notifying: !x.notifying })); return }
    const ch = chars.current.get(c.key)!
    try {
      if (c.notifying) { await ch.stopNotifications(); updateChar(c.key, (x) => ({ ...x, notifying: false })); return }
      if (!listening.current.has(c.key)) { listening.current.add(c.key); ch.addEventListener('characteristicvaluechanged', (ev) => {
        const v = (ev.target as Char).value!
        const bytes = Array.from(new Uint8Array(v.buffer, v.byteOffset, v.byteLength))
        updateChar(c.key, (x) => ({ ...x, value: bytes, log: [...x.log, { t: Date.now(), v: bytes }].slice(-200) }))
      }) }
      await ch.startNotifications()
      updateChar(c.key, (x) => ({ ...x, notifying: true }))
    } catch (e) { fail(e) }
  }
  const write = async (c: CharView, withResponse: boolean) => {
    const r = encodeWrite(writeText[c.key] ?? '', writeAs[c.key] ?? 'hex')
    if (!r.bytes) { setError(r.error ?? 'Couldn’t encode that'); return }
    setError('')
    if (demo) { updateChar(c.key, (x) => ({ ...x, log: [...x.log, { t: Date.now(), v: Array.from(r.bytes!) }] })); return }
    const ch = chars.current.get(c.key)!
    try { await (withResponse ? ch.writeValueWithResponse(r.bytes) : ch.writeValueWithoutResponse(r.bytes)); updateChar(c.key, (x) => ({ ...x, log: [...x.log, { t: Date.now(), v: Array.from(r.bytes!) }].slice(-200) })) } catch (e) { fail(e) }
  }

  useEffect(() => () => { devRef.current?.gatt?.disconnect() }, [])

  const exportJson = () => JSON.stringify({ device: device?.name, services: services.map((s) => ({ uuid: s.uuid, name: nameOf(s.uuid, 'service'), characteristics: s.chars.map((c) => ({ uuid: c.uuid, name: nameOf(c.uuid, 'char'), properties: propList(c.props), value: c.value ? hex(new Uint8Array(c.value)) : null })) })) }, null, 2)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setDemo(true); setDevice({ name: SAMPLE.name, id: 'sample' }); setServices(SAMPLE.services); setError('') }} />
      {support && !demo ? <p className="st-support" role="status">{support} You can still press Load sample to explore a recorded device.</p> : null}
      {!support && (
        <div className="tool-grid st-grid">
          <Field label="Only show devices whose name starts with" hint="Optional. Leave blank to see every nearby device.">{(id) => <input id={id} value={namePrefix} placeholder="ESP32" onChange={(e) => setNamePrefix(e.target.value)} />}</Field>
          <Field label="Extra services (UUIDs)" hint="Browsers only allow services listed before connecting. Common ones are included.">{(id) => <input id={id} className="mono" value={extra} placeholder="0xFFF0, 12345678-…" onChange={(e) => setExtra(e.target.value)} />}</Field>
          <div className="field"><span className="field-label">Device</span>
            <div className="btn-row">
              {!device || demo ? <button type="button" className="btn" disabled={!!busy} onClick={connect}>Scan and connect…</button> : <>
                <button type="button" className="btn ghost" onClick={disconnect}>Disconnect</button>
                <button type="button" className="btn ghost" disabled={!!busy} onClick={reconnect}>Reconnect</button>
              </>}
            </div>
          </div>
        </div>
      )}
      {busy && <p className="note" role="status">{busy}</p>}
      {error && <p className="st-error" role="alert">{error}</p>}

      {device && (
        <>
          <h3>{device.name}{demo ? '' : ` · ${services.length} service${services.length === 1 ? '' : 's'}`}</h3>
          {demo && <p className="note">Sample data: a recorded environmental sensor. Reads and writes here don’t touch a real device.</p>}
          <div className="ble-tree">
            {services.map((s) => (
              <details key={s.uuid} open className="ble-svc">
                <summary><strong>{nameOf(s.uuid, 'service') ?? 'Unknown service'}</strong> <span className="mono muted">{display(s.uuid)}</span></summary>
                {s.chars.map((c) => {
                  const dec = c.value ? decode(c.uuid, new Uint8Array(c.value)) : []
                  return (
                    <div key={c.key} className="ble-char">
                      <div className="ble-head">
                        <span><strong>{nameOf(c.uuid, 'char') ?? 'Characteristic'}</strong> <span className="mono muted">{display(c.uuid)}</span></span>
                        <span className="ble-props">{propList(c.props).map((p) => <span key={p} className="mf-pill">{p}</span>)}</span>
                      </div>
                      <div className="btn-row">
                        {c.props.read && <button type="button" className="btn ghost sm" onClick={() => void read(c)}>Read</button>}
                        {(c.props.notify || c.props.indicate) && <button type="button" className="btn ghost sm" onClick={() => void toggleNotify(c)}>{c.notifying ? 'Stop notifications' : 'Subscribe'}</button>}
                      </div>
                      {c.value && (
                        <div className="ble-val">
                          <span className="mono">{hex(new Uint8Array(c.value)) || '(empty)'}</span>
                          {dec.map((d) => <span key={d.label} className="ble-dec">{d.label}: <strong>{d.value}</strong></span>)}
                        </div>
                      )}
                      {(c.props.write || c.props.writeWithoutResponse) && (
                        <div className="ble-write">
                          <input aria-label="Value to write" className="mono" value={writeText[c.key] ?? ''} placeholder={(writeAs[c.key] ?? 'hex') === 'hex' ? '01 FF' : ''} onChange={(e) => setWriteText({ ...writeText, [c.key]: e.target.value })} />
                          <select aria-label="Write as" value={writeAs[c.key] ?? 'hex'} onChange={(e) => setWriteAs({ ...writeAs, [c.key]: e.target.value as 'hex' })}><option value="hex">Hex</option><option value="text">Text</option><option value="uint8">uint8</option><option value="uint16">uint16 LE</option></select>
                          {c.props.write && <button type="button" className="btn sm" onClick={() => void write(c, true)}>Write</button>}
                          {c.props.writeWithoutResponse && <button type="button" className="btn ghost sm" onClick={() => void write(c, false)}>Write without response</button>}
                        </div>
                      )}
                      {c.log.length > 0 && (
                        <details className="ble-log"><summary>{c.log.length} value{c.log.length === 1 ? '' : 's'} logged</summary>
                          <pre className="mono">{c.log.slice(-50).map((l) => `${new Date(l.t).toLocaleTimeString()}  ${hex(new Uint8Array(l.v))}${decode(c.uuid, new Uint8Array(l.v))[0] ? `  ${decode(c.uuid, new Uint8Array(l.v))[0].value}` : ''}`).join('\n')}</pre>
                        </details>
                      )}
                    </div>
                  )
                })}
              </details>
            ))}
          </div>
          <div className="btn-row">
            <button type="button" className="btn ghost sm" onClick={() => { const blob = new Blob([exportJson()], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ble-gatt-profile.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }}>Export GATT profile (JSON)</button>
          </div>
        </>
      )}
      <p className="note">Runs in your browser with the Web Bluetooth API. The browser asks you to choose a device every time; the page can only use the device and services you allow, and only while it’s open. Nothing is written to a device unless you press Write. Some services, such as keyboards and mice (HID), are blocked by browsers for security.</p>
      <p className="note">Related: talk to boards over USB with the <Link href="/apps/web-serial-terminal">Web Serial terminal</Link>, check range with the <Link href="/apps/rf-link-budget">RF link budget calculator</Link>, and pick a protocol with the <Link href="/apps/iot-protocol-selector">IoT protocol selector</Link>.</p>
    </div>
  )
}
