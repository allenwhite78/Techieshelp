'use client'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { EXCEPTIONS, FUNCTIONS, ORDERS32, decode, decodeFrame, encode, fromReference, parseRegisters, rtuFrame, tcpFrame, toHex, type EncType, type Order } from './Modbus.logic'

const TOOL = 'modbus-decoder'
const DEFAULTS = { mode: 'decode', regs: '', fmt: 'hex', value: '230.5', type: 'float32', order: 'ABCD', unit: 1, fn: 3, address: 0, quantity: 2, values: '', frame: '' }
const fmtNum = (v: number | bigint | null) => (v === null ? '–' : typeof v === 'bigint' ? v.toString() : Number.isInteger(v) && Math.abs(v) < 1e15 ? String(v) : Number.isFinite(v) ? (Math.abs(v) > 1e-4 && Math.abs(v) < 1e9 ? String(+v.toPrecision(9)) : v.toExponential(6)) : String(v))
const hex4 = (r: number) => `0x${r.toString(16).toUpperCase().padStart(4, '0')}`

export default function Modbus({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const parsed = parseRegisters(s.regs, s.fmt as 'hex' | 'dec')
  const d = parsed.regs.length ? decode(parsed.regs) : null
  const enc = encode(Number(s.value), s.type as EncType, s.order as Order)
  const req = { unit: s.unit, fn: s.fn, address: s.address, quantity: s.quantity, values: s.values.split(/[\s,;]+/).filter(Boolean).map((x) => (x.toLowerCase().startsWith('0x') ? parseInt(x, 16) : Number(x))).filter((x) => Number.isFinite(x)) }
  const rtu = rtuFrame(req), tcp = tcpFrame(req)
  const fr = s.frame.trim() ? decodeFrame(s.frame) : null
  const ref = s.address >= 10001 ? fromReference(s.address) : null
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ mode: 'decode', regs: '0x4366 0x8000', fmt: 'hex' })} onClear={() => reset({ mode: s.mode })} share />
      <Segmented label="Mode" value={s.mode} onChange={(mode) => set({ mode })} options={[{ value: 'decode', label: 'Decode registers' }, { value: 'encode', label: 'Value → registers' }, { value: 'frame', label: 'Build or decode a frame' }]} />

      {s.mode === 'decode' && <>
        <div className="tool-grid">
          <Field label="Registers" hint={parsed.error ?? 'Two registers for 32-bit values, four for 64-bit. Word order is usually the question.'} error={parsed.error}>{(id) => <input id={id} className="mono" value={s.regs} onChange={(e) => set({ regs: e.target.value })} placeholder="0x4366 0x8000  or  43 66 80 00" spellCheck={false} />}</Field>
          <div className="field"><span className="field-label">Entered as</span><Segmented label="Format" value={s.fmt} onChange={(fmt) => set({ fmt })} options={[{ value: 'hex', label: 'Hex' }, { value: 'dec', label: 'Decimal' }]} /></div>
        </div>
        {d && <>
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>Register</th><th>Hex</th><th>uint16</th><th>int16</th></tr></thead>
            <tbody>{d.uint16.map((r, i) => <tr key={i}><td className="mono">+{i}</td><td className="mono">{hex4(r)}</td><td className="mono">{r}</td><td className="mono">{d.int16[i]}</td></tr>)}</tbody>
          </table></div>
          <p className="muted mb-small">ASCII: <code>{d.ascii}</code> · Bits: <code>{d.bits}</code></p>
          <div className="table-wrap"><table className="result mb-table">
            <thead><tr><th>Byte order</th><th>float32</th><th>int32</th><th>uint32</th><th>float64</th><th>int64</th></tr></thead>
            <tbody>{d.orders.map((o) => { const meta = ORDERS32.find((x) => x.key === o.order)!; return (
              <tr key={o.order}><td><b>{meta.label}</b><br /><small className="muted">{meta.note}</small></td><td className="mono">{fmtNum(o.float32)}</td><td className="mono">{fmtNum(o.int32)}</td><td className="mono">{fmtNum(o.uint32)}</td><td className="mono">{fmtNum(o.float64)}</td><td className="mono">{fmtNum(o.int64)}</td></tr>) })}</tbody>
          </table></div>
          <p className="muted mb-small">Look for the row where the value makes sense (a voltage of 230.5 rather than 1.8 × 10⁻³⁸). That’s the device’s byte order; use it for every register on that device.</p>
        </>}
      </>}

      {s.mode === 'encode' && <>
        <div className="tool-grid">
          <Field label="Value">{(id) => <input id={id} className="mono" value={s.value} onChange={(e) => set({ value: e.target.value })} />}</Field>
          <Field label="Type">{(id) => <select id={id} value={s.type} onChange={(e) => set({ type: e.target.value })}>{['int16', 'uint16', 'int32', 'uint32', 'float32', 'float64'].map((t) => <option key={t}>{t}</option>)}</select>}</Field>
          <Field label="Byte order">{(id) => <select id={id} value={s.order} onChange={(e) => set({ order: e.target.value })}>{ORDERS32.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}</select>}</Field>
        </div>
        {enc ? <div className="stat-row">{enc.map((r, i) => <div key={i} className="stat"><span className="stat-label">Register +{i}</span><span className="stat-value mono">{hex4(r)}</span><small className="muted">{r} decimal</small></div>)}</div> : <div className="err-card">That value doesn’t fit in {s.type}.</div>}
        {enc && <div className="table-wrap"><table className="result compact"><thead><tr><th>Order</th><th>Registers</th></tr></thead><tbody>{ORDERS32.map((o) => <tr key={o.key} className={o.key === s.order ? 'on' : undefined}><td>{o.label}</td><td className="mono">{(encode(Number(s.value), s.type as EncType, o.key) ?? []).map(hex4).join(' ')}</td></tr>)}</tbody></table></div>}
      </>}

      {s.mode === 'frame' && <>
        <h3>Build a request</h3>
        <div className="tool-grid">
          <Field label="Unit / slave ID" hint="1–247 for RTU; 1 or 255 for many TCP devices">{(id) => <input id={id} className="mono" type="number" min={0} max={255} value={s.unit} onChange={(e) => set({ unit: Math.min(255, Math.max(0, Number(e.target.value) || 0)) })} />}</Field>
          <Field label="Function">{(id) => <select id={id} value={s.fn} onChange={(e) => set({ fn: Number(e.target.value) })}>{Object.entries(FUNCTIONS).map(([k, v]) => <option key={k} value={k}>{k.padStart(2, '0')} · {v}</option>)}</select>}</Field>
          <Field label="Start address" hint={ref ? `That looks like a ${ref.table} reference: the wire address is ${ref.address} (function ${ref.fn}).` : 'Zero-based wire address: register 40001 is address 0'}>{(id) => <input id={id} className="mono" type="number" min={0} value={s.address} onChange={(e) => set({ address: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
          {[1, 2, 3, 4].includes(s.fn) ? <Field label="Quantity">{(id) => <input id={id} className="mono" type="number" min={1} value={s.quantity} onChange={(e) => set({ quantity: Math.max(1, Number(e.target.value) || 1) })} />}</Field>
            : <Field label={s.fn === 5 || s.fn === 15 ? 'Values (0 or 1)' : 'Values'} hint="Comma-separated; decimal or 0x hex">{(id) => <input id={id} className="mono" value={s.values} onChange={(e) => set({ values: e.target.value })} spellCheck={false} />}</Field>}
        </div>
        {ref && <button type="button" className="btn ghost sm" onClick={() => set({ fn: ref.fn, address: ref.address })}>Use address {ref.address}, function {ref.fn}</button>}
        {typeof rtu === 'string' ? <div className="err-card">{rtu}</div> : <>
          <OutputBox tool={TOOL} label="Modbus RTU (serial), CRC low byte first" value={toHex(rtu)} minRows={1} />
          <OutputBox tool={TOOL} label="Modbus TCP (port 502), MBAP header + PDU" value={toHex(tcp as number[])} minRows={1} />
        </>}
        <h3>Decode a captured frame</h3>
        <Field label="Frame bytes (hex)" hint="From a serial sniffer, Wireshark or a device log. RTU frames have a CRC; TCP frames start with the MBAP header.">{(id) => <input id={id} className="mono" value={s.frame} onChange={(e) => set({ frame: e.target.value })} placeholder="01 03 04 43 66 80 00 …" spellCheck={false} />}</Field>
        {fr && ('error' in fr && !('lines' in fr) ? <div className="err-card">{fr.error}</div> : 'lines' in fr && (
          <div className="table-wrap"><table className="result"><tbody>{[['Framing', fr.kind], ...fr.lines].map(([k, v]) => <tr key={k}><th style={{ width: 180 }}>{k}</th><td className="mono" style={{ whiteSpace: 'normal' }}>{v}</td></tr>)}</tbody></table></div>
        ))}
        <details className="ca-section"><summary><span>Exception codes</span></summary><div className="ca-section-body"><ul>{Object.entries(EXCEPTIONS).map(([k, v]) => <li key={k}><b>{k}</b>: {v}</li>)}</ul></div></details>
      </>}
      <p className="note">The Modbus specification sends 16-bit registers big-endian, but leaves 32- and 64-bit values to each manufacturer, which is why the same two registers can mean four different things. Everything here runs in your browser.</p>
    </div>
  )
}
