// Home Assistant YAML: automations (current triggers/conditions/actions syntax), template sensors
// and helpers, with entity and logic checks.

export const LAST_CHECKED = 'December 2026'

export type Trigger = { kind: 'state' | 'numeric' | 'time' | 'sun' | 'pattern' | 'mqtt' | 'ha'; entity: string; to: string; from: string; above: string; below: string; forMin: number; at: string; event: 'sunset' | 'sunrise'; offset: string; minutes: string; topic: string; haEvent: 'start' | 'shutdown' }
export type Condition = { kind: 'state' | 'numeric' | 'time' | 'sun'; entity: string; state: string; above: string; below: string; after: string; before: string; sun: 'after_sunset' | 'before_sunrise' | 'daylight'; weekdays: string }
export type Action = { kind: 'on' | 'off' | 'toggle' | 'notify' | 'climate' | 'scene' | 'delay' | 'custom'; entity: string; brightness: string; message: string; title: string; target: string; temp: string; minutes: number; service: string; data: string }
export type Automation = { alias: string; description: string; mode: 'single' | 'restart' | 'queued' | 'parallel'; triggers: Trigger[]; conditions: Condition[]; actions: Action[] }

export const tr = (p: Partial<Trigger>): Trigger => ({ kind: 'state', entity: '', to: '', from: '', above: '', below: '', forMin: 0, at: '07:00', event: 'sunset', offset: '', minutes: '/5', topic: '', haEvent: 'start', ...p })
export const co = (p: Partial<Condition>): Condition => ({ kind: 'state', entity: '', state: 'on', above: '', below: '', after: '22:00', before: '06:00', sun: 'after_sunset', weekdays: '', ...p })
export const ac = (p: Partial<Action>): Action => ({ kind: 'on', entity: '', brightness: '', message: '', title: '', target: 'notify', temp: '', minutes: 1, service: '', data: '', ...p })

export const PRESETS: { key: string; label: string; a: Automation }[] = [
  { key: 'motion', label: 'Hall light on motion after dark', a: { alias: 'Hall light on motion at night', description: 'Turn the hall light on dimly when motion is detected after sunset, then off after 2 minutes without motion.', mode: 'restart', triggers: [tr({ entity: 'binary_sensor.hall_motion', to: 'on' })], conditions: [co({ kind: 'sun', sun: 'after_sunset' })], actions: [ac({ entity: 'light.hall', brightness: '30' }), ac({ kind: 'delay', minutes: 2 }), ac({ kind: 'off', entity: 'light.hall' })] } },
  { key: 'door', label: 'Alert if the back door is left open', a: { alias: 'Back door left open', description: 'Notify phones if the back door has been open for 10 minutes.', mode: 'single', triggers: [tr({ entity: 'binary_sensor.back_door', to: 'on', forMin: 10 })], conditions: [], actions: [ac({ kind: 'notify', target: 'mobile_app_alex_phone', title: 'Back door', message: 'The back door has been open for 10 minutes.' })] } },
  { key: 'window', label: 'Heating off when a window opens', a: { alias: 'Heating off while window open', description: 'Turn the lounge heating off if the window is open for 3 minutes in the heating season.', mode: 'single', triggers: [tr({ entity: 'binary_sensor.lounge_window', to: 'on', forMin: 3 })], conditions: [co({ kind: 'numeric', entity: 'sensor.outdoor_temperature', below: '15' })], actions: [ac({ kind: 'climate', entity: 'climate.lounge', temp: '7' }), ac({ kind: 'notify', target: 'notify', title: 'Heating', message: 'Lounge heating paused: window open.' })] } },
  { key: 'humidity', label: 'Bathroom fan on high humidity', a: { alias: 'Bathroom fan on humidity', description: 'Run the extractor fan when humidity goes above 70%.', mode: 'restart', triggers: [tr({ kind: 'numeric', entity: 'sensor.bathroom_humidity', above: '70' })], conditions: [co({ kind: 'time', after: '07:00', before: '23:00' })], actions: [ac({ entity: 'switch.bathroom_fan' }), ac({ kind: 'delay', minutes: 20 }), ac({ kind: 'off', entity: 'switch.bathroom_fan' })] } },
]
export const EMPTY: Automation = { alias: '', description: '', mode: 'single', triggers: [tr({})], conditions: [], actions: [ac({})] }

// YAML scalar quoting: anything YAML might reinterpret gets quoted.
export function q(v: string): string {
  if (v === '') return "''"
  if (/^(on|off|yes|no|true|false|y|n|null|~)$/i.test(v) || /^[-+]?(\d[\d_]*\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(v) || /^\d{1,2}:\d{2}(:\d{2})?$/.test(v) || /[:#{}[\],&*!|>'"%@`]/.test(v) || /^\s|\s$/.test(v) || /^[-?]/.test(v)) return `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
  return v
}
const hhmm = (t: string) => (/^\d{1,2}:\d{2}$/.test(t) ? `${t.padStart(5, '0')}:00` : t)
const domainOf = (e: string) => e.split('.')[0]
const entities = (e: string) => e.split(',').map((x) => x.trim()).filter(Boolean)
const ent = (pad: string, e: string) => { const list = entities(e); return list.length > 1 ? [`${pad}entity_id:`, ...list.map((x) => `${pad}  - ${x}`)] : [`${pad}entity_id: ${list[0] ?? ''}`] }

function trigger(t: Trigger): string[] {
  const p = '      '
  switch (t.kind) {
    case 'state': return [`    - trigger: state`, ...ent(p, t.entity), ...(t.from ? [`${p}from: ${q(t.from)}`] : []), ...(t.to ? [`${p}to: ${q(t.to)}`] : []), ...(t.forMin ? [`${p}for:`, `${p}  minutes: ${t.forMin}`] : [])]
    case 'numeric': return [`    - trigger: numeric_state`, ...ent(p, t.entity), ...(t.above ? [`${p}above: ${t.above}`] : []), ...(t.below ? [`${p}below: ${t.below}`] : []), ...(t.forMin ? [`${p}for:`, `${p}  minutes: ${t.forMin}`] : [])]
    case 'time': return [`    - trigger: time`, `${p}at: ${q(hhmm(t.at))}`]
    case 'sun': return [`    - trigger: sun`, `${p}event: ${t.event}`, ...(t.offset ? [`${p}offset: ${q(t.offset)}`] : [])]
    case 'pattern': return [`    - trigger: time_pattern`, `${p}minutes: ${q(t.minutes)}`]
    case 'mqtt': return [`    - trigger: mqtt`, `${p}topic: ${q(t.topic)}`]
    case 'ha': return [`    - trigger: homeassistant`, `${p}event: ${t.haEvent}`]
  }
}
function condition(c: Condition): string[] {
  const p = '      '
  switch (c.kind) {
    case 'state': return [`    - condition: state`, ...ent(p, c.entity), `${p}state: ${q(c.state)}`]
    case 'numeric': return [`    - condition: numeric_state`, ...ent(p, c.entity), ...(c.above ? [`${p}above: ${c.above}`] : []), ...(c.below ? [`${p}below: ${c.below}`] : [])]
    case 'time': return [`    - condition: time`, ...(c.after ? [`${p}after: ${q(hhmm(c.after))}`] : []), ...(c.before ? [`${p}before: ${q(hhmm(c.before))}`] : []), ...(c.weekdays ? [`${p}weekday:`, ...c.weekdays.split(',').map((d) => `${p}  - ${d.trim().toLowerCase().slice(0, 3)}`)] : [])]
    case 'sun': return c.sun === 'after_sunset' ? [`    - condition: sun`, `${p}after: sunset`] : c.sun === 'before_sunrise' ? [`    - condition: sun`, `${p}before: sunrise`] : [`    - condition: sun`, `${p}after: sunrise`, `${p}before: sunset`]
  }
}
function action(a: Action): string[] {
  const p = '      '
  const target = (e: string) => [`${p}target:`, ...ent(`${p}  `, e)]
  switch (a.kind) {
    case 'on': case 'off': case 'toggle': {
      const dom = domainOf(entities(a.entity)[0] ?? 'homeassistant') || 'homeassistant'
      const svc = ['light', 'switch', 'fan', 'input_boolean', 'media_player', 'climate', 'cover'].includes(dom) ? dom : 'homeassistant'
      const name = a.kind === 'on' ? 'turn_on' : a.kind === 'off' ? 'turn_off' : 'toggle'
      return [`    - action: ${svc}.${name}`, ...target(a.entity), ...(a.kind === 'on' && dom === 'light' && a.brightness ? [`${p}data:`, `${p}  brightness_pct: ${a.brightness}`] : [])]
    }
    case 'notify': return [`    - action: notify.${a.target.replace(/^notify\./, '') || 'notify'}`, `${p}data:`, ...(a.title ? [`${p}  title: ${q(a.title)}`] : []), `${p}  message: ${q(a.message)}`]
    case 'climate': return [`    - action: climate.set_temperature`, ...target(a.entity), `${p}data:`, `${p}  temperature: ${a.temp || 18}`]
    case 'scene': return [`    - action: scene.turn_on`, ...target(a.entity)]
    case 'delay': return [`    - delay:`, `${p}  minutes: ${a.minutes}`]
    case 'custom': return [`    - action: ${a.service}`, ...(a.entity ? target(a.entity) : []), ...(a.data.trim() ? [`${p}data:`, ...a.data.split('\n').filter(Boolean).map((l) => `${p}  ${l}`)] : [])]
  }
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'automation'

export function automationYaml(a: Automation, id = slug(a.alias)): string {
  const L = [`- id: ${q(id)}`, `  alias: ${q(a.alias || 'New automation')}`]
  if (a.description) L.push(`  description: ${q(a.description)}`)
  L.push('  triggers:', ...a.triggers.flatMap(trigger))
  L.push(a.conditions.length ? '  conditions:' : '  conditions: []', ...a.conditions.flatMap(condition))
  L.push('  actions:', ...a.actions.flatMap(action))
  L.push(`  mode: ${a.mode}`)
  return L.join('\n')
}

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
  { label: 'Average of two temperatures', s: { name: 'Downstairs average temperature', state: "{{ ((states('sensor.lounge_temperature') | float(0)) + (states('sensor.kitchen_temperature') | float(0))) / 2 | round(1) }}", unit: '°C', deviceClass: 'temperature', stateClass: 'measurement', icon: '' } },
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

const ENTITY = /^[a-z_]+\.[a-z0-9_]+$/
export function checks(a: Automation): { level: 'warn' | 'info' | 'ok'; text: string }[] {
  const out: { level: 'warn' | 'info' | 'ok'; text: string }[] = []
  const ents = [...a.triggers.filter((t) => t.kind === 'state' || t.kind === 'numeric').flatMap((t) => entities(t.entity)), ...a.conditions.filter((c) => c.kind === 'state' || c.kind === 'numeric').flatMap((c) => entities(c.entity)), ...a.actions.filter((x) => !['delay', 'notify', 'custom'].includes(x.kind)).flatMap((x) => entities(x.entity))]
  const bad = [...new Set(ents.filter((e) => !ENTITY.test(e)))]
  if (bad.length) out.push({ level: 'warn', text: `Entity IDs must be domain.object_id in lower case with underscores: ${bad.join(', ')}.` })
  if (a.triggers.some((t) => (t.kind === 'state' || t.kind === 'numeric') && !t.entity)) out.push({ level: 'warn', text: 'A trigger has no entity.' })
  if (a.triggers.some((t) => t.kind === 'numeric' && !t.above && !t.below)) out.push({ level: 'warn', text: 'A numeric trigger needs “above”, “below” or both.' })
  if (a.triggers.some((t) => t.kind === 'state' && !t.to && !t.from)) out.push({ level: 'info', text: 'A state trigger without “to” fires on every attribute change too. Set “to” unless that’s what you want.' })
  if (a.triggers.some((t) => t.kind === 'pattern') && !a.conditions.length) out.push({ level: 'info', text: 'A time pattern with no conditions runs its actions every time. Add a condition so it only acts when needed.' })
  if (a.actions.some((x) => x.kind === 'delay') && a.mode === 'single') out.push({ level: 'info', text: 'With a delay and mode “single”, new triggers are ignored while it waits. Use “restart” for motion lights so the timer resets.' })
  const self = a.triggers.flatMap((t) => entities(t.entity)).filter((e) => a.actions.some((x) => entities(x.entity).includes(e)))
  if (self.length) out.push({ level: 'warn', text: `${self[0]} is both a trigger and an action target, which can make the automation trigger itself in a loop.` })
  if (a.actions.some((x) => x.kind === 'notify' && !x.message)) out.push({ level: 'warn', text: 'A notification has no message.' })
  if (!a.alias) out.push({ level: 'info', text: 'Give the automation a name you’ll recognise in the logbook.' })
  if (!out.some((o) => o.level === 'warn')) out.push({ level: 'ok', text: 'Valid structure. Paste it into automations.yaml or the automation editor’s YAML mode, then check the trace after it first runs.' })
  return out
}

export function summary(a: Automation): string {
  const t = a.triggers.map((x) => x.kind === 'state' ? `${x.entity || '[entity]'} changes${x.to ? ` to ${x.to}` : ''}${x.forMin ? ` for ${x.forMin} min` : ''}` : x.kind === 'numeric' ? `${x.entity || '[entity]'} goes${x.above ? ` above ${x.above}` : ''}${x.below ? ` below ${x.below}` : ''}` : x.kind === 'time' ? `it’s ${x.at}` : x.kind === 'sun' ? `${x.event}${x.offset ? ` (${x.offset})` : ''}` : x.kind === 'pattern' ? `the clock matches minutes ${x.minutes}` : x.kind === 'mqtt' ? `a message arrives on ${x.topic}` : `Home Assistant ${x.haEvent === 'start' ? 'starts' : 'shuts down'}`).join(' or ')
  const c = a.conditions.map((x) => x.kind === 'state' ? `${x.entity} is ${x.state}` : x.kind === 'numeric' ? `${x.entity}${x.above ? ` > ${x.above}` : ''}${x.below ? ` < ${x.below}` : ''}` : x.kind === 'time' ? `between ${x.after} and ${x.before}` : x.sun === 'daylight' ? 'it’s daylight' : x.sun === 'after_sunset' ? 'it’s after sunset' : 'it’s before sunrise').join(' and ')
  return `When ${t || '…'}${c ? `, if ${c}` : ''}, then ${a.actions.length} action${a.actions.length === 1 ? '' : 's'}.`
}
