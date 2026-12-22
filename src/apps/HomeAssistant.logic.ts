// Home Assistant YAML: automations (current triggers/conditions/actions syntax, including the purpose-specific
// sun and zone triggers and conditions), template sensors and helpers, with entity and logic checks.
// Every key here was checked against home-assistant.io in December 2026 (SOURCES); nothing is from memory.

import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
/** The release the syntax was checked against. */
export const CHECKED_RELEASE = '2026.12'

export const SOURCES: Source[] = [
  { label: 'Automation triggers (home-assistant.io)', url: 'https://www.home-assistant.io/docs/automation/trigger/' },
  { label: 'Conditions (home-assistant.io)', url: 'https://www.home-assistant.io/docs/scripts/conditions/' },
  { label: 'Script building blocks: choose, if, repeat, wait, parallel, stop, variables (home-assistant.io)', url: 'https://www.home-assistant.io/building-blocks/' },
  { label: 'Automation building blocks: continue_on_error and enabled (home-assistant.io)', url: 'https://www.home-assistant.io/docs/automation/building-blocks/' },
  { label: 'Actionable notifications (Home Assistant Companion docs)', url: 'https://companion.home-assistant.io/docs/notifications/actionable-notifications/' },
  { label: 'Text-to-speech: tts.speak (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/tts/' },
  { label: 'Calendar trigger (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/calendar/' },
  { label: 'Scripts: calling a script with fields (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/script/' },
  { label: 'Blueprint schema: inputs and !input (home-assistant.io)', url: 'https://www.home-assistant.io/docs/blueprint/schema/' },
  { label: 'Selectors (home-assistant.io)', url: 'https://www.home-assistant.io/docs/blueprint/selectors/' },
  { label: 'Template entities (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/template/' },
  { label: 'Templating: filters and functions (home-assistant.io)', url: 'https://www.home-assistant.io/docs/configuration/templating/' },
  { label: 'Number helper, input_number (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/input_number/' },
  { label: 'Schedule helper (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/schedule/' },
  { label: 'Group (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/group/' },
  { label: 'Utility meter (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/utility_meter/' },
  { label: 'Integral sensor (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/integration/' },
  { label: 'Statistics sensor (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/statistics/' },
  { label: 'History stats (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/history_stats/' },
  { label: 'Trend sensor (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/trend/' },
  { label: 'Dashboards: sections view (home-assistant.io)', url: 'https://www.home-assistant.io/dashboards/sections/' },
  { label: 'Tile card and card features (home-assistant.io)', url: 'https://www.home-assistant.io/dashboards/features/' },
  { label: 'Conditional card and visibility conditions (home-assistant.io)', url: 'https://www.home-assistant.io/dashboards/conditional/' },
  { label: 'Gauge card (home-assistant.io)', url: 'https://www.home-assistant.io/dashboards/gauge/' },
  { label: 'Statistics graph card (home-assistant.io)', url: 'https://www.home-assistant.io/dashboards/statistics-graph/' },
  { label: 'Energy cards (home-assistant.io)', url: 'https://www.home-assistant.io/dashboards/energy/' },
  { label: 'Packages (home-assistant.io)', url: 'https://www.home-assistant.io/docs/configuration/packages/' },
  { label: 'Recorder (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/recorder/' },
  { label: 'HTTP: now set in the UI (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/http/' },
  { label: 'MQTT sensor (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/sensor.mqtt/' },
  { label: 'RESTful sensor (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/sensor.rest/' },
  { label: 'Command line and shell commands (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/command_line/' },
  { label: 'HomeKit Bridge (home-assistant.io)', url: 'https://www.home-assistant.io/integrations/homekit/' },
]

// ---------- Model ----------

export type TriggerKind = 'state' | 'numeric' | 'time' | 'sun' | 'elevation' | 'pattern' | 'mqtt' | 'ha' | 'zone' | 'template' | 'event' | 'webhook' | 'calendar' | 'tag' | 'conversation'
export type Trigger = {
  kind: TriggerKind
  /** Trigger ID (`id:`), for "Triggered by" conditions and choose options. */
  id: string
  entity: string; to: string; from: string; notTo: string; notFrom: string; attribute: string
  above: string; below: string; valueTemplate: string; forMin: number
  /** Time trigger: HH:MM, or an input_datetime / timestamp sensor entity. */
  at: string; weekdays: string
  event: 'sunset' | 'sunrise'; offset: string
  minutes: string
  topic: string; payload: string
  haEvent: 'start' | 'shutdown'
  zone: string; zoneEvent: 'enter' | 'leave'
  template: string
  eventType: string; eventData: string
  webhookId: string; methods: string; localOnly: boolean
  calEvent: 'start' | 'end'
  tagId: string
  /** Conversation sentences, one per line. */
  sentences: string
}
export type ConditionKind = 'state' | 'numeric' | 'time' | 'sun' | 'zone' | 'template' | 'trigger' | 'and' | 'or' | 'not'
export type Condition = {
  kind: ConditionKind
  entity: string; state: string; attribute: string; forMin: number
  above: string; below: string
  after: string; before: string; weekdays: string
  /** is_up / is_set are the current purpose-specific conditions; after_sunset / before_sunrise use the older `sun` condition. */
  sun: 'is_up' | 'is_set' | 'after_sunset' | 'before_sunrise' | 'daylight'
  zone: string
  template: string
  triggerId: string
  /** For and / or / not. */
  children: Condition[]
}
export type ActionKind =
  | 'on' | 'off' | 'toggle' | 'notify' | 'actionable' | 'climate' | 'scene' | 'delay' | 'custom'
  | 'cover_open' | 'cover_close' | 'cover_position' | 'lock' | 'unlock'
  | 'media_play' | 'volume' | 'source' | 'tts' | 'vacuum_start' | 'vacuum_dock'
  | 'number_set' | 'select_option' | 'text_set' | 'datetime_set' | 'counter_inc' | 'counter_reset' | 'timer_start' | 'timer_cancel'
  | 'script' | 'event' | 'variables' | 'stop' | 'wait_template' | 'wait_trigger'
  | 'choose' | 'if' | 'repeat' | 'parallel'
export type ChooseOption = { conds: Condition[]; actions: Action[] }
export type Action = {
  kind: ActionKind
  alias: string
  entity: string; brightness: string; message: string; title: string; target: string; temp: string; minutes: number
  service: string; data: string
  /** The one value most actions need: position, volume, source, option, text, number, duration, media ID, script name, event type. */
  value: string
  mediaType: string
  /** TTS engine entity (tts.*). */
  engine: string
  template: string; timeoutMin: number; continueOnTimeout: boolean
  repeat: 'count' | 'while' | 'until' | 'for_each'; count: string; items: string
  error: boolean
  /** Actionable notification buttons, one "ID: Title" per line. */
  buttons: string
  waitTrigger: Trigger
  conds: Condition[]
  then: Action[]; else: Action[]
  options: ChooseOption[]; dflt: Action[]
  seq: Action[]
  continueOnError: boolean; disabled: boolean
}
export type Automation = { alias: string; description: string; mode: 'single' | 'restart' | 'queued' | 'parallel'; max: string; triggers: Trigger[]; conditions: Condition[]; actions: Action[] }

const TRIGGER_DEFAULTS: Trigger = {
  kind: 'state', id: '', entity: '', to: '', from: '', notTo: '', notFrom: '', attribute: '', above: '', below: '', valueTemplate: '', forMin: 0,
  at: '07:00', weekdays: '', event: 'sunset', offset: '', minutes: '/5', topic: '', payload: '', haEvent: 'start', zone: 'zone.home', zoneEvent: 'enter',
  template: '', eventType: '', eventData: '', webhookId: '', methods: '', localOnly: true, calEvent: 'start', tagId: '', sentences: '',
}
export const tr = (p: Partial<Trigger>): Trigger => ({ ...TRIGGER_DEFAULTS, ...p })
export const co = (p: Partial<Condition>): Condition => ({
  kind: 'state', entity: '', state: 'on', attribute: '', forMin: 0, above: '', below: '', after: '22:00', before: '06:00', weekdays: '', sun: 'after_sunset',
  zone: 'zone.home', template: '', triggerId: '', children: [], ...p,
})
export const ac = (p: Partial<Action>): Action => ({
  kind: 'on', alias: '', entity: '', brightness: '', message: '', title: '', target: 'notify', temp: '', minutes: 1, service: '', data: '', value: '', mediaType: 'music', engine: '',
  template: '', timeoutMin: 0, continueOnTimeout: true, repeat: 'count', count: '3', items: '', error: false, buttons: '', waitTrigger: tr({}),
  conds: [], then: [], else: [], options: [], dflt: [], seq: [], continueOnError: false, disabled: false, ...p,
})

/** Bring an automation saved by an older version of the tool (or a partial one) up to the current shape. */
export function normalise(a: Partial<Automation>): Automation {
  const nc = (c: Partial<Condition>): Condition => { const x = co(c); return { ...x, sun: x.sun === 'daylight' ? 'is_up' : x.sun, children: (x.children ?? []).map(nc) } }
  const na = (x: Partial<Action>): Action => {
    const y = ac(x)
    return { ...y, waitTrigger: tr(y.waitTrigger ?? {}), conds: (y.conds ?? []).map(nc), then: (y.then ?? []).map(na), else: (y.else ?? []).map(na), options: (y.options ?? []).map((o) => ({ conds: (o.conds ?? []).map(nc), actions: (o.actions ?? []).map(na) })), dflt: (y.dflt ?? []).map(na), seq: (y.seq ?? []).map(na) }
  }
  return { alias: a.alias ?? '', description: a.description ?? '', mode: a.mode ?? 'single', max: a.max ?? '', triggers: (a.triggers ?? []).map((t) => tr(t)), conditions: (a.conditions ?? []).map(nc), actions: (a.actions ?? []).map(na) }
}

// ---------- A small YAML writer ----------

/** Raw YAML lines (the "Other action" data box), written as typed. */
export class Raw { constructor(public lines: string[]) {} }
/** A tagged scalar written as-is, such as `!input motion_entity` in a blueprint. */
export class Tag { constructor(public text: string) {} }
export type Y = string | number | boolean | null | Y[] | M | Raw | Tag
/** A YAML mapping; keys set to undefined are left out. */
export type M = { [k: string]: Y | undefined }

// YAML scalar quoting: anything YAML might reinterpret gets quoted.
export function q(v: string): string {
  if (v === '') return "''"
  if (/^(on|off|yes|no|true|false|y|n|null|~)$/i.test(v) || /^[-+]?(\d[\d_]*\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(v) || /^\d{1,2}:\d{2}(:\d{2})?$/.test(v) || /[:#{}[\],&*!|>'"%@`]/.test(v) || /^\s|\s$/.test(v) || /^[-?]/.test(v)) return `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
  return v
}
const scalar = (v: string | number | boolean | null | Tag) => (v instanceof Tag ? v.text : v === null ? 'null' : typeof v === 'string' ? q(v) : String(v))
const isBlock = (v: Y) => v instanceof Raw || Array.isArray(v) || (v !== null && typeof v === 'object' && !(v instanceof Tag))

function emit(v: Y, indent: number): string[] {
  const pad = ' '.repeat(indent)
  if (v instanceof Raw) return v.lines.map((l) => pad + l)
  if (Array.isArray(v)) {
    return v.flatMap((item) => {
      if (!isBlock(item)) return [`${pad}- ${scalar(item as string | Tag)}`]
      const inner = emit(item, indent + 2)
      return inner.length ? [`${pad}- ${inner[0]!.slice(indent + 2)}`, ...inner.slice(1)] : [`${pad}- {}`]
    })
  }
  if (v !== null && typeof v === 'object') {
    return Object.entries(v).filter(([, val]) => val !== undefined).flatMap(([k, val0]) => {
      const val = val0 as Y
      if (Array.isArray(val) && !val.length) return [`${pad}${k}: []`]
      if (isBlock(val)) return [`${pad}${k}:`, ...emit(val, indent + 2)]
      return [`${pad}${k}: ${scalar(val as string | Tag)}`]
    })
  }
  return [pad + scalar(v as string | Tag)]
}
export const toYaml = (v: Y) => emit(v, 0).join('\n')

// ---------- Helpers ----------

const hhmm = (t: string) => (/^\d{1,2}:\d{2}$/.test(t) ? `${t.padStart(5, '0')}:00` : t)
const domainOf = (e: string) => e.split('.')[0] ?? ''
export const entities = (e: string) => e.split(',').map((x) => x.trim()).filter(Boolean)
const one = (e: string): Y => { const l = entities(e); return l.length > 1 ? l : (l[0] ?? '') }
const list = (s: string): string[] => s.split(',').map((x) => x.trim()).filter(Boolean)
/** A number if it looks like one, else the text (so YAML gets 30, not "30"). */
export const num = (s: string): string | number => (/^-?\d+(\.\d+)?$/.test(s.trim()) ? Number(s) : s)
const isTemplate = (s: string) => /\{\{|\{%/.test(s)
const dur = (min: number): Y => ({ minutes: min })
export const kv = (text: string): Raw | null => { const l = text.split('\n').filter((x) => x.trim()); return l.length ? new Raw(l) : null }
const weekdays = (s: string) => list(s).map((d) => d.toLowerCase().slice(0, 3))
const target = (e: string) => ({ target: { entity_id: one(e) } })
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'automation'
/** Actionable notification buttons: "ID: Title" per line. */
export const buttonsOf = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf(':'); return i > 0 ? { id: l.slice(0, i).trim(), title: l.slice(i + 1).trim() } : { id: slug(l).toUpperCase(), title: l } })

// ---------- Triggers ----------

export function triggerY(t: Trigger): M {
  const id = t.id.trim() ? { id: t.id.trim() } : {}
  const forY = t.forMin ? { for: dur(t.forMin) } : {}
  switch (t.kind) {
    case 'state': return {
      trigger: 'state', entity_id: one(t.entity), ...(t.attribute ? { attribute: t.attribute } : {}),
      ...(t.from ? { from: t.from === 'null' ? null : t.from } : t.notFrom ? { not_from: list(t.notFrom).length > 1 ? list(t.notFrom) : t.notFrom } : {}),
      ...(t.to ? { to: t.to === 'null' ? null : t.to } : t.notTo ? { not_to: list(t.notTo).length > 1 ? list(t.notTo) : t.notTo } : {}),
      ...forY, ...id,
    }
    case 'numeric': return {
      trigger: 'numeric_state', entity_id: one(t.entity), ...(t.attribute ? { attribute: t.attribute } : {}), ...(t.valueTemplate ? { value_template: t.valueTemplate } : {}),
      ...(t.above ? { above: num(t.above) } : {}), ...(t.below ? { below: num(t.below) } : {}), ...forY, ...id,
    }
    case 'time': return { trigger: 'time', at: t.at.includes('.') ? t.at.trim() : hhmm(t.at), ...(t.weekdays ? { weekday: weekdays(t.weekdays) } : {}), ...id }
    case 'sun': return { trigger: `sun.${t.event}`, ...(t.offset ? { options: { offset: t.offset } } : {}), ...id }
    case 'elevation': return { trigger: 'numeric_state', entity_id: 'sun.sun', attribute: 'elevation', ...(t.above ? { above: num(t.above) } : {}), ...(t.below ? { below: num(t.below) } : {}), ...id }
    case 'pattern': return { trigger: 'time_pattern', minutes: t.minutes, ...id }
    case 'mqtt': return { trigger: 'mqtt', topic: t.topic, ...(t.payload ? { payload: t.payload } : {}), ...(t.valueTemplate ? { value_template: t.valueTemplate } : {}), ...id }
    case 'ha': return { trigger: 'homeassistant', event: t.haEvent, ...id }
    case 'zone': return { trigger: t.zoneEvent === 'enter' ? 'zone.entered' : 'zone.left', target: { entity_id: one(t.entity) }, options: { zone: t.zone, ...forY }, ...id }
    case 'template': return { trigger: 'template', value_template: t.template, ...forY, ...id }
    case 'event': { const d = kv(t.eventData); return { trigger: 'event', event_type: t.eventType, ...(d ? { event_data: d } : {}), ...id } }
    case 'webhook': {
      const m = list(t.methods.toUpperCase())
      const isDefault = !m.length || (m.length === 2 && m.includes('POST') && m.includes('PUT'))
      return { trigger: 'webhook', webhook_id: t.webhookId, ...(isDefault ? {} : { allowed_methods: m }), ...(t.localOnly ? {} : { local_only: false }), ...id }
    }
    case 'calendar': return { trigger: 'calendar', event: t.calEvent, entity_id: t.entity, ...(t.offset ? { offset: t.offset } : {}), ...id }
    case 'tag': return { trigger: 'tag', tag_id: t.tagId, ...id }
    case 'conversation': { const s = t.sentences.split('\n').map((x) => x.trim()).filter(Boolean); return { trigger: 'conversation', command: s.length > 1 ? s : (s[0] ?? ''), ...id } }
  }
}

// ---------- Conditions ----------

export function conditionY(c: Condition): M {
  switch (c.kind) {
    case 'state': return { condition: 'state', entity_id: one(c.entity), ...(c.attribute ? { attribute: c.attribute } : {}), state: list(c.state).length > 1 ? list(c.state) : c.state, ...(c.forMin && !c.attribute ? { for: dur(c.forMin) } : {}) }
    case 'numeric': return { condition: 'numeric_state', entity_id: one(c.entity), ...(c.attribute ? { attribute: c.attribute } : {}), ...(c.above ? { above: num(c.above) } : {}), ...(c.below ? { below: num(c.below) } : {}) }
    case 'time': return { condition: 'time', ...(c.after ? { after: c.after.includes('.') ? c.after : hhmm(c.after) } : {}), ...(c.before ? { before: c.before.includes('.') ? c.before : hhmm(c.before) } : {}), ...(c.weekdays ? { weekday: weekdays(c.weekdays) } : {}) }
    case 'sun': return c.sun === 'is_up' || c.sun === 'daylight' ? { condition: 'sun.is_up' } : c.sun === 'is_set' ? { condition: 'sun.is_set' } : c.sun === 'after_sunset' ? { condition: 'sun', after: 'sunset' } : { condition: 'sun', before: 'sunrise' }
    case 'zone': return { condition: 'zone.in_zone', target: { entity_id: one(c.entity) }, options: { zone: c.zone } }
    case 'template': return { condition: 'template', value_template: c.template }
    case 'trigger': { const ids = list(c.triggerId); return { condition: 'trigger', id: ids.length > 1 ? ids : (ids[0] ?? '') } }
    case 'and': case 'or': return { condition: c.kind, conditions: c.children.map(conditionY) }
    case 'not': return { condition: 'not', conditions: c.children.map(conditionY) }
  }
}

// ---------- Actions ----------

export function actionsY(list: Action[]): Y[] { return list.flatMap(actionY) }

/** One form row can become more than one YAML step (the actionable notification is three). */
export function actionY(a: Action): M[] {
  const common = { ...(a.continueOnError ? { continue_on_error: true } : {}), ...(a.disabled ? { enabled: false } : {}) }
  const alias = a.alias.trim() ? { alias: a.alias.trim() } : {}
  const step = (o: M) => [{ ...alias, ...o, ...common }]
  switch (a.kind) {
    case 'on': case 'off': case 'toggle': {
      const dom = domainOf(entities(a.entity)[0] ?? '') || 'homeassistant'
      const svc = ['light', 'switch', 'fan', 'input_boolean', 'media_player', 'climate', 'siren', 'humidifier', 'automation', 'script', 'remote'].includes(dom) ? dom : 'homeassistant'
      const name = a.kind === 'on' ? 'turn_on' : a.kind === 'off' ? 'turn_off' : 'toggle'
      return step({ action: `${svc}.${name}`, ...target(a.entity), ...(a.kind === 'on' && dom === 'light' && a.brightness ? { data: { brightness_pct: num(a.brightness) } } : {}) })
    }
    case 'notify': return step({ action: `notify.${a.target.replace(/^notify\./, '') || 'notify'}`, data: { ...(a.title ? { title: a.title } : {}), message: a.message } })
    case 'actionable': {
      const btns = buttonsOf(a.buttons)
      const vars: M = {}
      for (const b of btns) vars[`action_${slug(b.id)}`] = `{{ '${b.id.replace(/'/g, '')}_' ~ context.id }}`
      return [
        { variables: vars },
        { ...alias, action: `notify.${a.target.replace(/^notify\./, '') || 'notify'}`, data: { ...(a.title ? { title: a.title } : {}), message: a.message, data: { actions: btns.map((b) => ({ action: `{{ action_${slug(b.id)} }}`, title: b.title })) } }, ...common },
        { wait_for_trigger: btns.map((b) => ({ trigger: 'event', event_type: 'mobile_app_notification_action', event_data: { action: `{{ action_${slug(b.id)} }}` }, id: slug(b.id) })), ...(a.timeoutMin ? { timeout: dur(a.timeoutMin), continue_on_timeout: a.continueOnTimeout } : {}) },
      ]
    }
    case 'climate': return step({ action: 'climate.set_temperature', ...target(a.entity), data: { temperature: num(a.temp || '18') } })
    case 'scene': return step({ action: 'scene.turn_on', ...target(a.entity) })
    case 'delay': return [{ ...alias, delay: dur(a.minutes), ...common }]
    case 'custom': { const d = kv(a.data); return step({ action: a.service, ...(a.entity ? target(a.entity) : {}), ...(d ? { data: d } : {}) }) }
    case 'cover_open': return step({ action: 'cover.open_cover', ...target(a.entity) })
    case 'cover_close': return step({ action: 'cover.close_cover', ...target(a.entity) })
    case 'cover_position': return step({ action: 'cover.set_cover_position', ...target(a.entity), data: { position: num(a.value || '50') } })
    case 'lock': return step({ action: 'lock.lock', ...target(a.entity) })
    case 'unlock': return step({ action: 'lock.unlock', ...target(a.entity) })
    case 'media_play': return step({ action: 'media_player.play_media', ...target(a.entity), data: { media_content_id: a.value, media_content_type: a.mediaType || 'music' } })
    case 'volume': return step({ action: 'media_player.volume_set', ...target(a.entity), data: { volume_level: num(a.value || '0.3') } })
    case 'source': return step({ action: 'media_player.select_source', ...target(a.entity), data: { source: a.value } })
    case 'tts': return step({ action: 'tts.speak', target: { entity_id: a.engine || 'tts.home_assistant_cloud' }, data: { media_player_entity_id: one(a.entity), message: a.message } })
    case 'vacuum_start': return step({ action: 'vacuum.start', ...target(a.entity) })
    case 'vacuum_dock': return step({ action: 'vacuum.return_to_base', ...target(a.entity) })
    case 'number_set': return step({ action: 'input_number.set_value', ...target(a.entity), data: { value: num(a.value) } })
    case 'select_option': return step({ action: 'input_select.select_option', ...target(a.entity), data: { option: a.value } })
    case 'text_set': return step({ action: 'input_text.set_value', ...target(a.entity), data: { value: a.value } })
    case 'datetime_set': return step({ action: 'input_datetime.set_datetime', ...target(a.entity), data: /^\d{1,2}:\d{2}(:\d{2})?$/.test(a.value) ? { time: hhmm(a.value) } : /^\d{4}-\d{2}-\d{2}$/.test(a.value) ? { date: a.value } : { datetime: a.value } })
    case 'counter_inc': return step({ action: 'counter.increment', ...target(a.entity) })
    case 'counter_reset': return step({ action: 'counter.reset', ...target(a.entity) })
    case 'timer_start': return step({ action: 'timer.start', ...target(a.entity), ...(a.value ? { data: { duration: a.value } } : {}) })
    case 'timer_cancel': return step({ action: 'timer.cancel', ...target(a.entity) })
    case 'script': { const d = kv(a.data); return step({ action: `script.${a.value.replace(/^script\./, '') || 'my_script'}`, ...(d ? { data: d } : {}) }) }
    case 'event': { const d = kv(a.data); return [{ ...alias, event: a.value || 'my_event', ...(d ? { event_data: d } : {}), ...common }] }
    case 'variables': { const d = kv(a.data); return [{ ...alias, variables: d ?? {} }] }
    case 'stop': return [{ ...alias, stop: a.message, ...(a.error ? { error: true } : {}) }]
    case 'wait_template': return [{ ...alias, wait_template: a.template, ...(a.timeoutMin ? { timeout: dur(a.timeoutMin), continue_on_timeout: a.continueOnTimeout } : {}), ...common }]
    case 'wait_trigger': return [{ ...alias, wait_for_trigger: [triggerY(a.waitTrigger)], ...(a.timeoutMin ? { timeout: dur(a.timeoutMin), continue_on_timeout: a.continueOnTimeout } : {}), ...common }]
    case 'choose': return [{ ...alias, choose: a.options.map((o) => ({ conditions: o.conds.map(conditionY), sequence: actionsY(o.actions) })), ...(a.dflt.length ? { default: actionsY(a.dflt) } : {}), ...common }]
    case 'if': return [{ ...alias, if: a.conds.map(conditionY), then: actionsY(a.then), ...(a.else.length ? { else: actionsY(a.else) } : {}), ...common }]
    case 'repeat': {
      const seq = actionsY(a.seq)
      const r: M = a.repeat === 'count' ? { count: num(a.count || '3'), sequence: seq }
        : a.repeat === 'while' ? { while: a.conds.map(conditionY), sequence: seq }
          : a.repeat === 'until' ? { sequence: seq, until: a.conds.map(conditionY) }
            : { for_each: isTemplate(a.items) ? a.items : list(a.items), sequence: seq }
      return [{ ...alias, repeat: r, ...common }]
    }
    case 'parallel': return [{ ...alias, parallel: actionsY(a.seq), ...common }]
  }
}

export function automationYaml(a0: Automation, id = slug(a0.alias)): string {
  const a = normalise(a0)
  const doc: M = { id, alias: a.alias || 'New automation' }
  if (a.description) doc.description = a.description
  doc.triggers = a.triggers.map(triggerY)
  doc.conditions = a.conditions.map(conditionY)
  doc.actions = actionsY(a.actions)
  doc.mode = a.mode
  if ((a.mode === 'queued' || a.mode === 'parallel') && a.max.trim()) doc.max = num(a.max)
  return toYaml([doc])
}

// ---------- Examples ----------

const A = (alias: string, description: string, mode: Automation['mode'], triggers: Trigger[], conditions: Condition[], actions: Action[], max = ''): Automation => ({ alias, description, mode, max, triggers, conditions, actions })
export type Example = { key: string; group: string; label: string; a: Automation }
export const EXAMPLES: Example[] = [
  // Lighting
  { key: 'motion', group: 'Lighting', label: 'Hall light on motion after dark', a: A('Hall light on motion at night', 'Turn the hall light on dimly when motion is detected after sunset, then off after 2 minutes without motion.', 'restart', [tr({ entity: 'binary_sensor.hall_motion', to: 'on' })], [co({ kind: 'sun', sun: 'after_sunset' })], [ac({ entity: 'light.hall', brightness: '30' }), ac({ kind: 'delay', minutes: 2 }), ac({ kind: 'off', entity: 'light.hall' })]) },
  { key: 'nightlight', group: 'Lighting', label: 'Night light: dim at night, bright by day', a: A('Landing light by time of day', 'Motion on the landing turns the light on at 10% between 23:00 and 06:00, and at 80% otherwise.', 'restart', [tr({ entity: 'binary_sensor.landing_motion', to: 'on' })], [], [ac({ kind: 'if', conds: [co({ kind: 'time', after: '23:00', before: '06:00' })], then: [ac({ entity: 'light.landing', brightness: '10' })], else: [ac({ entity: 'light.landing', brightness: '80' })] }), ac({ kind: 'wait_trigger', waitTrigger: tr({ entity: 'binary_sensor.landing_motion', to: 'off', forMin: 2 }), timeoutMin: 30 }), ac({ kind: 'off', entity: 'light.landing' })]) },
  { key: 'alloff', group: 'Lighting', label: 'Lights off when everyone leaves', a: A('All lights off when the house is empty', 'When the last person leaves, turn every light off.', 'single', [tr({ entity: 'zone.home', to: '0', forMin: 5 })], [], [ac({ kind: 'custom', service: 'light.turn_off', entity: 'all' })]) },
  { key: 'sunsetlights', group: 'Lighting', label: 'Lounge lamps 30 minutes before sunset', a: A('Lounge lamps before sunset', 'Turn the lounge lamps on half an hour before sunset.', 'single', [tr({ kind: 'sun', event: 'sunset', offset: '-00:30:00' })], [co({ kind: 'state', entity: 'input_boolean.holiday_mode', state: 'off' })], [ac({ entity: 'light.lounge_lamps', brightness: '60' })]) },
  // Presence
  { key: 'arrive', group: 'Presence', label: 'Welcome home: porch light and heating', a: A('Arrive home', 'When Alex gets home after dark, turn on the porch light and set the heating to 20°C.', 'single', [tr({ kind: 'zone', entity: 'person.alex', zone: 'zone.home', zoneEvent: 'enter' })], [], [ac({ kind: 'if', conds: [co({ kind: 'sun', sun: 'is_set' })], then: [ac({ entity: 'light.porch' })] }), ac({ kind: 'climate', entity: 'climate.hallway', temp: '20' })]) },
  { key: 'leave', group: 'Presence', label: 'Last person leaves: away mode', a: A('Everyone has left', 'When no one is home for 10 minutes, lower the heating and lock the front door.', 'single', [tr({ entity: 'zone.home', to: '0', forMin: 10 })], [co({ kind: 'state', entity: 'input_boolean.guest_mode', state: 'off' })], [ac({ kind: 'climate', entity: 'climate.hallway', temp: '16' }), ac({ kind: 'lock', entity: 'lock.front_door' }), ac({ kind: 'select_option', entity: 'input_select.house_mode', value: 'Away' })]) },
  { key: 'guest', group: 'Presence', label: 'Guest mode turns off automations', a: A('Guest mode on', 'While guest mode is on, keep the hall motion light automation off.', 'single', [tr({ entity: 'input_boolean.guest_mode', id: 'guest_on', to: 'on' }), tr({ entity: 'input_boolean.guest_mode', id: 'guest_off', to: 'off' })], [], [ac({ kind: 'choose', options: [{ conds: [co({ kind: 'trigger', triggerId: 'guest_on' })], actions: [ac({ kind: 'off', entity: 'automation.hall_light_on_motion_at_night' })] }, { conds: [co({ kind: 'trigger', triggerId: 'guest_off' })], actions: [ac({ entity: 'automation.hall_light_on_motion_at_night' })] }] })]) },
  // Security
  { key: 'door', group: 'Security', label: 'Alert if the back door is left open', a: A('Back door left open', 'Notify phones if the back door has been open for 10 minutes.', 'single', [tr({ entity: 'binary_sensor.back_door', to: 'on', forMin: 10 })], [], [ac({ kind: 'notify', target: 'mobile_app_alex_phone', title: 'Back door', message: 'The back door has been open for 10 minutes.' })]) },
  { key: 'garage', group: 'Security', label: 'Garage open at night? Close it from your phone', a: A('Garage door open at night', 'At 22:00, if the garage is open, ask on Alex’s phone and close it if Alex taps Close.', 'single', [tr({ kind: 'time', at: '22:00' })], [co({ kind: 'state', entity: 'cover.garage_door', state: 'open' })], [ac({ kind: 'actionable', target: 'mobile_app_alex_phone', title: 'Garage', message: 'The garage door is still open.', buttons: 'CLOSE: Close it\nIGNORE: Leave it', timeoutMin: 15 }), ac({ kind: 'if', conds: [co({ kind: 'template', template: "{{ wait.trigger is not none and wait.trigger.id == 'close' }}" })], then: [ac({ kind: 'cover_close', entity: 'cover.garage_door' })] })]) },
  { key: 'leak', group: 'Security', label: 'Leak: close the water valve and alert', a: A('Water leak', 'If any leak sensor detects water, close the main valve and alert everyone.', 'single', [tr({ entity: 'binary_sensor.kitchen_leak, binary_sensor.bathroom_leak', to: 'on' })], [], [ac({ kind: 'custom', service: 'valve.close_valve', entity: 'valve.main_water' }), ac({ kind: 'notify', target: 'notify', title: 'Water leak', message: "Leak detected by {{ trigger.to_state.name }}. Water is off." })]) },
  { key: 'alarm', group: 'Security', label: 'Arm the alarm at bedtime', a: A('Arm alarm at night', 'At 23:30 on weeknights, arm the alarm in night mode if everyone is home.', 'single', [tr({ kind: 'time', at: '23:30', weekdays: 'sun, mon, tue, wed, thu' })], [co({ kind: 'state', entity: 'alarm_control_panel.house', state: 'disarmed' })], [ac({ kind: 'custom', service: 'alarm_control_panel.alarm_arm_night', entity: 'alarm_control_panel.house' })]) },
  { key: 'tag', group: 'Security', label: 'NFC tag by the door toggles the alarm', a: A('Alarm tag at the front door', 'Scanning the NFC tag by the front door arms or disarms the alarm.', 'single', [tr({ kind: 'tag', tagId: 'front-door-alarm' })], [], [ac({ kind: 'if', conds: [co({ kind: 'state', entity: 'alarm_control_panel.house', state: 'disarmed' })], then: [ac({ kind: 'custom', service: 'alarm_control_panel.alarm_arm_away', entity: 'alarm_control_panel.house' })], else: [ac({ kind: 'custom', service: 'alarm_control_panel.alarm_disarm', entity: 'alarm_control_panel.house', data: 'code: !secret alarm_code' })] })]) },
  // Climate
  { key: 'window', group: 'Climate', label: 'Heating off when a window opens', a: A('Heating off while window open', 'Turn the lounge heating off if the window is open for 3 minutes in the heating season.', 'single', [tr({ entity: 'binary_sensor.lounge_window', to: 'on', forMin: 3 })], [co({ kind: 'numeric', entity: 'sensor.outdoor_temperature', below: '15' })], [ac({ kind: 'climate', entity: 'climate.lounge', temp: '7' }), ac({ kind: 'notify', target: 'notify', title: 'Heating', message: 'Lounge heating paused: window open.' })]) },
  { key: 'frost', group: 'Climate', label: 'Frost protection', a: A('Frost protection', 'If the garage drops below 3°C, turn on the frost heater until it reaches 6°C.', 'single', [tr({ kind: 'numeric', entity: 'sensor.garage_temperature', below: '3' })], [], [ac({ entity: 'switch.garage_heater' }), ac({ kind: 'wait_trigger', waitTrigger: tr({ kind: 'numeric', entity: 'sensor.garage_temperature', above: '6' }), timeoutMin: 240 }), ac({ kind: 'off', entity: 'switch.garage_heater' })]) },
  { key: 'preheat', group: 'Climate', label: 'Pre-heat the office from the calendar', a: A('Pre-heat for office days', 'An hour before an event starts in the office calendar, set the office to 20°C.', 'queued', [tr({ kind: 'calendar', entity: 'calendar.office', calEvent: 'start', offset: '-01:00:00' })], [], [ac({ kind: 'climate', entity: 'climate.office', temp: '20' })], '5') },
  { key: 'humidity', group: 'Climate', label: 'Bathroom fan on high humidity', a: A('Bathroom fan on humidity', 'Run the extractor fan when humidity goes above 70%.', 'restart', [tr({ kind: 'numeric', entity: 'sensor.bathroom_humidity', above: '70' })], [co({ kind: 'time', after: '07:00', before: '23:00' })], [ac({ entity: 'switch.bathroom_fan' }), ac({ kind: 'delay', minutes: 20 }), ac({ kind: 'off', entity: 'switch.bathroom_fan' })]) },
  // Energy
  { key: 'cheapev', group: 'Energy', label: 'Charge the car on the cheap rate', a: A('EV charging on the cheap rate', 'Start charging at 00:30 and stop at 04:30, the off-peak window.', 'single', [tr({ kind: 'time', id: 'start', at: '00:30' }), tr({ kind: 'time', id: 'stop', at: '04:30' })], [], [ac({ kind: 'choose', options: [{ conds: [co({ kind: 'trigger', triggerId: 'start' })], actions: [ac({ entity: 'switch.ev_charger' })] }, { conds: [co({ kind: 'trigger', triggerId: 'stop' })], actions: [ac({ kind: 'off', entity: 'switch.ev_charger' })] }] })]) },
  { key: 'solar', group: 'Energy', label: 'Solar surplus runs the immersion heater', a: A('Solar surplus to immersion', 'When export to the grid stays above 3 kW for 5 minutes, turn on the immersion heater.', 'single', [tr({ kind: 'numeric', entity: 'sensor.grid_export_power', above: '3000', forMin: 5 })], [co({ kind: 'sun', sun: 'is_up' })], [ac({ entity: 'switch.immersion_heater' })]) },
  { key: 'washer', group: 'Energy', label: 'Washing machine finished (power drop)', a: A('Washing finished', 'When the washing machine’s power stays under 5 W for 3 minutes after a run, send a notification.', 'single', [tr({ kind: 'numeric', entity: 'sensor.washing_machine_power', below: '5', forMin: 3 })], [co({ kind: 'state', entity: 'input_boolean.washer_running', state: 'on' })], [ac({ kind: 'off', entity: 'input_boolean.washer_running' }), ac({ kind: 'notify', target: 'notify', title: 'Laundry', message: 'The washing is done.' })]) },
  // Notifications
  { key: 'battery', group: 'Notifications', label: 'Weekly low-battery report (repeat for each)', a: A('Low battery report', 'Every Sunday at 10:00, send one notification per battery below 20%.', 'single', [tr({ kind: 'time', at: '10:00', weekdays: 'sun' })], [], [ac({ kind: 'variables', data: "low: >-\n  {% set ns = namespace(l=[]) %}{% for s in states.sensor if s.attributes.device_class == 'battery' and s.state | float(100) < 20 %}{% set ns.l = ns.l + [s.name ~ ' (' ~ s.state ~ '%)'] %}{% endfor %}{{ ns.l }}" }), ac({ kind: 'repeat', repeat: 'for_each', items: '{{ low }}', seq: [ac({ kind: 'notify', target: 'notify', title: 'Low battery', message: '{{ repeat.item }}' })] })]) },
  { key: 'tts', group: 'Notifications', label: 'Announce the doorbell on the speakers', a: A('Doorbell announcement', 'When the doorbell is pressed, announce it on the kitchen and lounge speakers.', 'single', [tr({ entity: 'binary_sensor.doorbell', to: 'on' })], [co({ kind: 'time', after: '08:00', before: '21:00' })], [ac({ kind: 'tts', engine: 'tts.home_assistant_cloud', entity: 'media_player.kitchen, media_player.lounge', message: 'Someone is at the front door.' })]) },
  { key: 'webhook', group: 'Notifications', label: 'Webhook from another system', a: A('Webhook: deployment finished', 'Another system calls a webhook when a job finishes; flash the office light green.', 'queued', [tr({ kind: 'webhook', webhookId: 'contoso-job-finished-7f3a9c', methods: 'POST', localOnly: true })], [], [ac({ kind: 'custom', service: 'light.turn_on', entity: 'light.office', data: 'color_name: green\nflash: short' })], '10') },
  // Media
  { key: 'tvsource', group: 'Media', label: 'Film night: TV input and lights', a: A('Film night', 'When film night is selected, dim the lounge, switch the TV to HDMI 1 and set the volume.', 'single', [tr({ entity: 'input_select.house_mode', to: 'Film night' })], [], [ac({ kind: 'parallel', seq: [ac({ entity: 'light.lounge_lamps', brightness: '15' }), ac({ kind: 'source', entity: 'media_player.lounge_tv', value: 'HDMI 1' }), ac({ kind: 'volume', entity: 'media_player.lounge_soundbar', value: '0.35' })] })]) },
  { key: 'radio', group: 'Media', label: 'Morning radio in the kitchen', a: A('Kitchen radio on weekdays', 'At 07:00 on weekdays, play a radio stream in the kitchen.', 'single', [tr({ kind: 'time', at: '07:00', weekdays: 'mon, tue, wed, thu, fri' })], [co({ kind: 'state', entity: 'input_boolean.holiday_mode', state: 'off' })], [ac({ kind: 'volume', entity: 'media_player.kitchen', value: '0.25' }), ac({ kind: 'media_play', entity: 'media_player.kitchen', value: 'https://radio.contoso.example/stream.mp3', mediaType: 'music' })]) },
  // Routines
  { key: 'morning', group: 'Routines', label: 'Morning routine from the wake-up time helper', a: A('Morning routine', 'At the time set in the wake-up helper, open the bedroom blinds and turn on the coffee machine.', 'single', [tr({ kind: 'time', at: 'input_datetime.wake_up_time', weekdays: 'mon, tue, wed, thu, fri' })], [], [ac({ kind: 'cover_position', entity: 'cover.bedroom_blind', value: '60' }), ac({ entity: 'switch.coffee_machine' })]) },
  { key: 'bedtime', group: 'Routines', label: 'Bedtime: say goodnight to Assist', a: A('Goodnight', 'Saying “goodnight” to Assist turns off downstairs lights, locks the doors and arms the alarm.', 'single', [tr({ kind: 'conversation', sentences: 'goodnight\n[it’s ]bedtime' })], [], [ac({ kind: 'off', entity: 'light.downstairs' }), ac({ kind: 'lock', entity: 'lock.front_door, lock.back_door' }), ac({ kind: 'custom', service: 'alarm_control_panel.alarm_arm_night', entity: 'alarm_control_panel.house' })]) },
  { key: 'holiday', group: 'Routines', label: 'Holiday mode: lights on in the evening', a: A('Holiday lights', 'While holiday mode is on, turn the lounge lamps on at sunset and off at 23:15.', 'single', [tr({ kind: 'sun', id: 'on', event: 'sunset' }), tr({ kind: 'time', id: 'off', at: '23:15' })], [co({ kind: 'state', entity: 'input_boolean.holiday_mode', state: 'on' })], [ac({ kind: 'if', conds: [co({ kind: 'trigger', triggerId: 'on' })], then: [ac({ entity: 'light.lounge_lamps' })], else: [ac({ kind: 'off', entity: 'light.lounge_lamps' })] })]) },
  { key: 'startup', group: 'Routines', label: 'Restore state after a restart', a: A('After restart', 'When Home Assistant starts, wait a minute, then re-apply the house mode scene.', 'single', [tr({ kind: 'ha', haEvent: 'start' })], [], [ac({ kind: 'delay', minutes: 1 }), ac({ kind: 'scene', entity: 'scene.evening' })]) },
  // Maintenance
  { key: 'filter', group: 'Maintenance', label: 'Filter change reminder (counter)', a: A('Air filter reminder', 'Count heating hours each day; after 30 days of use, remind to change the filter and reset the counter.', 'single', [tr({ kind: 'time', at: '23:55' })], [co({ kind: 'state', entity: 'climate.hallway', state: 'heat' })], [ac({ kind: 'counter_inc', entity: 'counter.filter_days' }), ac({ kind: 'if', conds: [co({ kind: 'numeric', entity: 'counter.filter_days', above: '29' })], then: [ac({ kind: 'notify', target: 'notify', title: 'Maintenance', message: 'Time to change the heating filter.' }), ac({ kind: 'counter_reset', entity: 'counter.filter_days' })] })]) },
  { key: 'mqttbutton', group: 'Maintenance', label: 'MQTT button toggles a light', a: A('MQTT button', 'A Zigbee2MQTT button’s single press toggles the study light.', 'single', [tr({ kind: 'mqtt', topic: 'zigbee2mqtt/study_button', valueTemplate: '{{ value_json.action }}', payload: 'single' })], [], [ac({ kind: 'toggle', entity: 'light.study' })]) },
  { key: 'vacuum', group: 'Maintenance', label: 'Vacuum when everyone is out', a: A('Vacuum while out', 'On weekdays, start the vacuum once everyone has left, and send it home if someone returns.', 'single', [tr({ entity: 'zone.home', to: '0', forMin: 15 })], [co({ kind: 'time', weekdays: 'mon, tue, wed, thu, fri', after: '09:00', before: '17:00' })], [ac({ kind: 'vacuum_start', entity: 'vacuum.downstairs' }), ac({ kind: 'wait_trigger', waitTrigger: tr({ kind: 'zone', entity: 'person.alex', zone: 'zone.home', zoneEvent: 'enter' }), timeoutMin: 120 }), ac({ kind: 'vacuum_dock', entity: 'vacuum.downstairs' })]) },
]
/** The original four, kept for links and tests that use PRESETS. */
export const PRESETS = EXAMPLES.filter((e) => ['motion', 'door', 'window', 'humidity'].includes(e.key)).map(({ key, label, a }) => ({ key, label, a }))
export const EMPTY: Automation = { alias: '', description: '', mode: 'single', max: '', triggers: [tr({})], conditions: [], actions: [ac({})] }

// ---------- Template sensors and helpers (H3 grows these) ----------

export type Sensor = { name: string; state: string; unit: string; deviceClass: string; stateClass: string; icon: string }
export function templateYaml(s: Sensor) {
  const L = ['template:', '  - sensor:', `      - name: ${q(s.name || 'My sensor')}`, `        unique_id: ${slug(s.name)}`, `        state: ${q(s.state || '{{ 0 }}')}`]
  if (s.unit) L.push(`        unit_of_measurement: ${q(s.unit)}`)
  if (s.deviceClass) L.push(`        device_class: ${s.deviceClass}`)
  if (s.stateClass) L.push(`        state_class: ${s.stateClass}`)
  if (s.icon) L.push(`        icon: ${q(s.icon)}`)
  return L.join('\n')
}
export const SENSOR_SAMPLES: { label: string; s: Sensor }[] = [
  { label: 'Average of two temperatures', s: { name: 'Downstairs average temperature', state: "{{ (((states('sensor.lounge_temperature') | float(0)) + (states('sensor.kitchen_temperature') | float(0))) / 2) | round(1) }}", unit: '°C', deviceClass: 'temperature', stateClass: 'measurement', icon: '' } },
  { label: 'Count of lights on', s: { name: 'Lights on', state: "{{ states.light | selectattr('state', 'eq', 'on') | list | count }}", unit: '', deviceClass: '', stateClass: 'measurement', icon: 'mdi:lightbulb-group' } },
  { label: 'Power in kW from W', s: { name: 'House power kW', state: "{{ (states('sensor.house_power') | float(0) / 1000) | round(2) }}", unit: 'kW', deviceClass: 'power', stateClass: 'measurement', icon: '' } },
]

export type Helper = { kind: 'input_boolean' | 'input_number' | 'timer' | 'input_select'; name: string; min: string; max: string; step: string; duration: string; options: string }
export function helperYaml(h: Helper) {
  const id = slug(h.name)
  switch (h.kind) {
    case 'input_boolean': return ['input_boolean:', `  ${id}:`, `    name: ${q(h.name)}`].join('\n')
    case 'input_number': return ['input_number:', `  ${id}:`, `    name: ${q(h.name)}`, `    min: ${h.min || 0}`, `    max: ${h.max || 100}`, `    step: ${h.step || 1}`, '    mode: slider'].join('\n')
    case 'timer': return ['timer:', `  ${id}:`, `    name: ${q(h.name)}`, `    duration: ${q(h.duration || '00:05:00')}`].join('\n')
    case 'input_select': return ['input_select:', `  ${id}:`, `    name: ${q(h.name)}`, '    options:', ...h.options.split(',').map((o) => `      - ${q(o.trim())}`).filter((l) => !l.endsWith("''"))].join('\n')
  }
}

// ---------- Walking the tree ----------

/** Every action, including the ones nested inside choose, if, repeat and parallel. */
export function allActions(list: Action[]): Action[] {
  return list.flatMap((a) => [a, ...allActions([...a.then, ...a.else, ...a.dflt, ...a.seq, ...a.options.flatMap((o) => o.actions)])])
}
/** Every condition, including those in groups and inside actions. */
export function allConditions(a: Automation): Condition[] {
  const flat = (l: Condition[]): Condition[] => l.flatMap((c) => [c, ...flat(c.children)])
  return flat([...a.conditions, ...allActions(a.actions).flatMap((x) => [...x.conds, ...x.options.flatMap((o) => o.conds)])])
}
const allTriggers = (a: Automation) => [...a.triggers, ...allActions(a.actions).filter((x) => x.kind === 'wait_trigger').map((x) => x.waitTrigger)]
const templatesIn = (a: Automation) => [
  ...allTriggers(a).flatMap((t) => [t.template, t.valueTemplate]),
  ...allConditions(a).filter((c) => c.kind === 'template').map((c) => c.template),
  ...allActions(a.actions).flatMap((x) => [x.template, x.message, x.items, x.data]),
].filter((s) => s && isTemplate(s))

// ---------- Checks ----------

const ENTITY = /^[a-z_]+\.[a-z0-9_]+$/
/** Actions that act on an entity, so their entity must be a controllable domain. */
const CONTROLS = new Set<ActionKind>(['on', 'off', 'toggle', 'climate', 'cover_open', 'cover_close', 'cover_position', 'lock', 'unlock', 'media_play', 'volume', 'source', 'vacuum_start', 'vacuum_dock', 'number_set', 'select_option', 'text_set', 'datetime_set', 'counter_inc', 'counter_reset', 'timer_start', 'timer_cancel', 'scene'])
export type Check = { level: 'warn' | 'info' | 'ok'; text: string }

export function checks(a0: Automation): Check[] {
  const a = normalise(a0)
  const out: Check[] = []
  const acts = allActions(a.actions)
  const conds = allConditions(a)
  const trigs = allTriggers(a)
  const entityTriggers = trigs.filter((t) => ['state', 'numeric', 'zone', 'calendar'].includes(t.kind))
  const ents = [
    ...entityTriggers.flatMap((t) => entities(t.entity)),
    ...conds.filter((c) => ['state', 'numeric', 'zone'].includes(c.kind)).flatMap((c) => entities(c.entity)),
    ...acts.filter((x) => CONTROLS.has(x.kind) || x.kind === 'tts').flatMap((x) => entities(x.entity)).filter((e) => e !== 'all'),
  ]
  const bad = [...new Set(ents.filter((e) => !e.includes('{{') && !ENTITY.test(e)))]
  if (bad.length) out.push({ level: 'warn', text: `Entity IDs must be domain.object_id in lower case with underscores: ${bad.join(', ')}.` })
  if (entityTriggers.some((t) => !t.entity.trim())) out.push({ level: 'warn', text: 'A trigger has no entity.' })
  if (trigs.some((t) => (t.kind === 'numeric' || t.kind === 'elevation') && !t.above && !t.below)) out.push({ level: 'warn', text: 'A numeric trigger needs “above”, “below” or both.' })
  if (trigs.some((t) => t.kind === 'state' && !t.to && !t.from && !t.notTo && !t.notFrom && !t.attribute)) out.push({ level: 'info', text: 'A state trigger without “to” fires on every attribute change too. Set “to” (or “to: null” for any state change) unless that’s what you want.' })
  if (trigs.some((t) => t.kind === 'state' && ((t.from && t.notFrom) || (t.to && t.notTo)))) out.push({ level: 'warn', text: 'A state trigger can’t use “from” with “not from”, or “to” with “not to”. Only the first of each pair is written.' })
  if (trigs.some((t) => t.kind === 'time' && !t.at.includes('.') && !/^\d{1,2}:\d{2}(:\d{2})?$/.test(t.at.trim()))) out.push({ level: 'warn', text: 'A time trigger needs a time as HH:MM (or HH:MM:SS), or an input_datetime or timestamp sensor entity.' })
  if (trigs.some((t) => t.kind === 'pattern' && !/^(\/?\d+|\*)$/.test(t.minutes.trim()))) out.push({ level: 'warn', text: 'A time pattern’s minutes should be a number, or /N for “every N minutes”.' })
  if (trigs.some((t) => t.kind === 'webhook' && t.webhookId.trim().length < 12)) out.push({ level: 'warn', text: 'Use a long, random webhook ID: anyone who knows it can run the automation (and from the internet, if “local only” is off).' })
  if (trigs.some((t) => t.kind === 'webhook' && !t.localOnly)) out.push({ level: 'info', text: 'This webhook accepts requests from the internet. Keep the ID secret and the actions harmless.' })
  if (a.triggers.some((t) => t.kind === 'pattern') && !a.conditions.length) out.push({ level: 'info', text: 'A time pattern with no conditions runs its actions every time. Add a condition so it only acts when needed.' })
  if (acts.some((x) => x.kind === 'delay' || x.kind === 'wait_trigger' || x.kind === 'wait_template') && a.mode === 'single') out.push({ level: 'info', text: 'With a wait and mode “single”, new triggers are ignored while it waits. Use “restart” for motion lights so the timer resets.' })
  if ((a.mode === 'queued' || a.mode === 'parallel') && !a.max.trim()) out.push({ level: 'info', text: `Mode “${a.mode}” runs up to 10 at once by default. Set “max” so a burst of triggers can’t pile up.` })
  // Trigger IDs
  const ids = new Set(a.triggers.map((t, i) => t.id.trim() || String(i)))
  const used = conds.filter((c) => c.kind === 'trigger').flatMap((c) => list(c.triggerId))
  const missing = [...new Set(used.filter((u) => !ids.has(u)))]
  if (missing.length) out.push({ level: 'warn', text: `“Triggered by” uses ${missing.map((m) => `“${m}”`).join(', ')}, but no trigger has that ID.` })
  if (conds.some((c) => c.kind === 'trigger' && !c.triggerId.trim())) out.push({ level: 'warn', text: 'A “Triggered by” condition has no trigger ID.' })
  // Blocks
  if (acts.some((x) => x.kind === 'choose' && !x.dflt.length && x.options.length === 1)) out.push({ level: 'info', text: 'A choose with one option and no default works like “if then”. Add a default, or use “if then” for clarity.' })
  if (acts.some((x) => x.kind === 'choose' && x.options.some((o) => !o.conds.length))) out.push({ level: 'warn', text: 'A choose option has no conditions, so it always matches and the options after it never run.' })
  if (acts.some((x) => (x.kind === 'wait_trigger' || x.kind === 'wait_template' || x.kind === 'actionable') && !x.timeoutMin)) out.push({ level: 'warn', text: 'A wait has no timeout, so the automation can wait forever (and with mode “single”, ignore every new trigger meanwhile). Add a timeout.' })
  if (acts.some((x) => x.kind === 'repeat' && x.repeat === 'while' && !x.conds.some((c) => c.kind === 'template' && /repeat\.index/.test(c.template)))) out.push({ level: 'warn', text: 'A “repeat while” loop has no limit. Add a template condition such as {{ repeat.index <= 20 }} so it always ends.' })
  if (acts.some((x) => x.kind === 'repeat' && x.repeat === 'until' && !x.conds.length)) out.push({ level: 'warn', text: 'A “repeat until” loop has no condition, so it runs once and stops.' })
  if (acts.some((x) => (x.kind === 'if' && !x.conds.length) || (x.kind === 'repeat' && !x.seq.length) || (x.kind === 'parallel' && !x.seq.length) || (x.kind === 'if' && !x.then.length))) out.push({ level: 'warn', text: 'A block is empty: “if” needs conditions and a “then”, and repeat and parallel need actions inside them.' })
  if (acts.some((x) => x.kind === 'actionable' && !buttonsOf(x.buttons).length)) out.push({ level: 'warn', text: 'An actionable notification has no buttons. Add one per line as ID: Title.' })
  if (conds.some((c) => (c.kind === 'and' || c.kind === 'or' || c.kind === 'not') && !c.children.length)) out.push({ level: 'warn', text: 'An and/or/not group has no conditions inside it.' })
  if (conds.some((c) => c.kind === 'state' && c.attribute && c.forMin)) out.push({ level: 'info', text: 'A state condition can’t use “for” together with “attribute”, so “for” is left out.' })
  // Templates
  const tpls = templatesIn(a)
  if (tpls.some((s) => /states\.[a-z_]+\.[a-z0-9_]+\.state\b/.test(s))) out.push({ level: 'warn', text: 'Use states(\'sensor.x\') rather than states.sensor.x.state: the second errors if the entity doesn’t exist yet.' })
  if (tpls.some((s) => /states\(\s*'[^']+'\s*\)\s*(\|\s*(float|int)(?!\s*\())?\s*[<>]=?/.test(s))) out.push({ level: 'warn', text: 'A template compares a state as a number without a default. Use | float(0) or | int(0) so “unavailable” doesn’t raise an error.' })
  // Actions
  if (acts.some((x) => (x.kind === 'notify' || x.kind === 'actionable') && /notify\./.test(x.target.replace(/^notify\./, '')))) out.push({ level: 'warn', text: 'The notification service has “notify.” twice. Give just the service name, such as mobile_app_alex_phone.' })
  const sensors = [...new Set(acts.filter((x) => CONTROLS.has(x.kind)).flatMap((x) => entities(x.entity)).filter((e) => /^(sensor|binary_sensor|zone|sun|person|device_tracker)\./.test(e)))]
  if (sensors.length) out.push({ level: 'warn', text: `${sensors.join(', ')} can’t be controlled: sensors, people and zones only report a state. Pick the light, switch or other device instead.` })
  const self = a.triggers.flatMap((t) => (t.kind === 'state' || t.kind === 'numeric' ? entities(t.entity) : [])).filter((e) => acts.some((x) => CONTROLS.has(x.kind) && entities(x.entity).includes(e)))
  if (self.length) out.push({ level: 'warn', text: `${self[0]} is both a trigger and an action target, which can make the automation trigger itself in a loop.` })
  if (acts.some((x) => (x.kind === 'notify' || x.kind === 'actionable' || x.kind === 'tts') && !x.message)) out.push({ level: 'warn', text: 'A notification or announcement has no message.' })
  if (acts.some((x) => x.kind === 'custom' && !/^[a-z_]+\.[a-z0-9_]+$/.test(x.service.trim()))) out.push({ level: 'warn', text: 'An “Other action” needs a name like domain.action, such as vacuum.start.' })
  if (acts.some((x) => entities(x.entity).includes('all'))) out.push({ level: 'info', text: '“all” as the target means every entity in that domain. Check that’s what you want.' })
  if (!a.alias) out.push({ level: 'info', text: 'Give the automation a name you’ll recognise in the logbook.' })
  if (!out.some((o) => o.level === 'warn')) out.push({ level: 'ok', text: 'Valid structure. Paste it into automations.yaml or the automation editor’s YAML mode, then check the trace after it first runs.' })
  return out
}

// ---------- Words ----------

export function triggerText(x: Trigger): string {
  const e = x.entity || '[entity]'
  switch (x.kind) {
    case 'state': return `${e}${x.attribute ? `’s ${x.attribute}` : ''} changes${x.from ? ` from ${x.from}` : ''}${x.to ? ` to ${x.to === 'null' ? 'any state' : x.to}` : x.notTo ? ` to anything but ${x.notTo}` : ''}${x.forMin ? ` for ${x.forMin} min` : ''}`
    case 'numeric': return `${e}${x.attribute ? `’s ${x.attribute}` : ''} goes${x.above ? ` above ${x.above}` : ''}${x.below ? ` below ${x.below}` : ''}${x.forMin ? ` for ${x.forMin} min` : ''}`
    case 'time': return `it’s ${x.at.includes('.') ? `the time in ${x.at}` : x.at}${x.weekdays ? ` on ${x.weekdays}` : ''}`
    case 'sun': return `${x.event}${x.offset ? ` (${x.offset})` : ''}`
    case 'elevation': return `the sun goes${x.above ? ` above ${x.above}°` : ''}${x.below ? ` below ${x.below}°` : ''}`
    case 'pattern': return `the clock matches minutes ${x.minutes}`
    case 'mqtt': return `a message${x.payload ? ` “${x.payload}”` : ''} arrives on ${x.topic || '[topic]'}`
    case 'ha': return `Home Assistant ${x.haEvent === 'start' ? 'starts' : 'shuts down'}`
    case 'zone': return `${e} ${x.zoneEvent === 'enter' ? 'enters' : 'leaves'} ${x.zone}`
    case 'template': return 'the template becomes true'
    case 'event': return `the event ${x.eventType || '[event]'} fires`
    case 'webhook': return 'the webhook is called'
    case 'calendar': return `an event in ${e} ${x.calEvent === 'start' ? 'starts' : 'ends'}${x.offset ? ` (${x.offset})` : ''}`
    case 'tag': return `tag ${x.tagId || '[tag]'} is scanned`
    case 'conversation': return `someone says “${x.sentences.split('\n')[0] || '…'}” to Assist`
  }
}
export function conditionText(x: Condition): string {
  switch (x.kind) {
    case 'state': return `${x.entity}${x.attribute ? `’s ${x.attribute}` : ''} is ${x.state}`
    case 'numeric': return `${x.entity}${x.above ? ` > ${x.above}` : ''}${x.below ? ` < ${x.below}` : ''}`
    case 'time': return [x.after && x.before ? `between ${x.after} and ${x.before}` : x.after ? `after ${x.after}` : x.before ? `before ${x.before}` : '', x.weekdays ? `on ${x.weekdays}` : ''].filter(Boolean).join(' ') || 'any time'
    case 'sun': return x.sun === 'is_up' || x.sun === 'daylight' ? 'the sun is up' : x.sun === 'is_set' ? 'the sun has set' : x.sun === 'after_sunset' ? 'it’s after sunset' : 'it’s before sunrise'
    case 'zone': return `${x.entity} is in ${x.zone}`
    case 'template': return 'the template is true'
    case 'trigger': return `it was triggered by ${x.triggerId || '[ID]'}`
    case 'and': return `(${x.children.map(conditionText).join(' and ')})`
    case 'or': return `(${x.children.map(conditionText).join(' or ')})`
    case 'not': return `not (${x.children.map(conditionText).join(', ')})`
  }
}
/** Trigger kinds in the order the form offers them, with their labels (also the page's reference list). */
export const TRIGGER_OPTIONS: [TriggerKind, string][] = [
  ['state', 'Entity changes state'], ['numeric', 'Number crosses a threshold'], ['time', 'At a time'], ['sun', 'Sunrise or sunset'], ['elevation', 'Sun elevation'],
  ['zone', 'Person enters or leaves a zone'], ['pattern', 'Every N minutes'], ['template', 'Template becomes true'], ['calendar', 'Calendar event starts or ends'],
  ['event', 'Event fires'], ['mqtt', 'MQTT message'], ['webhook', 'Webhook is called'], ['tag', 'NFC tag scanned'], ['conversation', 'Sentence said to Assist'], ['ha', 'Home Assistant starts or stops'],
]
/** Condition kinds in the order the form offers them, with their labels. */
export const CONDITION_OPTIONS: [ConditionKind, string][] = [
  ['state', 'Entity is in a state'], ['numeric', 'Number is above/below'], ['time', 'Time of day and weekdays'], ['sun', 'Sun is up or down'], ['zone', 'Person is in a zone'],
  ['template', 'Template is true'], ['trigger', 'Triggered by (trigger ID)'], ['and', 'All of (and)'], ['or', 'Any of (or)'], ['not', 'None of (not)'],
]

export const ACTION_LABEL: Record<ActionKind, string> = {
  on: 'Turn on', off: 'Turn off', toggle: 'Toggle', notify: 'Send a notification', actionable: 'Ask on a phone (actionable notification)', climate: 'Set temperature', scene: 'Activate a scene', delay: 'Wait for time to pass', custom: 'Other action',
  cover_open: 'Open a cover', cover_close: 'Close a cover', cover_position: 'Set cover position', lock: 'Lock', unlock: 'Unlock',
  media_play: 'Play media', volume: 'Set volume', source: 'Choose media source', tts: 'Speak (text-to-speech)', vacuum_start: 'Start the vacuum', vacuum_dock: 'Send the vacuum home',
  number_set: 'Set a number helper', select_option: 'Choose a dropdown option', text_set: 'Set a text helper', datetime_set: 'Set a date/time helper', counter_inc: 'Add 1 to a counter', counter_reset: 'Reset a counter', timer_start: 'Start a timer', timer_cancel: 'Cancel a timer',
  script: 'Run a script', event: 'Fire an event', variables: 'Set variables', stop: 'Stop', wait_template: 'Wait for a template', wait_trigger: 'Wait for a trigger',
  choose: 'Choose (by condition)', if: 'If then (else)', repeat: 'Repeat', parallel: 'Run at the same time',
}
export function actionText(x: Action): string {
  const e = x.entity || '[entity]'
  switch (x.kind) {
    case 'notify': return `notify ${x.target}`
    case 'actionable': return `ask on ${x.target} and wait for a tap`
    case 'delay': return `wait ${x.minutes} min`
    case 'custom': return x.service || 'other action'
    case 'choose': return `choose from ${x.options.length} option${x.options.length === 1 ? '' : 's'}`
    case 'if': return `if ${x.conds.map(conditionText).join(' and ') || '…'}`
    case 'repeat': return x.repeat === 'count' ? `repeat ${x.count} times` : x.repeat === 'for_each' ? 'repeat for each item' : `repeat ${x.repeat} …`
    case 'parallel': return `${x.seq.length} at once`
    case 'wait_trigger': return `wait until ${triggerText(x.waitTrigger)}`
    case 'wait_template': return 'wait for a template'
    case 'stop': return 'stop'
    case 'variables': return 'set variables'
    case 'event': return `fire ${x.value || 'an event'}`
    case 'script': return `run script.${x.value.replace(/^script\./, '') || '…'}`
    case 'tts': return `say “${x.message}” on ${e}`
    default: return `${ACTION_LABEL[x.kind].toLowerCase()} ${e}`
  }
}

export function summary(a0: Automation): string {
  const a = normalise(a0)
  const t = a.triggers.map(triggerText).join(' or ')
  const c = a.conditions.map(conditionText).join(' and ')
  return `When ${t || '…'}${c ? `, if ${c}` : ''}, then ${a.actions.length} action${a.actions.length === 1 ? '' : 's'}.`
}

/** The three columns of the flow view, as short labels. */
export function flow(a0: Automation): { triggers: string[]; conditions: string[]; actions: string[] } {
  const a = normalise(a0)
  return {
    triggers: a.triggers.map((t) => `${t.id ? `[${t.id}] ` : ''}${triggerText(t)}`),
    conditions: a.conditions.map(conditionText),
    actions: a.actions.map(actionText),
  }
}
