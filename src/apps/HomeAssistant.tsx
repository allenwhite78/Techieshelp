'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, LAST_CHECKED, PRESETS, SENSOR_SAMPLES, ac, automationYaml, checks, co, helperYaml, summary, templateYaml, tr, type Action, type Automation, type Condition, type Helper, type Sensor, type Trigger } from './HomeAssistant.logic'

const TOOL = 'home-assistant-yaml'
type St = { a: Automation; sensor: Sensor; helper: Helper }
const INIT: St = { a: EMPTY, sensor: SENSOR_SAMPLES[0].s, helper: { kind: 'input_boolean', name: 'Guest mode', min: '0', max: '100', step: '1', duration: '00:05:00', options: 'Home, Away, Night' } }

function In({ v, on, ph, mono = true, w }: { v: string; on: (x: string) => void; ph: string; mono?: boolean; w?: number }) {
  return <input aria-label={ph} className={mono ? 'mono' : undefined} style={w ? { maxWidth: w } : undefined} value={v} placeholder={ph} onChange={(e) => on(e.target.value)} />
}

export default function HomeAssistant(_: ToolProps) {
  // Entity names describe your home, so they're kept in this browser only.
  const [st, setSt, clear] = useLocalDraft<St>(TOOL, INIT)
  const [tab, setTab] = useState<'auto' | 'sensor' | 'helper'>('auto')
  const a = st.a
  const setA = (p: Partial<Automation>) => setSt({ ...st, a: { ...a, ...p } })
  const upT = (i: number, p: Partial<Trigger>) => setA({ triggers: a.triggers.map((x, k) => (k === i ? { ...x, ...p } : x)) })
  const upC = (i: number, p: Partial<Condition>) => setA({ conditions: a.conditions.map((x, k) => (k === i ? { ...x, ...p } : x)) })
  const upX = (i: number, p: Partial<Action>) => setA({ actions: a.actions.map((x, k) => (k === i ? { ...x, ...p } : x)) })
  const rm = (k: 'triggers' | 'conditions' | 'actions', i: number) => setA({ [k]: a[k].filter((_, j) => j !== i) } as Partial<Automation>)
  const del = (k: 'triggers' | 'conditions' | 'actions', i: number) => <button type="button" className="btn ghost sm" aria-label="Remove" onClick={() => rm(k, i)}>✕</button>
  const c = checks(a)
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setSt({ ...st, a: PRESETS[0].a })} onClear={clear}>
        <select aria-label="Start from an example" value="" onChange={(e) => { const p = PRESETS.find((x) => x.key === e.target.value); if (p) { setSt({ ...st, a: p.a }); setTab('auto') } }}><option value="">Start from an example…</option>{PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</select>
      </ToolBar>
      <Segmented label="What to build" value={tab} onChange={setTab} options={[{ value: 'auto', label: 'Automation' }, { value: 'sensor', label: 'Template sensor' }, { value: 'helper', label: 'Helper' }]} />

      {tab === 'auto' && (
        <>
          <div className="tool-grid">
            <Field label="Name">{(id) => <input id={id} value={a.alias} onChange={(e) => setA({ alias: e.target.value })} />}</Field>
            <Field label="Mode" hint="What happens if it triggers again while still running">{(id) => <select id={id} value={a.mode} onChange={(e) => setA({ mode: e.target.value as Automation['mode'] })}><option value="single">single: ignore new triggers</option><option value="restart">restart: start again</option><option value="queued">queued: run one after another</option><option value="parallel">parallel: run at the same time</option></select>}</Field>
          </div>
          <Field label="Description">{(id) => <input id={id} value={a.description} onChange={(e) => setA({ description: e.target.value })} />}</Field>
          <p className="ha-summary">{summary(a)}</p>

          <h3>When (triggers)</h3>
          {a.triggers.map((t, i) => (
            <div key={i} className="ha-row">
              <select aria-label="Trigger type" value={t.kind} onChange={(e) => upT(i, { kind: e.target.value as Trigger['kind'] })}><option value="state">Entity changes state</option><option value="numeric">Number goes above/below</option><option value="time">At a time</option><option value="sun">Sunrise or sunset</option><option value="pattern">Every N minutes</option><option value="mqtt">MQTT message</option><option value="ha">Home Assistant starts</option></select>
              {(t.kind === 'state' || t.kind === 'numeric') && <In v={t.entity} on={(v) => upT(i, { entity: v })} ph="binary_sensor.hall_motion" />}
              {t.kind === 'state' && <><In v={t.from} on={(v) => upT(i, { from: v })} ph="from (optional)" w={130} /><In v={t.to} on={(v) => upT(i, { to: v })} ph="to, e.g. on" w={110} /></>}
              {t.kind === 'numeric' && <><In v={t.above} on={(v) => upT(i, { above: v })} ph="above" w={90} /><In v={t.below} on={(v) => upT(i, { below: v })} ph="below" w={90} /></>}
              {(t.kind === 'state' || t.kind === 'numeric') && <label className="ha-for">for <input aria-label="For minutes" className="mono" type="number" min={0} value={t.forMin} onChange={(e) => upT(i, { forMin: Math.max(0, Number(e.target.value) || 0) })} /> min</label>}
              {t.kind === 'time' && <input aria-label="Time" type="time" value={t.at} onChange={(e) => upT(i, { at: e.target.value })} />}
              {t.kind === 'sun' && <><select aria-label="Event" value={t.event} onChange={(e) => upT(i, { event: e.target.value as Trigger['event'] })}><option value="sunset">sunset</option><option value="sunrise">sunrise</option></select><In v={t.offset} on={(v) => upT(i, { offset: v })} ph="offset, e.g. -00:30:00" w={170} /></>}
              {t.kind === 'pattern' && <In v={t.minutes} on={(v) => upT(i, { minutes: v })} ph="/5" w={100} />}
              {t.kind === 'mqtt' && <In v={t.topic} on={(v) => upT(i, { topic: v })} ph="home/garage/door" />}
              {del('triggers', i)}
            </div>
          ))}
          <button type="button" className="btn ghost sm" onClick={() => setA({ triggers: [...a.triggers, tr({})] })}>+ Trigger</button>

          <h3>Only if (conditions)</h3>
          {a.conditions.map((x, i) => (
            <div key={i} className="ha-row">
              <select aria-label="Condition type" value={x.kind} onChange={(e) => upC(i, { kind: e.target.value as Condition['kind'] })}><option value="state">Entity is in a state</option><option value="numeric">Number is above/below</option><option value="time">Time of day and weekdays</option><option value="sun">Sun position</option></select>
              {(x.kind === 'state' || x.kind === 'numeric') && <In v={x.entity} on={(v) => upC(i, { entity: v })} ph="input_boolean.guest_mode" />}
              {x.kind === 'state' && <In v={x.state} on={(v) => upC(i, { state: v })} ph="state" w={110} />}
              {x.kind === 'numeric' && <><In v={x.above} on={(v) => upC(i, { above: v })} ph="above" w={90} /><In v={x.below} on={(v) => upC(i, { below: v })} ph="below" w={90} /></>}
              {x.kind === 'time' && <><input aria-label="After" type="time" value={x.after} onChange={(e) => upC(i, { after: e.target.value })} /><input aria-label="Before" type="time" value={x.before} onChange={(e) => upC(i, { before: e.target.value })} /><In v={x.weekdays} on={(v) => upC(i, { weekdays: v })} ph="mon, tue… (optional)" w={170} /></>}
              {x.kind === 'sun' && <select aria-label="Sun" value={x.sun} onChange={(e) => upC(i, { sun: e.target.value as Condition['sun'] })}><option value="after_sunset">after sunset</option><option value="before_sunrise">before sunrise</option><option value="daylight">during daylight</option></select>}
              {del('conditions', i)}
            </div>
          ))}
          <button type="button" className="btn ghost sm" onClick={() => setA({ conditions: [...a.conditions, co({})] })}>+ Condition</button>

          <h3>Then (actions)</h3>
          {a.actions.map((x, i) => (
            <div key={i} className="ha-row">
              <select aria-label="Action type" value={x.kind} onChange={(e) => upX(i, { kind: e.target.value as Action['kind'] })}><option value="on">Turn on</option><option value="off">Turn off</option><option value="toggle">Toggle</option><option value="notify">Send a notification</option><option value="climate">Set temperature</option><option value="scene">Activate a scene</option><option value="delay">Wait</option><option value="custom">Other action</option></select>
              {['on', 'off', 'toggle', 'climate', 'scene'].includes(x.kind) && <In v={x.entity} on={(v) => upX(i, { entity: v })} ph={x.kind === 'scene' ? 'scene.evening' : x.kind === 'climate' ? 'climate.lounge' : 'light.hall, light.landing'} />}
              {x.kind === 'on' && x.entity.startsWith('light.') && <In v={x.brightness} on={(v) => upX(i, { brightness: v })} ph="brightness %" w={120} />}
              {x.kind === 'climate' && <In v={x.temp} on={(v) => upX(i, { temp: v })} ph="°C" w={80} />}
              {x.kind === 'notify' && <><In v={x.target} on={(v) => upX(i, { target: v })} ph="mobile_app_your_phone" w={200} /><In v={x.title} on={(v) => upX(i, { title: v })} ph="title" mono={false} w={140} /><In v={x.message} on={(v) => upX(i, { message: v })} ph="message" mono={false} /></>}
              {x.kind === 'delay' && <label className="ha-for"><input aria-label="Minutes" className="mono" type="number" min={0} value={x.minutes} onChange={(e) => upX(i, { minutes: Math.max(0, Number(e.target.value) || 0) })} /> minutes</label>}
              {x.kind === 'custom' && <><In v={x.service} on={(v) => upX(i, { service: v })} ph="vacuum.start" w={180} /><In v={x.entity} on={(v) => upX(i, { entity: v })} ph="target entity (optional)" /></>}
              {del('actions', i)}
            </div>
          ))}
          <button type="button" className="btn ghost sm" onClick={() => setA({ actions: [...a.actions, ac({})] })}>+ Action</button>

          <h3>Checks</h3>
          <ul className="itb-checks">{c.map((x, i) => <li key={i} className={x.level}>{x.text}</li>)}</ul>
          <OutputBox tool={TOOL} label="automations.yaml" value={automationYaml(a)} filename="automation.yaml" mime="text/yaml" minRows={14} />
        </>
      )}

      {tab === 'sensor' && (
        <>
          <Field label="Start from">{(id) => <select id={id} value="" onChange={(e) => { const x = SENSOR_SAMPLES[Number(e.target.value)]; if (x) setSt({ ...st, sensor: x.s }) }}><option value="">Choose an example…</option>{SENSOR_SAMPLES.map((x, i) => <option key={i} value={i}>{x.label}</option>)}</select>}</Field>
          <div className="tool-grid">
            {(['name', 'unit', 'deviceClass', 'stateClass', 'icon'] as const).map((k) => <Field key={k} label={{ name: 'Name', unit: 'Unit', deviceClass: 'Device class', stateClass: 'State class', icon: 'Icon' }[k]} hint={k === 'stateClass' ? 'measurement for graphs and statistics' : k === 'icon' ? 'mdi:…' : undefined}>{(id) => <input id={id} className={k === 'name' ? undefined : 'mono'} value={st.sensor[k]} onChange={(e) => setSt({ ...st, sensor: { ...st.sensor, [k]: e.target.value } })} />}</Field>)}
          </div>
          <div className="bc-tool"><Field label="State template (Jinja)" hint="Use | float(0) so unavailable sensors don’t break it">{(id) => <textarea id={id} rows={3} className="mono" value={st.sensor.state} onChange={(e) => setSt({ ...st, sensor: { ...st.sensor, state: e.target.value } })} spellCheck={false} />}</Field></div>
          <OutputBox tool={TOOL} label="configuration.yaml" value={templateYaml(st.sensor)} filename="template-sensor.yaml" mime="text/yaml" minRows={9} />
        </>
      )}

      {tab === 'helper' && (
        <>
          <div className="tool-grid">
            <Field label="Helper type">{(id) => <select id={id} value={st.helper.kind} onChange={(e) => setSt({ ...st, helper: { ...st.helper, kind: e.target.value as Helper['kind'] } })}><option value="input_boolean">Toggle (input_boolean)</option><option value="input_number">Number (input_number)</option><option value="input_select">Dropdown (input_select)</option><option value="timer">Timer</option></select>}</Field>
            <Field label="Name">{(id) => <input id={id} value={st.helper.name} onChange={(e) => setSt({ ...st, helper: { ...st.helper, name: e.target.value } })} />}</Field>
            {st.helper.kind === 'input_number' && (['min', 'max', 'step'] as const).map((k) => <Field key={k} label={k}>{(id) => <input id={id} className="mono" value={st.helper[k]} onChange={(e) => setSt({ ...st, helper: { ...st.helper, [k]: e.target.value } })} />}</Field>)}
            {st.helper.kind === 'timer' && <Field label="Duration" hint="HH:MM:SS">{(id) => <input id={id} className="mono" value={st.helper.duration} onChange={(e) => setSt({ ...st, helper: { ...st.helper, duration: e.target.value } })} />}</Field>}
            {st.helper.kind === 'input_select' && <Field label="Options" hint="Comma-separated">{(id) => <input id={id} value={st.helper.options} onChange={(e) => setSt({ ...st, helper: { ...st.helper, options: e.target.value } })} />}</Field>}
          </div>
          <OutputBox tool={TOOL} label="configuration.yaml" value={helperYaml(st.helper)} filename="helper.yaml" mime="text/yaml" minRows={6} />
        </>
      )}
      <p className="note">Uses the automation syntax introduced in Home Assistant 2024.10 (triggers, conditions and actions, with “action:” instead of “service:”); older releases need the old keys. You can also paste the YAML into the automation editor’s “Edit in YAML” view. Last checked {LAST_CHECKED}. Saved in this browser only. For ESP32 sensors to feed it, use the <Link href="/apps/esphome-builder">ESPHome config builder</Link>.</p>
    </div>
  )
}
