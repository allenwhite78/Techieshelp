'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, SourceLinks, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import {
  ACTION_LABEL, CHECKED_RELEASE, EMPTY, EXAMPLES, LAST_CHECKED, SENSOR_SAMPLES, SOURCES, ac, automationYaml, checks, co, flow, helperYaml, normalise, summary, templateYaml, tr,
  type Action, type ActionKind, type Automation, type ChooseOption, type Condition, type Helper, type Sensor, type Trigger,
} from './HomeAssistant.logic'
import {
  EMPTY_META, EMPTY_SCRIPT, SCRIPT_EXAMPLES, SELECTOR_LABEL, blueprintChecks, blueprintPath, blueprintYaml, candidateValues, fld, inp, normaliseScript, scriptChecks, scriptId, scriptSummary, scriptYaml, sel, suggestInputs,
  type BpInput, type BpMeta, type Script, type ScriptField, type Selector,
} from './HomeAssistant.scripts.logic'

const TOOL = 'home-assistant-yaml'
type St = { a: Automation; sensor: Sensor; helper: Helper; script?: Script; bp?: { inputs: BpInput[]; meta: BpMeta } }
const INIT: St = { a: EMPTY, sensor: SENSOR_SAMPLES[0].s, helper: { kind: 'input_boolean', name: 'Guest mode', min: '0', max: '100', step: '1', duration: '00:05:00', options: 'Home, Away, Night' }, script: SCRIPT_EXAMPLES[0]!.s, bp: { inputs: [], meta: EMPTY_META } }
type Tab = 'auto' | 'script' | 'blueprint' | 'sensor' | 'helper'
/** How deep the form nests blocks (choose, if, repeat, parallel). Deeper nesting is for YAML mode. */
const MAX_DEPTH = 2

function In({ v, on, ph, mono = true, w, label }: { v: string; on: (x: string) => void; ph: string; mono?: boolean; w?: number; label?: string }) {
  return <input aria-label={label ?? ph} className={mono ? 'mono' : undefined} style={w ? { maxWidth: w } : undefined} value={v} placeholder={ph} onChange={(e) => on(e.target.value)} />
}
function Area({ v, on, ph, label, rows = 2 }: { v: string; on: (x: string) => void; ph: string; label: string; rows?: number }) {
  return <textarea aria-label={label} className="mono ha-area" rows={rows} value={v} placeholder={ph} spellCheck={false} onChange={(e) => on(e.target.value)} />
}
function Mins({ v, on, label, unit = 'min' }: { v: number; on: (n: number) => void; label: string; unit?: string }) {
  return <label className="ha-for">{label} <input aria-label={`${label} (${unit})`} className="mono" type="number" min={0} value={v} onChange={(e) => on(Math.max(0, Number(e.target.value) || 0))} /> {unit}</label>
}
const Del = ({ on, what }: { on: () => void; what: string }) => <button type="button" className="btn ghost sm" aria-label={`Remove ${what}`} onClick={on}>✕</button>

// ---------- Triggers ----------

const TRIGGER_OPTIONS: [Trigger['kind'], string][] = [
  ['state', 'Entity changes state'], ['numeric', 'Number crosses a threshold'], ['time', 'At a time'], ['sun', 'Sunrise or sunset'], ['elevation', 'Sun elevation'],
  ['zone', 'Person enters or leaves a zone'], ['pattern', 'Every N minutes'], ['template', 'Template becomes true'], ['calendar', 'Calendar event starts or ends'],
  ['event', 'Event fires'], ['mqtt', 'MQTT message'], ['webhook', 'Webhook is called'], ['tag', 'NFC tag scanned'], ['conversation', 'Sentence said to Assist'], ['ha', 'Home Assistant starts or stops'],
]
function TriggerRow({ t, on, onDel, showId = true }: { t: Trigger; on: (p: Partial<Trigger>) => void; onDel?: () => void; showId?: boolean }) {
  return (
    <div className="ha-row">
      <select aria-label="Trigger type" value={t.kind} onChange={(e) => on({ kind: e.target.value as Trigger['kind'] })}>{TRIGGER_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      {(t.kind === 'state' || t.kind === 'numeric') && <In v={t.entity} on={(v) => on({ entity: v })} ph="binary_sensor.hall_motion" label="Entity (comma-separate several)" />}
      {t.kind === 'state' && <><In v={t.from} on={(v) => on({ from: v })} ph="from (optional)" w={120} /><In v={t.to} on={(v) => on({ to: v })} ph="to, e.g. on" w={110} /><In v={t.notTo} on={(v) => on({ notTo: v })} ph="not to (optional)" w={140} /></>}
      {(t.kind === 'state' || t.kind === 'numeric') && <In v={t.attribute} on={(v) => on({ attribute: v })} ph="attribute (optional)" w={150} />}
      {(t.kind === 'numeric' || t.kind === 'elevation') && <><In v={t.above} on={(v) => on({ above: v })} ph={t.kind === 'elevation' ? 'above °' : 'above'} w={90} /><In v={t.below} on={(v) => on({ below: v })} ph={t.kind === 'elevation' ? 'below °' : 'below'} w={90} /></>}
      {t.kind === 'numeric' && <In v={t.valueTemplate} on={(v) => on({ valueTemplate: v })} ph="value_template (optional)" w={200} />}
      {(t.kind === 'state' || t.kind === 'numeric' || t.kind === 'template' || t.kind === 'zone') && <Mins v={t.forMin} on={(n) => on({ forMin: n })} label="for" />}
      {t.kind === 'time' && <><In v={t.at} on={(v) => on({ at: v })} ph="07:00 or input_datetime.wake_up" w={220} label="Time, or an input_datetime entity" /><In v={t.weekdays} on={(v) => on({ weekdays: v })} ph="mon, tue… (optional)" w={170} label="Weekdays" /></>}
      {t.kind === 'sun' && <><select aria-label="Event" value={t.event} onChange={(e) => on({ event: e.target.value as Trigger['event'] })}><option value="sunset">sunset</option><option value="sunrise">sunrise</option></select><In v={t.offset} on={(v) => on({ offset: v })} ph="offset, e.g. -00:30:00" w={170} /></>}
      {t.kind === 'zone' && <><In v={t.entity} on={(v) => on({ entity: v })} ph="person.alex" w={180} label="Person or device tracker" /><select aria-label="Enters or leaves" value={t.zoneEvent} onChange={(e) => on({ zoneEvent: e.target.value as Trigger['zoneEvent'] })}><option value="enter">enters</option><option value="leave">leaves</option></select><In v={t.zone} on={(v) => on({ zone: v })} ph="zone.home" w={140} label="Zone" /></>}
      {t.kind === 'pattern' && <In v={t.minutes} on={(v) => on({ minutes: v })} ph="/5" w={100} label="Minutes" />}
      {t.kind === 'mqtt' && <><In v={t.topic} on={(v) => on({ topic: v })} ph="zigbee2mqtt/button" label="Topic" /><In v={t.payload} on={(v) => on({ payload: v })} ph="payload (optional)" w={140} /><In v={t.valueTemplate} on={(v) => on({ valueTemplate: v })} ph="{{ value_json.action }} (optional)" w={220} label="Value template" /></>}
      {t.kind === 'ha' && <select aria-label="Event" value={t.haEvent} onChange={(e) => on({ haEvent: e.target.value as Trigger['haEvent'] })}><option value="start">starts</option><option value="shutdown">shuts down</option></select>}
      {t.kind === 'template' && <In v={t.template} on={(v) => on({ template: v })} ph="{{ is_state('sun.sun', 'below_horizon') }}" label="Template" />}
      {t.kind === 'event' && <><In v={t.eventType} on={(v) => on({ eventType: v })} ph="event type" w={200} label="Event type" /><Area v={t.eventData} on={(v) => on({ eventData: v })} ph="event_data, one key: value per line" label="Event data" /></>}
      {t.kind === 'webhook' && <><In v={t.webhookId} on={(v) => on({ webhookId: v })} ph="long-random-id" label="Webhook ID" /><In v={t.methods} on={(v) => on({ methods: v })} ph="POST, PUT (default)" w={160} label="Allowed methods" /><label className="ha-for"><input type="checkbox" checked={t.localOnly} onChange={(e) => on({ localOnly: e.target.checked })} /> local only</label></>}
      {t.kind === 'calendar' && <><In v={t.entity} on={(v) => on({ entity: v })} ph="calendar.family" w={180} label="Calendar" /><select aria-label="Start or end" value={t.calEvent} onChange={(e) => on({ calEvent: e.target.value as Trigger['calEvent'] })}><option value="start">starts</option><option value="end">ends</option></select><In v={t.offset} on={(v) => on({ offset: v })} ph="offset, e.g. -00:15:00" w={170} /></>}
      {t.kind === 'tag' && <In v={t.tagId} on={(v) => on({ tagId: v })} ph="tag ID" label="Tag ID" />}
      {t.kind === 'conversation' && <Area v={t.sentences} on={(v) => on({ sentences: v })} ph={'one sentence per line, e.g. [it’s ]party time'} label="Sentences" />}
      {showId && <In v={t.id} on={(v) => on({ id: v })} ph="ID (optional)" w={110} label="Trigger ID" />}
      {onDel && <Del on={onDel} what="trigger" />}
    </div>
  )
}

// ---------- Conditions ----------

const CONDITION_OPTIONS: [Condition['kind'], string][] = [
  ['state', 'Entity is in a state'], ['numeric', 'Number is above/below'], ['time', 'Time of day and weekdays'], ['sun', 'Sun is up or down'], ['zone', 'Person is in a zone'],
  ['template', 'Template is true'], ['trigger', 'Triggered by (trigger ID)'], ['and', 'All of (and)'], ['or', 'Any of (or)'], ['not', 'None of (not)'],
]
function ConditionList({ list, on, depth, add = '+ Condition' }: { list: Condition[]; on: (l: Condition[]) => void; depth: number; add?: string }) {
  const up = (i: number, p: Partial<Condition>) => on(list.map((x, k) => (k === i ? { ...x, ...p } : x)))
  return (
    <div className="ha-list">
      {list.map((c, i) => (
        <div key={i}>
          <div className="ha-row">
            <select aria-label="Condition type" value={c.kind} onChange={(e) => up(i, { kind: e.target.value as Condition['kind'] })}>{CONDITION_OPTIONS.filter(([v]) => depth < 1 || !['and', 'or', 'not'].includes(v) || v === c.kind).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            {(c.kind === 'state' || c.kind === 'numeric') && <In v={c.entity} on={(v) => up(i, { entity: v })} ph="input_boolean.guest_mode" label="Entity" />}
            {c.kind === 'state' && <><In v={c.state} on={(v) => up(i, { state: v })} ph="state (comma for several)" w={170} label="State" /><In v={c.attribute} on={(v) => up(i, { attribute: v })} ph="attribute (optional)" w={150} /><Mins v={c.forMin} on={(n) => up(i, { forMin: n })} label="for" /></>}
            {c.kind === 'numeric' && <><In v={c.above} on={(v) => up(i, { above: v })} ph="above" w={90} /><In v={c.below} on={(v) => up(i, { below: v })} ph="below" w={90} /><In v={c.attribute} on={(v) => up(i, { attribute: v })} ph="attribute (optional)" w={150} /></>}
            {c.kind === 'time' && <><In v={c.after} on={(v) => up(i, { after: v })} ph="after 22:00" w={140} label="After (time or input_datetime)" /><In v={c.before} on={(v) => up(i, { before: v })} ph="before 06:00" w={140} label="Before (time or input_datetime)" /><In v={c.weekdays} on={(v) => up(i, { weekdays: v })} ph="mon, tue… (optional)" w={170} label="Weekdays" /></>}
            {c.kind === 'sun' && <select aria-label="Sun" value={c.sun === 'daylight' ? 'is_up' : c.sun} onChange={(e) => up(i, { sun: e.target.value as Condition['sun'] })}><option value="is_up">the sun is up</option><option value="is_set">the sun has set</option><option value="after_sunset">after sunset, until midnight (older sun condition)</option><option value="before_sunrise">after midnight, before sunrise (older sun condition)</option></select>}
            {c.kind === 'zone' && <><In v={c.entity} on={(v) => up(i, { entity: v })} ph="person.alex" w={180} label="Person or device tracker" /><In v={c.zone} on={(v) => up(i, { zone: v })} ph="zone.home" w={140} label="Zone" /></>}
            {c.kind === 'template' && <In v={c.template} on={(v) => up(i, { template: v })} ph="{{ states('sensor.x') | float(0) > 20 }}" label="Template" />}
            {c.kind === 'trigger' && <In v={c.triggerId} on={(v) => up(i, { triggerId: v })} ph="trigger ID (comma for several)" w={220} label="Trigger ID" />}
            <Del on={() => on(list.filter((_, j) => j !== i))} what="condition" />
          </div>
          {(c.kind === 'and' || c.kind === 'or' || c.kind === 'not') && <div className="ha-nest"><ConditionList list={c.children} on={(l) => up(i, { children: l })} depth={depth + 1} add="+ Condition in this group" /></div>}
        </div>
      ))}
      <div><button type="button" className="btn ghost sm" onClick={() => on([...list, co({})])}>{add}</button></div>
    </div>
  )
}

// ---------- Actions ----------

const ACTION_GROUPS: { label: string; kinds: ActionKind[] }[] = [
  { label: 'Devices', kinds: ['on', 'off', 'toggle', 'climate', 'scene', 'cover_open', 'cover_close', 'cover_position', 'lock', 'unlock', 'vacuum_start', 'vacuum_dock'] },
  { label: 'Media and messages', kinds: ['notify', 'actionable', 'tts', 'media_play', 'volume', 'source'] },
  { label: 'Helpers', kinds: ['number_set', 'select_option', 'text_set', 'datetime_set', 'counter_inc', 'counter_reset', 'timer_start', 'timer_cancel'] },
  { label: 'Flow', kinds: ['delay', 'wait_trigger', 'wait_template', 'choose', 'if', 'repeat', 'parallel', 'variables', 'stop'] },
  { label: 'Other', kinds: ['script', 'event', 'custom'] },
]
const BLOCKS: ActionKind[] = ['choose', 'if', 'repeat', 'parallel']
const ENTITY_PH: Partial<Record<ActionKind, string>> = {
  on: 'light.hall, light.landing', off: 'light.hall', toggle: 'light.study', climate: 'climate.lounge', scene: 'scene.evening', cover_open: 'cover.garage_door', cover_close: 'cover.garage_door', cover_position: 'cover.bedroom_blind',
  lock: 'lock.front_door', unlock: 'lock.front_door', vacuum_start: 'vacuum.downstairs', vacuum_dock: 'vacuum.downstairs', media_play: 'media_player.kitchen', volume: 'media_player.kitchen', source: 'media_player.lounge_tv', tts: 'media_player.kitchen',
  number_set: 'input_number.target_temp', select_option: 'input_select.house_mode', text_set: 'input_text.status', datetime_set: 'input_datetime.wake_up_time', counter_inc: 'counter.filter_days', counter_reset: 'counter.filter_days', timer_start: 'timer.laundry', timer_cancel: 'timer.laundry',
}
const VALUE_PH: Partial<Record<ActionKind, string>> = { cover_position: 'position 0–100', volume: 'volume 0–1', source: 'source, e.g. HDMI 1', select_option: 'option', text_set: 'text', number_set: 'value', datetime_set: '07:00 or 2027-01-31', timer_start: 'duration 00:05:00 (optional)', media_play: 'media ID or URL', script: 'script name, e.g. announce', event: 'event type' }

function ActionList({ list, on, depth, add = '+ Action' }: { list: Action[]; on: (l: Action[]) => void; depth: number; add?: string }) {
  const up = (i: number, p: Partial<Action>) => on(list.map((x, k) => (k === i ? { ...x, ...p } : x)))
  return (
    <div className="ha-list">
      {list.map((x, i) => <ActionRow key={i} x={x} on={(p) => up(i, p)} onDel={() => on(list.filter((_, j) => j !== i))} depth={depth} />)}
      <div><button type="button" className="btn ghost sm" onClick={() => on([...list, ac({})])}>{add}</button></div>
    </div>
  )
}
function ActionRow({ x, on, onDel, depth }: { x: Action; on: (p: Partial<Action>) => void; onDel: () => void; depth: number }) {
  const deep = depth >= MAX_DEPTH
  const kinds = ACTION_GROUPS.map((g) => ({ ...g, kinds: g.kinds.filter((k) => !deep || !BLOCKS.includes(k) || k === x.kind) }))
  const setOpt = (i: number, p: Partial<ChooseOption>) => on({ options: x.options.map((o, k) => (k === i ? { ...o, ...p } : o)) })
  return (
    <div className={BLOCKS.includes(x.kind) ? 'ha-block' : undefined}>
      <div className="ha-row">
        <select aria-label="Action type" value={x.kind} onChange={(e) => on({ kind: e.target.value as ActionKind })}>{kinds.map((g) => <optgroup key={g.label} label={g.label}>{g.kinds.map((k) => <option key={k} value={k}>{ACTION_LABEL[k]}</option>)}</optgroup>)}</select>
        {ENTITY_PH[x.kind] && <In v={x.entity} on={(v) => on({ entity: v })} ph={ENTITY_PH[x.kind]!} label={x.kind === 'tts' ? 'Media players' : 'Target entity (comma-separate several)'} />}
        {x.kind === 'on' && x.entity.startsWith('light.') && <In v={x.brightness} on={(v) => on({ brightness: v })} ph="brightness %" w={120} />}
        {x.kind === 'climate' && <In v={x.temp} on={(v) => on({ temp: v })} ph="°C" w={80} label="Temperature" />}
        {VALUE_PH[x.kind] && <In v={x.value} on={(v) => on({ value: v })} ph={VALUE_PH[x.kind]!} w={x.kind === 'media_play' ? undefined : 200} label={VALUE_PH[x.kind]!} />}
        {x.kind === 'media_play' && <In v={x.mediaType} on={(v) => on({ mediaType: v })} ph="music" w={110} label="Media content type" />}
        {(x.kind === 'notify' || x.kind === 'actionable') && <><In v={x.target} on={(v) => on({ target: v })} ph="mobile_app_alex_phone" w={210} label="Notify service" /><In v={x.title} on={(v) => on({ title: v })} ph="title" mono={false} w={140} /><In v={x.message} on={(v) => on({ message: v })} ph="message" mono={false} /></>}
        {x.kind === 'tts' && <><In v={x.engine} on={(v) => on({ engine: v })} ph="tts.home_assistant_cloud" w={210} label="TTS engine" /><In v={x.message} on={(v) => on({ message: v })} ph="message" mono={false} /></>}
        {x.kind === 'actionable' && <Area v={x.buttons} on={(v) => on({ buttons: v })} ph={'buttons, one per line:\nCLOSE: Close it'} label="Buttons (ID: Title per line)" rows={2} />}
        {x.kind === 'delay' && <Mins v={x.minutes} on={(n) => on({ minutes: n })} label="for" unit="minutes" />}
        {x.kind === 'custom' && <><In v={x.service} on={(v) => on({ service: v })} ph="vacuum.start" w={200} label="Action name" /><In v={x.entity} on={(v) => on({ entity: v })} ph="target entity (optional)" /><Area v={x.data} on={(v) => on({ data: v })} ph="data, one key: value per line" label="Data" /></>}
        {(x.kind === 'script' || x.kind === 'event' || x.kind === 'variables') && <Area v={x.data} on={(v) => on({ data: v })} ph={x.kind === 'variables' ? 'name: value, one per line' : x.kind === 'script' ? 'fields, one key: value per line' : 'event_data, one key: value per line'} label={x.kind === 'variables' ? 'Variables' : x.kind === 'script' ? 'Fields' : 'Event data'} />}
        {x.kind === 'stop' && <><In v={x.message} on={(v) => on({ message: v })} ph="reason" mono={false} label="Reason" /><label className="ha-for"><input type="checkbox" checked={x.error} onChange={(e) => on({ error: e.target.checked })} /> as an error</label></>}
        {x.kind === 'wait_template' && <In v={x.template} on={(v) => on({ template: v })} ph="{{ is_state('cover.garage_door', 'closed') }}" label="Template" />}
        {(x.kind === 'wait_template' || x.kind === 'wait_trigger' || x.kind === 'actionable') && <><Mins v={x.timeoutMin} on={(n) => on({ timeoutMin: n })} label="timeout" /><label className="ha-for"><input type="checkbox" checked={x.continueOnTimeout} onChange={(e) => on({ continueOnTimeout: e.target.checked })} /> carry on after timeout</label></>}
        {x.kind === 'repeat' && <><select aria-label="Repeat how" value={x.repeat} onChange={(e) => on({ repeat: e.target.value as Action['repeat'] })}><option value="count">a number of times</option><option value="while">while conditions are true</option><option value="until">until conditions are true</option><option value="for_each">for each item in a list</option></select>{x.repeat === 'count' && <In v={x.count} on={(v) => on({ count: v })} ph="3" w={70} label="Times" />}{x.repeat === 'for_each' && <In v={x.items} on={(v) => on({ items: v })} ph="light.a, light.b or {{ template }}" label="Items" />}</>}
        <details className="ha-more"><summary aria-label="More options for this action">⋯</summary>
          <In v={x.alias} on={(v) => on({ alias: v })} ph="label (alias)" mono={false} w={180} label="Label" />
          <label className="ha-for"><input type="checkbox" checked={x.continueOnError} onChange={(e) => on({ continueOnError: e.target.checked })} /> continue on error</label>
          <label className="ha-for"><input type="checkbox" checked={x.disabled} onChange={(e) => on({ disabled: e.target.checked })} /> disabled</label>
        </details>
        <Del on={onDel} what="action" />
      </div>
      {x.kind === 'wait_trigger' && <div className="ha-nest"><TriggerRow t={x.waitTrigger} on={(p) => on({ waitTrigger: { ...x.waitTrigger, ...p } })} /></div>}
      {x.kind === 'if' && <div className="ha-nest">
        <p className="ha-label">If all of these are true</p><ConditionList list={x.conds} on={(l) => on({ conds: l })} depth={1} />
        <p className="ha-label">Then</p><ActionList list={x.then} on={(l) => on({ then: l })} depth={depth + 1} />
        <p className="ha-label">Else (optional)</p><ActionList list={x.else} on={(l) => on({ else: l })} depth={depth + 1} add="+ Else action" />
      </div>}
      {x.kind === 'choose' && <div className="ha-nest">
        {x.options.map((o, i) => (
          <div key={i} className="ha-option">
            <p className="ha-label">Option {i + 1}: when <button type="button" className="linkish" onClick={() => on({ options: x.options.filter((_, j) => j !== i) })}>remove option</button></p>
            <ConditionList list={o.conds} on={(l) => setOpt(i, { conds: l })} depth={1} />
            <p className="ha-label">run</p><ActionList list={o.actions} on={(l) => setOpt(i, { actions: l })} depth={depth + 1} />
          </div>
        ))}
        <button type="button" className="btn ghost sm" onClick={() => on({ options: [...x.options, { conds: [co({ kind: 'trigger' })], actions: [ac({})] }] })}>+ Option</button>
        <p className="ha-label">Default, if no option matches (optional)</p><ActionList list={x.dflt} on={(l) => on({ dflt: l })} depth={depth + 1} add="+ Default action" />
      </div>}
      {x.kind === 'repeat' && <div className="ha-nest">
        {(x.repeat === 'while' || x.repeat === 'until') && <><p className="ha-label">{x.repeat === 'while' ? 'While' : 'Until'} all of these are true</p><ConditionList list={x.conds} on={(l) => on({ conds: l })} depth={1} /></>}
        <p className="ha-label">Repeat these{x.repeat === 'for_each' ? ' (use {{ repeat.item }})' : ''}</p><ActionList list={x.seq} on={(l) => on({ seq: l })} depth={depth + 1} />
      </div>}
      {x.kind === 'parallel' && <div className="ha-nest"><p className="ha-label">Run all of these at the same time</p><ActionList list={x.seq} on={(l) => on({ seq: l })} depth={depth + 1} /></div>}
    </div>
  )
}

// ---------- Flow view ----------

function FlowView({ a }: { a: Automation }) {
  const f = flow(a)
  const cols = [{ title: 'When', items: f.triggers }, { title: 'Only if', items: f.conditions.length ? f.conditions : ['always'] }, { title: 'Then', items: f.actions }]
  const rows = Math.max(1, ...cols.map((c) => c.items.length))
  const W = 760, colW = 220, gap = 50, boxH = 34, top = 30, H = top + rows * (boxH + 8) + 10
  const cut = (s: string) => (s.length > 30 ? `${s.slice(0, 29)}…` : s)
  return (
    <figure className="ha-flow" tabIndex={0} aria-label="Flow of this automation">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Flow: ${summary(a)}`}>
        {cols.map((c, ci) => {
          const x = ci * (colW + gap)
          return (
            <g key={c.title}>
              <text x={x} y={18} className="ha-flow-h">{c.title}</text>
              {c.items.map((it, i) => (
                <g key={i}>
                  <rect x={x} y={top + i * (boxH + 8)} width={colW} height={boxH} rx={6} className={`ha-flow-box c${ci}`} />
                  <text x={x + 10} y={top + i * (boxH + 8) + 21} className="ha-flow-t"><title>{it}</title>{cut(it)}</text>
                </g>
              ))}
              {ci < 2 && <path d={`M ${x + colW + 6} ${top + boxH / 2} h ${gap - 14}`} className="ha-flow-arrow" markerEnd="url(#ha-arrow)" />}
            </g>
          )
        })}
        <defs><marker id="ha-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" className="ha-flow-head" /></marker></defs>
      </svg>
    </figure>
  )
}

// ---------- Selectors, script fields and blueprint inputs ----------

function SelectorEditor({ s, on }: { s: Selector; on: (p: Partial<Selector>) => void }) {
  return (
    <div className="ha-row">
      <select aria-label="Selector" value={s.kind} onChange={(e) => on({ kind: e.target.value as Selector['kind'] })}>{(Object.keys(SELECTOR_LABEL) as Selector['kind'][]).map((k) => <option key={k} value={k}>{SELECTOR_LABEL[k]}</option>)}</select>
      {(s.kind === 'entity' || s.kind === 'target') && <In v={s.domain} on={(v) => on({ domain: v })} ph="domain, e.g. light" w={150} label="Only this domain (optional)" />}
      {s.kind === 'entity' && <In v={s.deviceClass} on={(v) => on({ deviceClass: v })} ph="device class, e.g. motion" w={170} label="Only this device class (optional)" />}
      {s.kind === 'number' && <><In v={s.min} on={(v) => on({ min: v })} ph="min" w={70} label="Minimum" /><In v={s.max} on={(v) => on({ max: v })} ph="max" w={70} label="Maximum" /><In v={s.step} on={(v) => on({ step: v })} ph="step" w={70} label="Step" /><In v={s.unit} on={(v) => on({ unit: v })} ph="unit" w={70} label="Unit (optional)" />
        <label className="ha-check"><input type="checkbox" checked={s.slider} onChange={(e) => on({ slider: e.target.checked })} /> slider</label></>}
      {s.kind === 'select' && <Area v={s.options} on={(v) => on({ options: v })} ph={'Options, one per line'} label="Dropdown options, one per line" />}
      {(s.kind === 'entity' || s.kind === 'select') && <label className="ha-check"><input type="checkbox" checked={s.multiple} onChange={(e) => on({ multiple: e.target.checked })} /> several</label>}
      {s.kind === 'text' && <label className="ha-check"><input type="checkbox" checked={s.multiline} onChange={(e) => on({ multiline: e.target.checked })} /> several lines</label>}
    </div>
  )
}

function FieldRow({ f, on, onDel }: { f: ScriptField; on: (p: Partial<ScriptField>) => void; onDel: () => void }) {
  return (
    <div className="ha-card">
      <div className="ha-row">
        <In v={f.key} on={(v) => on({ key: v })} ph="key, e.g. message" w={150} label="Field key (used as {{ key }})" />
        <In v={f.name} on={(v) => on({ name: v })} ph="Name shown in the UI" mono={false} w={190} label="Field name" />
        <In v={f.description} on={(v) => on({ description: v })} ph="Description (optional)" mono={false} label="Field description" />
        <Del on={onDel} what="field" />
      </div>
      <div className="ha-row">
        <label className="ha-check"><input type="checkbox" checked={f.required} onChange={(e) => on({ required: e.target.checked })} /> required</label>
        <In v={f.dflt} on={(v) => on({ dflt: v })} ph="default (optional)" w={220} label="Default (fills in the UI form)" />
        <In v={f.example} on={(v) => on({ example: v })} ph="example (optional)" mono={false} w={200} label="Example" />
      </div>
      <SelectorEditor s={f.selector} on={(p) => on({ selector: { ...f.selector, ...p } })} />
    </div>
  )
}

function InputRow({ i, values, on, onDel }: { i: BpInput; values: string[]; on: (p: Partial<BpInput>) => void; onDel: () => void }) {
  return (
    <div className="ha-card">
      <div className="ha-row">
        <In v={i.value} on={(v) => on({ value: v })} ph="value to replace, e.g. light.hall" w={240} label="Value in the automation that this input replaces" />
        <In v={i.key} on={(v) => on({ key: v })} ph="key, e.g. motion_sensor" w={170} label="Input key (used as !input key)" />
        <In v={i.name} on={(v) => on({ name: v })} ph="Name shown in the UI" mono={false} w={180} label="Input name" />
        <Del on={onDel} what="input" />
      </div>
      {!!values.length && !values.includes(i.value) && <p className="ha-values">Values in the automation: {values.slice(0, 12).map((v) => <button key={v} type="button" className="linkish mono" onClick={() => on({ value: v })}>{v}</button>).reduce<React.ReactNode[]>((acc, x, k) => (k ? [...acc, ', ', x] : [x]), [])}</p>}
      <div className="ha-row">
        <In v={i.description} on={(v) => on({ description: v })} ph="Description (optional)" mono={false} label="Input description" />
        <label className="ha-check"><input type="checkbox" checked={i.dflt} onChange={(e) => on({ dflt: e.target.checked })} /> use the current value as the default</label>
      </div>
      <SelectorEditor s={i.selector} on={(p) => on({ selector: { ...i.selector, ...p } })} />
    </div>
  )
}

// ---------- The tool ----------

export default function HomeAssistant(_: ToolProps) {
  // Entity names describe your home, so they're kept in this browser only.
  const [st, setSt, clear] = useLocalDraft<St>(TOOL, INIT)
  const [tab, setTab] = useState<Tab>('auto')
  const a = normalise(st.a)
  const sc = normaliseScript(st.script ?? EMPTY_SCRIPT)
  const setS = (p: Partial<Script>) => setSt({ ...st, script: { ...sc, ...p } })
  const upF = (i: number, p: Partial<ScriptField>) => setS({ fields: sc.fields.map((x, k) => (k === i ? { ...x, ...p } : x)) })
  const bp = { inputs: (st.bp?.inputs ?? []).map(inp), meta: { ...EMPTY_META, ...st.bp?.meta } }
  const setBp = (p: Partial<typeof bp>) => setSt({ ...st, bp: { ...bp, ...p } })
  const upI = (i: number, p: Partial<BpInput>) => setBp({ inputs: bp.inputs.map((x, k) => (k === i ? { ...x, ...p } : x)) })
  const values = candidateValues(a)
  const setA = (p: Partial<Automation>) => setSt({ ...st, a: { ...a, ...p } })
  const upT = (i: number, p: Partial<Trigger>) => setA({ triggers: a.triggers.map((x, k) => (k === i ? { ...x, ...p } : x)) })
  const c = checks(a)
  const groups = [...new Set(EXAMPLES.map((e) => e.group))]
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setSt({ ...st, a: EXAMPLES[0]!.a })} onClear={clear}>
        <select aria-label="Start from an example" value="" onChange={(e) => { const p = EXAMPLES.find((x) => x.key === e.target.value); if (p) { setSt({ ...st, a: p.a }); setTab('auto') } }}>
          <option value="">Start from one of {EXAMPLES.length} examples…</option>
          {groups.map((g) => <optgroup key={g} label={g}>{EXAMPLES.filter((x) => x.group === g).map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</optgroup>)}
        </select>
      </ToolBar>
      <Segmented label="What to build" value={tab} onChange={setTab} options={[{ value: 'auto', label: 'Automation' }, { value: 'script', label: 'Script' }, { value: 'blueprint', label: 'Blueprint' }, { value: 'sensor', label: 'Template sensor' }, { value: 'helper', label: 'Helper' }]} />

      {tab === 'auto' && (
        <>
          <div className="tool-grid">
            <Field label="Name">{(id) => <input id={id} value={a.alias} onChange={(e) => setA({ alias: e.target.value })} />}</Field>
            <Field label="Mode" hint="What happens if it triggers again while still running">{(id) => <select id={id} value={a.mode} onChange={(e) => setA({ mode: e.target.value as Automation['mode'] })}><option value="single">single: ignore new triggers</option><option value="restart">restart: start again</option><option value="queued">queued: run one after another</option><option value="parallel">parallel: run at the same time</option></select>}</Field>
            {(a.mode === 'queued' || a.mode === 'parallel') && <Field label="Max runs" hint="How many can queue or run at once (default 10)">{(id) => <input id={id} className="mono" value={a.max} onChange={(e) => setA({ max: e.target.value })} placeholder="10" />}</Field>}
          </div>
          <Field label="Description">{(id) => <input id={id} value={a.description} onChange={(e) => setA({ description: e.target.value })} />}</Field>
          <p className="ha-summary">{summary(a)}</p>

          <h3>When (triggers)</h3>
          <div className="ha-list">{a.triggers.map((t, i) => <TriggerRow key={i} t={t} on={(p) => upT(i, p)} onDel={() => setA({ triggers: a.triggers.filter((_, j) => j !== i) })} />)}</div>
          <button type="button" className="btn ghost sm" onClick={() => setA({ triggers: [...a.triggers, tr({})] })}>+ Trigger</button>
          <p className="muted small">Device triggers aren’t offered: their YAML holds device IDs that only your Home Assistant knows. Add them in the automation editor, or use a state trigger on the device’s entity.</p>

          <h3>Only if (conditions)</h3>
          <ConditionList list={a.conditions} on={(l) => setA({ conditions: l })} depth={0} />

          <h3>Then (actions)</h3>
          <ActionList list={a.actions} on={(l) => setA({ actions: l })} depth={0} />

          <h3>Flow</h3>
          <FlowView a={a} />

          <h3>Checks</h3>
          <ul className="itb-checks">{c.map((x, i) => <li key={i} className={x.level}>{x.text}</li>)}</ul>
          <OutputBox tool={TOOL} label="automations.yaml" value={automationYaml(a)} filename="automation.yaml" mime="text/yaml" minRows={14} />
        </>
      )}

      {tab === 'script' && (
        <>
          <Field label="Start from">{(id) => <select id={id} value="" onChange={(e) => { const x = SCRIPT_EXAMPLES.find((y) => y.key === e.target.value); if (x) setSt({ ...st, script: x.s }) }}><option value="">Choose an example script…</option>{SCRIPT_EXAMPLES.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>}</Field>
          <div className="tool-grid">
            <Field label="Name">{(id) => <input id={id} value={sc.alias} onChange={(e) => setS({ alias: e.target.value })} />}</Field>
            <Field label="Script ID" hint={`Called as script.${scriptId(sc)}`}>{(id) => <input id={id} className="mono" value={sc.id} placeholder={scriptId(sc)} onChange={(e) => setS({ id: e.target.value })} />}</Field>
            <Field label="Icon" hint="mdi:…">{(id) => <input id={id} className="mono" value={sc.icon} placeholder="mdi:script-text" onChange={(e) => setS({ icon: e.target.value })} />}</Field>
            <Field label="Mode" hint="What happens if it’s called again while running">{(id) => <select id={id} value={sc.mode} onChange={(e) => setS({ mode: e.target.value as Script['mode'] })}><option value="single">single: ignore new calls</option><option value="restart">restart: start again</option><option value="queued">queued: run one after another</option><option value="parallel">parallel: run at the same time</option></select>}</Field>
            {(sc.mode === 'queued' || sc.mode === 'parallel') && <Field label="Max runs" hint="Default 10">{(id) => <input id={id} className="mono" value={sc.max} onChange={(e) => setS({ max: e.target.value })} placeholder="10" />}</Field>}
          </div>
          <Field label="Description">{(id) => <input id={id} value={sc.description} onChange={(e) => setS({ description: e.target.value })} />}</Field>
          <p className="ha-summary">{scriptSummary(sc)}</p>

          <h3>Fields (what callers pass in)</h3>
          <div className="ha-list">{sc.fields.map((f, i) => <FieldRow key={i} f={f} on={(p) => upF(i, p)} onDel={() => setS({ fields: sc.fields.filter((_, j) => j !== i) })} />)}</div>
          <button type="button" className="btn ghost sm" onClick={() => setS({ fields: [...sc.fields, fld({ key: `field_${sc.fields.length + 1}`, selector: sel({ kind: 'text' }) })] })}>+ Field</button>
          <p className="muted small">Use a field in the actions as a template, such as {'{{ message }}'}. A default only fills in the form in the UI; if callers may leave a field out, add | default(…) where you use it.</p>

          <h3>Actions</h3>
          <ActionList list={sc.actions} on={(l) => setS({ actions: l })} depth={0} />

          <h3>Checks</h3>
          <ul className="itb-checks">{scriptChecks(sc).map((x, i) => <li key={i} className={x.level}>{x.text}</li>)}</ul>
          <OutputBox tool={TOOL} label="scripts.yaml" value={scriptYaml(sc)} filename={`${scriptId(sc)}.yaml`} mime="text/yaml" minRows={14} />
        </>
      )}

      {tab === 'blueprint' && (
        <>
          <p>Turns the automation on the Automation tab into a blueprint others can reuse. Each input replaces one exact value (an entity, a number, a time) wherever the automation uses it.</p>
          <p className="ha-summary">{summary(a)} <button type="button" className="linkish" onClick={() => setTab('auto')}>Edit the automation</button></p>
          <div className="tool-grid">
            <Field label="Blueprint name">{(id) => <input id={id} value={bp.meta.name} placeholder={a.alias || 'Motion-activated light'} onChange={(e) => setBp({ meta: { ...bp.meta, name: e.target.value } })} />}</Field>
            <Field label="Author" hint="Also the folder it goes in">{(id) => <input id={id} value={bp.meta.author} placeholder="Contoso" onChange={(e) => setBp({ meta: { ...bp.meta, author: e.target.value } })} />}</Field>
            <Field label="Minimum Home Assistant version" hint="Optional, such as 2024.10.0">{(id) => <input id={id} className="mono" value={bp.meta.minVersion} onChange={(e) => setBp({ meta: { ...bp.meta, minVersion: e.target.value } })} />}</Field>
          </div>
          <Field label="Description" hint="Shown when someone picks the blueprint. Defaults to the automation’s">{(id) => <input id={id} value={bp.meta.description} placeholder={a.description} onChange={(e) => setBp({ meta: { ...bp.meta, description: e.target.value } })} />}</Field>
          <Field label="Source URL (optional)" hint="Where the raw YAML is shared, such as a GitHub file, so others can import it and get updates">{(id) => <input id={id} className="mono" value={bp.meta.sourceUrl} placeholder="https://github.com/…/motion_light.yaml" onChange={(e) => setBp({ meta: { ...bp.meta, sourceUrl: e.target.value } })} />}</Field>

          <h3>Inputs</h3>
          <div className="ha-list">{bp.inputs.map((x, i) => <InputRow key={i} i={x} values={values} on={(p) => upI(i, p)} onDel={() => setBp({ inputs: bp.inputs.filter((_, j) => j !== i) })} />)}</div>
          <div className="ha-row">
            <button type="button" className="btn ghost sm" onClick={() => setBp({ inputs: [...bp.inputs, inp({ key: `input_${bp.inputs.length + 1}` })] })}>+ Input</button>
            <button type="button" className="btn ghost sm" onClick={() => setBp({ inputs: suggestInputs(a) })}>Suggest inputs from the automation’s entities</button>
          </div>

          <h3>Checks</h3>
          <ul className="itb-checks">{blueprintChecks(a, bp.inputs, bp.meta).map((x, i) => <li key={i} className={x.level}>{x.text}</li>)}</ul>
          <OutputBox tool={TOOL} label="Blueprint" value={blueprintYaml(a, bp.inputs, bp.meta)} filename={blueprintPath(bp.meta, a).split('/').pop()!} mime="text/yaml" minRows={16} />
          <p className="muted small">To use it, save the file as <code className="ha-path">{blueprintPath(bp.meta, a)}</code> in your Home Assistant configuration, reload automations, then create an automation from the blueprint. To share it, put the file somewhere public (a GitHub file or gist) and set the source URL, so others can import it from the link.</p>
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
      <p className="note">
        Uses the current automation syntax (triggers, conditions and actions, with “action:” instead of “service:”, introduced in Home Assistant 2024.10) and the newer sun and zone triggers and conditions, checked against Home Assistant {CHECKED_RELEASE}. Older releases need the old keys. Scripts use fields and selectors as the scripts integration documents them, and blueprints follow the blueprint schema with !input references. You can also paste the YAML into the automation or script editor’s “Edit in YAML” view. Last checked {LAST_CHECKED}. Saved in this browser only. For ESP32 sensors to feed it, use the <Link href="/apps/esphome-builder">ESPHome config builder</Link>.
        <SourceLinks sources={SOURCES} />
      </p>
    </div>
  )
}
