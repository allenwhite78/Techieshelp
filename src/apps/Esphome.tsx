'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, SourceLinks, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { BOARDS, COMPONENTS, EMPTY, LAST_CHECKED, SAMPLE, SOURCES, checks, chipOf, comp, randomKey, secrets, yaml, type Comp, type CompKind, type Spec } from './Esphome.logic'

const TOOL = 'esphome-builder'

export default function Esphome(_: ToolProps) {
  const [s, setS, clear] = useLocalDraft<Spec>(TOOL, EMPTY)
  const [out, setOut] = useState<'yaml' | 'secrets'>('yaml')
  // A generated key lives in page memory only.
  const [key, setKey] = useState('')
  const set = (p: Partial<Spec>) => setS({ ...s, ...p })
  const up = (i: number, p: Partial<Comp>) => set({ components: s.components.map((c, k) => (k === i ? { ...c, ...p } : c)) })
  const c = checks(s)
  const chip = chipOf(s)
  const pinLabel = (n: number) => (chip === 'esp8266' && n === 17 ? 'A0' : String(n))
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="Device name" hint="Lower case and hyphens; becomes the hostname">{(id) => <input id={id} className="mono" value={s.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
        <Field label="Friendly name">{(id) => <input id={id} value={s.friendly} onChange={(e) => set({ friendly: e.target.value })} />}</Field>
        <Field label="Board">{(id) => <select id={id} value={s.board} onChange={(e) => set({ board: e.target.value })}>{BOARDS.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}</select>}</Field>
        {chip !== 'esp8266' && <Field label="Framework" hint="ESP-IDF is the recommended default for ESP32 chips">{(id) => <select id={id} value={s.framework} onChange={(e) => set({ framework: e.target.value as Spec['framework'] })}><option value="esp-idf">ESP-IDF</option><option value="arduino">Arduino</option></select>}</Field>}
        <Field label="Static IP (optional)">{(id) => <input id={id} className="mono" value={s.staticIp} placeholder="192.168.1.50" onChange={(e) => set({ staticIp: e.target.value })} />}</Field>
        {s.staticIp && <><Field label="Gateway">{(id) => <input id={id} className="mono" value={s.gateway} placeholder="192.168.1.1" onChange={(e) => set({ gateway: e.target.value })} />}</Field><Field label="Subnet">{(id) => <input id={id} className="mono" value={s.subnet} placeholder="255.255.255.0" onChange={(e) => set({ subnet: e.target.value })} />}</Field></>}
        <Field label="Deep sleep between readings (minutes)" hint="0 for always on; for battery devices">{(id) => <input id={id} className="mono" type="number" min={0} value={s.deepSleep} onChange={(e) => set({ deepSleep: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
      </div>
      <Check label="Fallback hotspot and captive portal if Wi-Fi fails" checked={s.fallback} onChange={(v) => set({ fallback: v })} />
      <Check label="Built-in web server" checked={s.webServer} onChange={(v) => set({ webServer: v })} />

      <h3>Sensors and outputs</h3>
      <div className="ha-list">
        {s.components.map((x, i) => {
          const def = COMPONENTS.find((d) => d.kind === x.kind)!
          return (
            <div key={i} className="ha-row">
              <select aria-label="Component" value={x.kind} onChange={(e) => { const d = COMPONENTS.find((q) => q.kind === e.target.value)!; up(i, { kind: d.kind, pins: d.pins.map((_, k) => x.pins[k] ?? 4) }) }}>{COMPONENTS.map((d) => <option key={d.kind} value={d.kind}>{d.label}</option>)}</select>
              <input aria-label="Name" value={x.name} placeholder="Name" onChange={(e) => up(i, { name: e.target.value })} />
              {def.pins.map((p, k) => <label key={p} className="ha-for">{p} <input aria-label={`${p} pin`} className="mono" type="number" min={0} value={x.pins[k] ?? 0} title={pinLabel(x.pins[k] ?? 0)} onChange={(e) => up(i, { pins: def.pins.map((_, j) => (j === k ? Number(e.target.value) || 0 : x.pins[j] ?? 0)) })} /></label>)}
              {!['pir', 'contact', 'button', 'relay', 'led', 'uptime'].includes(x.kind) && <label className="ha-for">every <input aria-label="Update interval seconds" className="mono" type="number" min={1} value={x.interval} onChange={(e) => up(i, { interval: Math.max(1, Number(e.target.value) || 60) })} /> s</label>}
              {x.kind === 'bme280' && <input aria-label="I2C address" className="mono" style={{ maxWidth: 80 }} value={x.extra || '0x76'} onChange={(e) => up(i, { extra: e.target.value })} />}
              {x.kind === 'adc' && <label className="ha-for">× <input aria-label="Divider multiplier" className="mono" type="number" step="any" value={x.extra || '1'} onChange={(e) => up(i, { extra: e.target.value })} /></label>}
              <button type="button" className="btn ghost sm" aria-label="Remove" onClick={() => set({ components: s.components.filter((_, k) => k !== i) })}>✕</button>
            </div>
          )
        })}
        <select aria-label="Add a component" value="" onChange={(e) => { const d = COMPONENTS.find((q) => q.kind === e.target.value); if (d) set({ components: [...s.components, comp(d.kind as CompKind, d.label.split(' (')[0], d.pins.map(() => (chip === 'esp8266' && d.analog ? 17 : 4)))] }) }}><option value="">+ Add a sensor or output…</option>{COMPONENTS.map((d) => <option key={d.kind} value={d.kind}>{d.label}</option>)}</select>
      </div>
      {chip === 'esp8266' && <p className="muted" style={{ fontSize: 14 }}>On the ESP8266, enter 17 for the analogue pin A0. Pins are GPIO numbers, not the D1–D8 labels on the board.</p>}

      <h3>Checks</h3>
      <ul className="itb-checks">{c.length ? c.map((x, i) => <li key={i} className={x.level}>{x.text}</li>) : <li className="ok">No pin conflicts or risky pins.</li>}</ul>
      <Segmented label="File" value={out} onChange={setOut} options={[{ value: 'yaml', label: `${s.name || 'device'}.yaml` }, { value: 'secrets', label: 'secrets.yaml' }]} />
      {out === 'yaml' && <OutputBox tool={TOOL} label={`${s.name || 'device'}.yaml`} value={yaml(s)} filename={`${s.name || 'device'}.yaml`} mime="text/yaml" minRows={20} />}
      {out === 'secrets' && <>
        <button type="button" className="btn ghost sm" onClick={() => setKey(randomKey())}>Generate an API encryption key</button>
        <OutputBox tool={TOOL} label="secrets.yaml" value={secrets(s, key || undefined)} filename="secrets.yaml" mime="text/yaml" minRows={7} />
        <p className="muted" style={{ fontSize: 14 }}>The key is generated in your browser and isn’t saved. Fill in your Wi-Fi details here, not in the device file.</p>
      </>}
      <p className="note">Uses current ESPHome syntax (OTA as a platform list, dallas_temp on one_wire, bme280_i2c); last checked {LAST_CHECKED}. Pin rules come from Espressif’s datasheets; check your board’s pinout, as some boards wire pins to LEDs or buttons. Saved in this browser only, apart from generated keys. To use the sensors in automations, see the <Link href="/apps/home-assistant-yaml">Home Assistant YAML generator</Link>.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
