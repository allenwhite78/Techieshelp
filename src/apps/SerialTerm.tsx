'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from '../components/Link'
import { Check, Field, Segmented, ToolBar, type ToolProps } from './kit'
import { BAUDS, ENDINGS, LineAssembler, SAMPLE_LOG, encodeInput, formatLog, hexDump, hints, supportMessage, ts, type Ending, type Line } from './SerialTerm.logic'

const TOOL = 'web-serial-terminal'
const MAX_LINES = 5000
const MAX_BYTES = 65536

// Minimal Web Serial types (not yet in TypeScript’s DOM library).
type SerialOptions = { baudRate: number; dataBits?: 7 | 8; stopBits?: 1 | 2; parity?: 'none' | 'even' | 'odd'; flowControl?: 'none' | 'hardware'; bufferSize?: number }
type SerialPortInfo = { usbVendorId?: number; usbProductId?: number }
interface SerialPortLike extends EventTarget {
  readable: ReadableStream<Uint8Array> | null; writable: WritableStream<Uint8Array> | null
  open(o: SerialOptions): Promise<void>; close(): Promise<void>
  setSignals(s: { dataTerminalReady?: boolean; requestToSend?: boolean; break?: boolean }): Promise<void>
  getInfo(): SerialPortInfo
}
interface SerialLike extends EventTarget { requestPort(o?: { filters?: SerialPortInfo[] }): Promise<SerialPortLike> }

const VENDORS: Record<number, string> = { 0x10c4: 'Silicon Labs CP210x', 0x1a86: 'WCH CH340/CH9102', 0x0403: 'FTDI', 0x303a: 'Espressif (native USB)', 0x2341: 'Arduino', 0x2e8a: 'Raspberry Pi (RP2040)', 0x067b: 'Prolific PL2303', 0x239a: 'Adafruit' }

export default function SerialTerm(_: ToolProps) {
  const [support, setSupport] = useState<string | null>('Checking browser support…')
  const [port, setPort] = useState<SerialPortLike | null>(null)
  const [portName, setPortName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [baud, setBaud] = useState(115200)
  const [dataBits, setDataBits] = useState<7 | 8>(8)
  const [parity, setParity] = useState<'none' | 'even' | 'odd'>('none')
  const [stopBits, setStopBits] = useState<1 | 2>(1)
  const [flow, setFlow] = useState<'none' | 'hardware'>('none')
  const [lines, setLines] = useState<Line[]>([])
  const [pending, setPending] = useState<Line | null>(null)
  const [rx, setRx] = useState<number[]>([])
  const [view, setView] = useState<'text' | 'hex'>('text')
  const [stamps, setStamps] = useState(true)
  const [follow, setFollow] = useState(true)
  const [paused, setPaused] = useState(false)
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'text' | 'hex'>('text')
  const [ending, setEnding] = useState<Ending>('crlf')
  const [history, setHistory] = useState<string[]>([])
  const [hIdx, setHIdx] = useState(-1)
  const [dtr, setDtr] = useState(true)
  const [rts, setRts] = useState(true)
  const [counts, setCounts] = useState({ rx: 0, tx: 0 })

  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null)
  const closingRef = useRef(false)
  const asm = useRef(new LineAssembler())
  const queue = useRef<{ lines: Line[]; bytes: number[] }>({ lines: [], bytes: [] })
  const pausedRef = useRef(false)
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => { setSupport(supportMessage(navigator as unknown as { serial?: unknown }, window.isSecureContext)) }, [])
  useEffect(() => { pausedRef.current = paused }, [paused])

  const addInfo = useCallback((text: string) => { queue.current.lines.push({ t: Date.now(), text, dir: 'info' }) }, [])

  // Flush received data to state ten times a second, so fast devices don’t freeze the page.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (pausedRef.current) return
      const q = queue.current
      if (!q.lines.length && !q.bytes.length) { setPending(asm.current.pending()); return }
      const ls = q.lines, bs = q.bytes
      queue.current = { lines: [], bytes: [] }
      if (ls.length) setLines((prev) => { const n = prev.concat(ls); return n.length > MAX_LINES ? n.slice(n.length - MAX_LINES) : n })
      if (bs.length) { setRx((prev) => { const n = prev.concat(bs); return n.length > MAX_BYTES ? n.slice(n.length - MAX_BYTES) : n }); setCounts((c) => ({ ...c, rx: c.rx + bs.length })) }
      setPending(asm.current.pending())
    }, 100)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => { if (follow && logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight }, [lines, pending, rx, follow, view])

  const cleanup = useCallback(async (p: SerialPortLike | null, reason?: string) => {
    closingRef.current = true
    try { await readerRef.current?.cancel() } catch { /* already closed */ }
    try { readerRef.current?.releaseLock() } catch { /* ignore */ }
    readerRef.current = null
    try { await p?.close() } catch { /* ignore */ }
    queue.current.lines.push(...asm.current.flush())
    setPort(null)
    if (reason) addInfo(reason)
  }, [addInfo])

  const readLoop = useCallback(async (p: SerialPortLike) => {
    const decoder = new TextDecoder()
    while (p.readable && !closingRef.current) {
      const reader = p.readable.getReader()
      readerRef.current = reader
      try {
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          if (value?.length) {
            const now = Date.now()
            queue.current.bytes.push(...value)
            queue.current.lines.push(...asm.current.push(decoder.decode(value, { stream: true }), now))
          }
        }
      } catch (e) {
        // Framing or buffer-overrun errors are recoverable; keep reading.
        const msg = (e as Error).message || String(e)
        if (!closingRef.current) addInfo(`Read error: ${msg}`)
        if (/device has been lost|disconnected|NetworkError/i.test(msg)) break
      } finally {
        try { reader.releaseLock() } catch { /* ignore */ }
      }
    }
  }, [addInfo])

  useEffect(() => {
    const serial = (navigator as unknown as { serial?: SerialLike }).serial
    if (!serial) return
    const onDisconnect = (e: Event) => { if (port && e.target === port) void cleanup(port, 'Device disconnected.') }
    serial.addEventListener('disconnect', onDisconnect)
    return () => serial.removeEventListener('disconnect', onDisconnect)
  }, [port, cleanup])

  const connect = async () => {
    setError('')
    const serial = (navigator as unknown as { serial?: SerialLike }).serial
    if (!serial) return
    setBusy(true)
    try {
      const p = await serial.requestPort()
      await p.open({ baudRate: baud, dataBits, stopBits, parity, flowControl: flow, bufferSize: 65536 })
      const info = p.getInfo()
      const name = info.usbVendorId ? `${VENDORS[info.usbVendorId] ?? 'USB serial'} (${info.usbVendorId.toString(16).padStart(4, '0')}:${(info.usbProductId ?? 0).toString(16).padStart(4, '0')})` : 'Serial port'
      setPortName(name)
      closingRef.current = false
      asm.current = new LineAssembler()
      setPort(p)
      addInfo(`Connected to ${name} at ${baud} baud, ${dataBits}${parity[0].toUpperCase()}${stopBits}.`)
      void readLoop(p)
    } catch (e) {
      const msg = (e as Error).message || String(e)
      if (!/No port selected/i.test(msg)) setError(/already open|Failed to open/i.test(msg) ? `${msg}. Another program (Arduino IDE, PuTTY, a flashing tool) may have the port open; close it and try again.` : msg)
    } finally { setBusy(false) }
  }

  const disconnect = () => void cleanup(port, 'Disconnected.')

  const send = async () => {
    if (!port?.writable) return
    const enc = encodeInput(input, mode, ending)
    if (!enc.bytes) { setError(enc.error ?? 'Couldn’t encode that'); return }
    setError('')
    const w = port.writable.getWriter()
    try {
      await w.write(enc.bytes)
      queue.current.lines.push({ t: Date.now(), text: mode === 'hex' ? `[hex] ${input.trim()}` : input, dir: 'tx' })
      setCounts((c) => ({ ...c, tx: c.tx + enc.bytes!.length }))
      if (input.trim()) setHistory((h) => [input, ...h.filter((x) => x !== input)].slice(0, 50))
      setInput(''); setHIdx(-1)
    } catch (e) { setError((e as Error).message) } finally { w.releaseLock() }
  }

  const signals = async (next: { dataTerminalReady?: boolean; requestToSend?: boolean }) => {
    if (!port) return
    try { await port.setSignals(next) } catch (e) { setError((e as Error).message) }
  }
  const resetBoard = async () => {
    if (!port) return
    // Typical ESP32/ESP8266 auto-reset wiring: RTS drives EN (reset), DTR drives GPIO0 (boot).
    await signals({ dataTerminalReady: false, requestToSend: true })
    await new Promise((r) => setTimeout(r, 120))
    await signals({ dataTerminalReady: dtr, requestToSend: false })
    setRts(false)
    addInfo('Sent a reset pulse on RTS.')
  }

  const save = () => {
    const blob = new Blob([formatLog(lines, { timestamps: stamps, arrows: true })], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `serial-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.log`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  const textForHints = lines.slice(-200).map((l) => l.text).join('\n') + (pending ? `\n${pending.text}` : '')
  const found = hints(textForHints, rx)
  const connected = !!port

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => {
        // Replays a recorded boot log so you can try the terminal without a device.
        const a = new LineAssembler(); let t = Date.now() - 3000
        const bytes = Array.from(new TextEncoder().encode(SAMPLE_LOG))
        queue.current.lines.push({ t, text: 'Sample: a recorded ESP32 boot (no device connected).', dir: 'info' })
        for (const chunk of SAMPLE_LOG.split(/(?<=\n)/)) { t += 90; queue.current.lines.push(...a.push(chunk, t)) }
        queue.current.bytes.push(...bytes)
      }} />
      {support ? <p className="st-support" role="status">{support}</p> : (
        <>
          <div className="tool-grid st-grid">
            <Field label="Baud rate">{(id) => <select id={id} value={baud} disabled={connected} onChange={(e) => setBaud(Number(e.target.value))}>{BAUDS.map((b) => <option key={b} value={b}>{b}</option>)}</select>}</Field>
            <Field label="Data bits / parity / stop bits">{(id) => (
              <div className="btn-row st-inline" id={id}>
                <select aria-label="Data bits" value={dataBits} disabled={connected} onChange={(e) => setDataBits(Number(e.target.value) as 7 | 8)}><option value={8}>8</option><option value={7}>7</option></select>
                <select aria-label="Parity" value={parity} disabled={connected} onChange={(e) => setParity(e.target.value as 'none' | 'even' | 'odd')}><option value="none">None</option><option value="even">Even</option><option value="odd">Odd</option></select>
                <select aria-label="Stop bits" value={stopBits} disabled={connected} onChange={(e) => setStopBits(Number(e.target.value) as 1 | 2)}><option value={1}>1</option><option value={2}>2</option></select>
              </div>
            )}</Field>
            <Field label="Flow control">{(id) => <select id={id} value={flow} disabled={connected} onChange={(e) => setFlow(e.target.value as 'none' | 'hardware')}><option value="none">None</option><option value="hardware">Hardware (RTS/CTS)</option></select>}</Field>
            <div className="field"><span className="field-label">Port</span>
              <div className="btn-row">
                {!connected ? <button type="button" className="btn" disabled={busy} onClick={connect}>{busy ? 'Connecting…' : 'Connect…'}</button> : <button type="button" className="btn ghost" onClick={disconnect}>Disconnect</button>}
                {connected && <span className="st-port">● {portName}</span>}
              </div>
            </div>
          </div>
          {error && <p className="st-error" role="alert">{error}</p>}

          <div className="st-toolbar">
            <Segmented label="View" value={view} onChange={(v) => setView(v as 'text' | 'hex')} options={[{ value: 'text', label: 'Text' }, { value: 'hex', label: 'Hex' }]} />
            <Check label="Timestamps" checked={stamps} onChange={setStamps} />
            <Check label="Follow" checked={follow} onChange={setFollow} />
            <Check label="Pause display" checked={paused} onChange={setPaused} />
            <button type="button" className="btn ghost sm" onClick={() => { setLines([]); setRx([]); setPending(null); setCounts({ rx: 0, tx: 0 }) }}>Clear</button>
            <button type="button" className="btn ghost sm" disabled={!lines.length} onClick={save}>Save log</button>
            <span className="muted st-count">RX {counts.rx.toLocaleString()} B · TX {counts.tx.toLocaleString()} B</span>
          </div>

          <div className="st-log mono" ref={logRef} role="log" aria-live="off" aria-label="Serial output">
            {view === 'text' ? (
              <>
                {lines.map((l, i) => <div key={i} className={`st-line ${l.dir}`}>{stamps && <span className="st-ts">{ts(l.t)}</span>}{l.dir === 'tx' ? '› ' : l.dir === 'info' ? '# ' : ''}{l.text || ' '}</div>)}
                {pending && <div className="st-line rx pending">{stamps && <span className="st-ts">{ts(pending.t)}</span>}{pending.text}</div>}
                {!lines.length && !pending && <div className="st-empty">{connected ? 'Waiting for data…' : 'Connect to a device to see its output here.'}</div>}
              </>
            ) : <pre>{rx.length ? hexDump(rx.slice(-4096), Math.max(0, counts.rx - Math.min(rx.length, 4096))) : 'No data yet.'}</pre>}
          </div>

          <div className="st-send">
            <input aria-label="Send" className="mono" value={input} disabled={!connected} placeholder={mode === 'hex' ? 'AA 01 FF' : 'Type and press Enter (\\n, \\r, \\xNN allowed)'}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { e.preventDefault(); void send() }
                if (e.key === 'ArrowUp' && history.length) { e.preventDefault(); const i = Math.min(history.length - 1, hIdx + 1); setHIdx(i); setInput(history[i]) }
                if (e.key === 'ArrowDown') { e.preventDefault(); const i = hIdx - 1; setHIdx(Math.max(-1, i)); setInput(i >= 0 ? history[i] : '') }
              }} />
            <select aria-label="Send as" value={mode} onChange={(e) => setMode(e.target.value as 'text' | 'hex')}><option value="text">Text</option><option value="hex">Hex</option></select>
            <select aria-label="Line ending" value={ending} onChange={(e) => setEnding(e.target.value as Ending)}>{(Object.keys(ENDINGS) as Ending[]).map((k) => <option key={k} value={k}>{ENDINGS[k].label}</option>)}</select>
            <button type="button" className="btn sm" disabled={!connected} onClick={() => void send()}>Send</button>
          </div>

          <details className="mb-small">
            <summary>Control lines and board reset</summary>
            <div className="btn-row">
              <Check label="DTR" checked={dtr} onChange={(v) => { setDtr(v); void signals({ dataTerminalReady: v }) }} />
              <Check label="RTS" checked={rts} onChange={(v) => { setRts(v); void signals({ requestToSend: v }) }} />
              <button type="button" className="btn ghost sm" disabled={!connected} onClick={() => void resetBoard()}>Reset board (RTS pulse)</button>
              <button type="button" className="btn ghost sm" disabled={!connected} onClick={() => { void (async () => { await port?.setSignals({ break: true }); await new Promise((r) => setTimeout(r, 250)); await port?.setSignals({ break: false }); addInfo('Sent a 250 ms break.') })() }}>Send break</button>
            </div>
            <p className="note">On most ESP32 and ESP8266 dev boards, RTS is wired to reset (EN) and DTR to the boot pin, so the reset button restarts the board. Nothing is sent to the device unless you press a button or Send.</p>
          </details>

          {found.length > 0 && (<><h3>What the output suggests</h3><ul className="itb-checks">{found.map((h) => <li key={h.id} className={h.level}>{h.text}</li>)}</ul></>)}
          {history.length > 0 && <p className="note">Send history: use ↑ and ↓ in the input. {history.length} saved this session.</p>}
        </>
      )}
      <p className="note">Runs entirely in your browser using the Web Serial API: data goes between this page and your device, never to a server. You choose the port each time; the browser asks permission. The log isn’t saved unless you press Save log.</p>
      <p className="note">Related: build firmware with the <Link href="/apps/esphome-builder">ESPHome config builder</Link>, decode registers with the <Link href="/apps/modbus-decoder">Modbus decoder</Link>, and explore Bluetooth devices with the <Link href="/apps/ble-explorer">BLE explorer</Link>.</p>
    </div>
  )
}
