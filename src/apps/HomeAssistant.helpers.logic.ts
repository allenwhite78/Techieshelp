/**
 * Helpers and YAML sensor platforms for the Home Assistant YAML Generator.
 * Keys checked against each integration's page on home-assistant.io (release 2026.12): input_* helpers,
 * counter, timer, schedule, group, utility_meter, integration, derivative, statistics, min_max, threshold,
 * trend and history_stats. Every one of these can also be made in the UI as a helper.
 */
import { num, slug, toYaml, type Check, type M, type Y } from './HomeAssistant.logic'

export type HelperKind =
  | 'input_boolean' | 'input_number' | 'input_text' | 'input_select' | 'input_datetime' | 'input_button' | 'counter' | 'timer' | 'schedule'
  | 'group' | 'utility_meter' | 'integration' | 'derivative' | 'statistics' | 'min_max' | 'threshold' | 'trend' | 'history_stats'

export const HELPER_GROUPS: { label: string; kinds: [HelperKind, string][] }[] = [
  { label: 'Helpers', kinds: [['input_boolean', 'Toggle (input_boolean)'], ['input_number', 'Number (input_number)'], ['input_text', 'Text (input_text)'], ['input_select', 'Dropdown (input_select)'], ['input_datetime', 'Date and/or time (input_datetime)'], ['input_button', 'Button (input_button)'], ['counter', 'Counter'], ['timer', 'Timer'], ['schedule', 'Weekly schedule']] },
  { label: 'Groups', kinds: [['group', 'Group (lights, switches, sensors…)']] },
  { label: 'Sensors built from other sensors', kinds: [['utility_meter', 'Utility meter (daily/monthly, tariffs)'], ['integration', 'Integral: power to energy (Riemann sum)'], ['derivative', 'Derivative: rate of change'], ['statistics', 'Statistics: mean, max, change…'], ['min_max', 'Min/max/mean of several sensors'], ['threshold', 'Threshold: on above or below a value'], ['trend', 'Trend: rising or falling'], ['history_stats', 'History stats: time in a state']] },
]
export const HELPER_LABEL = Object.fromEntries(HELPER_GROUPS.flatMap((g) => g.kinds)) as Record<HelperKind, string>

export type HelperX = {
  kind: HelperKind; name: string; icon: string
  min: string; max: string; step: string; slider: boolean; unit: string; initial: string; options: string; pattern: string
  hasDate: boolean; hasTime: boolean; duration: string; restore: boolean
  schedule: string
  groupDomain: 'light' | 'switch' | 'binary_sensor' | 'cover' | 'fan' | 'sensor'; entities: string; all: boolean; sensorType: string
  source: string; cycle: string; tariffs: string; offset: string; netConsumption: boolean; deltaValues: boolean
  round: string; unitPrefix: string; unitTime: string; method: string; timeWindow: string
  characteristic: string; maxAgeHours: string; samplingSize: string
  lower: string; upper: string; hysteresis: string; deviceClass: string
  minGradient: string; sampleDuration: string; maxSamples: string; minSamples: string; invert: boolean
  state: string; hsType: string; start: string; end: string; hsDuration: string
}
export const hx = (p: Partial<HelperX>): HelperX => ({
  kind: 'input_boolean', name: '', icon: '', min: '', max: '', step: '', slider: true, unit: '', initial: '', options: '', pattern: '',
  hasDate: true, hasTime: false, duration: '00:05:00', restore: true, schedule: '',
  groupDomain: 'light', entities: '', all: false, sensorType: 'mean',
  source: '', cycle: 'daily', tariffs: '', offset: '', netConsumption: false, deltaValues: false,
  round: '', unitPrefix: '', unitTime: 'h', method: 'trapezoidal', timeWindow: '',
  characteristic: 'mean', maxAgeHours: '24', samplingSize: '', lower: '', upper: '', hysteresis: '', deviceClass: '',
  minGradient: '', sampleDuration: '', maxSamples: '', minSamples: '', invert: false,
  state: 'on', hsType: 'time', start: '{{ today_at() }}', end: '{{ now() }}', hsDuration: '',
  ...p,
})
/** Bring the old four-helper form's draft up to the current shape. */
export function normaliseHelper(h: Partial<HelperX> | undefined): HelperX {
  const x = hx(h ?? {})
  // The old form kept input_select options comma-separated.
  if (x.kind === 'input_select' && !x.options.includes('\n') && x.options.includes(',')) x.options = x.options.split(',').map((o) => o.trim()).filter(Boolean).join('\n')
  return x
}

const list = (s: string) => s.split(/\n|,/).map((x) => x.trim()).filter(Boolean)
const opt = (o: M, k: string, v: string) => { if (v.trim()) o[k] = num(v.trim()) }
const str = (o: M, k: string, v: string) => { if (v.trim()) o[k] = v.trim() }
export const helperId = (h: HelperX) => slug(h.name || h.kind)

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
const DAY_ALIAS: Record<string, string> = { mon: 'monday', tue: 'tuesday', tues: 'tuesday', wed: 'wednesday', thu: 'thursday', thur: 'thursday', thurs: 'thursday', fri: 'friday', sat: 'saturday', sun: 'sunday' }
export type Block = { day: string; from: string; to: string; line: string }
/** Lines like "mon-fri 06:30-08:00" or "saturday 08:00-10:00". */
export function scheduleBlocks(s: string): { blocks: Block[]; bad: string[] } {
  const blocks: Block[] = [], bad: string[] = []
  const day = (d: string) => DAY_ALIAS[d] ?? (DAYS.includes(d) ? d : '')
  const time = (t: string) => (/^\d{1,2}:\d{2}(:\d{2})?$/.test(t) ? (t.length <= 5 ? `${t.padStart(5, '0')}:00` : t.padStart(8, '0')) : '')
  for (const raw of s.split('\n')) {
    const line = raw.trim().toLowerCase()
    if (!line) continue
    const m = line.match(/^([a-z]+)(?:\s*-\s*([a-z]+))?\s+(\d{1,2}:\d{2}(?::\d{2})?)\s*-\s*(\d{1,2}:\d{2}(?::\d{2})?)$/)
    const d1 = m ? day(m[1]!) : '', d2 = m?.[2] ? day(m[2]) : d1
    const from = m ? time(m[3]!) : '', to = m ? time(m[4]!) : ''
    if (!m || !d1 || !d2 || !from || !to) { bad.push(raw.trim()); continue }
    const a = DAYS.indexOf(d1), b = DAYS.indexOf(d2)
    for (let i = a; i <= (b < a ? b + 7 : b); i++) blocks.push({ day: DAYS[i % 7]!, from, to, line: raw.trim() })
  }
  return { blocks, bad }
}

export function helperYamlX(h0: HelperX): string {
  const h = normaliseHelper(h0)
  const id = helperId(h)
  const named: M = { name: h.name || id, ...(h.icon.trim() ? { icon: h.icon.trim() } : {}) }
  const under = (domain: string, body: M): Y => ({ [domain]: { [id]: body } })
  const platform = (domain: string, body: M): Y => ({ [domain]: [body] })
  switch (h.kind) {
    case 'input_boolean': return toYaml(under('input_boolean', named) as M)
    case 'input_button': return toYaml(under('input_button', named) as M)
    case 'input_number': { const b: M = { ...named, min: num(h.min || '0'), max: num(h.max || '100') }; opt(b, 'step', h.step); b.mode = h.slider ? 'slider' : 'box'; str(b, 'unit_of_measurement', h.unit); opt(b, 'initial', h.initial); return toYaml(under('input_number', b) as M) }
    case 'input_text': { const b: M = { ...named }; opt(b, 'min', h.min); opt(b, 'max', h.max); str(b, 'pattern', h.pattern); str(b, 'initial', h.initial); return toYaml(under('input_text', b) as M) }
    case 'input_select': { const b: M = { ...named, options: list(h.options) }; str(b, 'initial', h.initial); return toYaml(under('input_select', b) as M) }
    case 'input_datetime': return toYaml(under('input_datetime', { ...named, has_date: h.hasDate, has_time: h.hasTime }) as M)
    case 'counter': { const b: M = { ...named }; opt(b, 'initial', h.initial); opt(b, 'step', h.step); opt(b, 'minimum', h.min); opt(b, 'maximum', h.max); if (!h.restore) b.restore = false; return toYaml(under('counter', b) as M) }
    case 'timer': return toYaml(under('timer', { ...named, duration: h.duration || '00:05:00', ...(h.restore ? { restore: true } : {}) }) as M)
    case 'schedule': {
      const b: M = { ...named }
      for (const d of DAYS) { const bl = scheduleBlocks(h.schedule).blocks.filter((x) => x.day === d); if (bl.length) b[d] = bl.map((x) => ({ from: x.from, to: x.to })) }
      return toYaml(under('schedule', b) as M)
    }
    case 'group': {
      const b: M = { platform: 'group', name: h.name || 'Group', unique_id: id, entities: list(h.entities) }
      if (h.groupDomain === 'sensor') { b.type = h.sensorType; str(b, 'unit_of_measurement', h.unit); str(b, 'device_class', h.deviceClass) }
      if (['light', 'switch', 'binary_sensor'].includes(h.groupDomain) && h.all) b.all = true
      if (h.groupDomain === 'binary_sensor' || h.groupDomain === 'cover') str(b, 'device_class', h.deviceClass)
      return toYaml(platform(h.groupDomain, b) as M)
    }
    case 'utility_meter': {
      const b: M = { source: h.source.trim(), cycle: h.cycle }
      if (list(h.tariffs).length) b.tariffs = list(h.tariffs)
      str(b, 'offset', h.offset)
      if (h.netConsumption) b.net_consumption = true
      if (h.deltaValues) b.delta_values = true
      return toYaml({ utility_meter: { [id]: b } })
    }
    case 'integration': case 'derivative': {
      const b: M = { platform: h.kind, source: h.source.trim(), name: h.name || id, unique_id: id }
      opt(b, 'round', h.round); str(b, 'unit_prefix', h.unitPrefix); str(b, 'unit_time', h.unitTime)
      if (h.kind === 'integration' && h.method !== 'trapezoidal') b.method = h.method
      if (h.kind === 'derivative') { str(b, 'time_window', h.timeWindow); str(b, 'unit', h.unit) }
      return toYaml(platform('sensor', b) as M)
    }
    case 'statistics': {
      const b: M = { platform: 'statistics', name: h.name || id, unique_id: id, entity_id: h.source.trim(), state_characteristic: h.characteristic }
      if (h.maxAgeHours.trim()) b.max_age = { hours: num(h.maxAgeHours) }
      opt(b, 'sampling_size', h.samplingSize); opt(b, 'precision', h.round)
      return toYaml(platform('sensor', b) as M)
    }
    case 'min_max': {
      const b: M = { platform: 'min_max', name: h.name || id, unique_id: id, type: h.sensorType, entity_ids: list(h.entities) }
      opt(b, 'round_digits', h.round)
      return toYaml(platform('sensor', b) as M)
    }
    case 'threshold': {
      const b: M = { platform: 'threshold', name: h.name || 'Threshold', entity_id: h.source.trim() }
      opt(b, 'lower', h.lower); opt(b, 'upper', h.upper); opt(b, 'hysteresis', h.hysteresis); str(b, 'device_class', h.deviceClass)
      return toYaml(platform('binary_sensor', b) as M)
    }
    case 'trend': {
      const s: M = { entity_id: h.source.trim(), friendly_name: h.name || id, unique_id: id }
      opt(s, 'min_gradient', h.minGradient); opt(s, 'sample_duration', h.sampleDuration); opt(s, 'max_samples', h.maxSamples); opt(s, 'min_samples', h.minSamples)
      str(s, 'device_class', h.deviceClass); if (h.invert) s.invert = true
      return toYaml(platform('binary_sensor', { platform: 'trend', sensors: { [id]: s } }) as M)
    }
    case 'history_stats': {
      const b: M = { platform: 'history_stats', name: h.name || id, unique_id: id, entity_id: h.source.trim(), state: list(h.state).length > 1 ? list(h.state) : h.state.trim(), type: h.hsType }
      str(b, 'start', h.start); str(b, 'end', h.end); str(b, 'duration', h.hsDuration)
      return toYaml(platform('sensor', b) as M)
    }
  }
}

const ENTITY = /^[a-z_]+\.[a-z0-9_]+$/
const PLATFORM_KINDS: HelperKind[] = ['group', 'integration', 'derivative', 'statistics', 'min_max', 'threshold', 'trend', 'history_stats']

export function helperChecks(h0: HelperX): Check[] {
  const h = normaliseHelper(h0)
  const out: Check[] = []
  const n = (s: string) => Number(s)
  const w = (text: string) => out.push({ level: 'warn', text })
  const i = (text: string) => out.push({ level: 'info', text })
  if (!h.name.trim()) w('Give it a name: the entity ID comes from it.')
  if (h.icon.trim() && !/^mdi:[a-z0-9-]+$/.test(h.icon.trim())) w('Icons are written as mdi:name.')
  switch (h.kind) {
    case 'input_number':
      if (!(n(h.min || '0') < n(h.max || '100'))) w('The minimum must be lower than the maximum.')
      if (h.step.trim() && !(n(h.step) > 0)) w('The step must be more than 0.')
      if (h.initial.trim() && (n(h.initial) < n(h.min || '0') || n(h.initial) > n(h.max || '100'))) w('The initial value is outside the minimum and maximum.')
      break
    case 'input_text':
      if (h.max.trim() && (n(h.max) > 255 || n(h.max) < 1)) w('A text helper holds at most 255 characters, so the maximum must be 1–255.')
      if (h.min.trim() && h.max.trim() && n(h.min) > n(h.max)) w('The minimum length is more than the maximum.')
      break
    case 'input_select': {
      const o = list(h.options)
      if (!o.length) w('A dropdown needs at least one option.')
      if (new Set(o).size !== o.length) w('Two options are the same.')
      if (h.initial.trim() && !o.includes(h.initial.trim())) w('The initial option isn’t in the list.')
      break
    }
    case 'input_datetime': if (!h.hasDate && !h.hasTime) w('Choose a date, a time or both.'); break
    case 'counter':
      if (h.min.trim() && h.max.trim() && !(n(h.min) < n(h.max))) w('The minimum must be lower than the maximum.')
      if (h.step.trim() && !(n(h.step) > 0)) w('The step must be more than 0.')
      break
    case 'timer': if (!/^\d{1,2}:\d{2}:\d{2}$/.test(h.duration.trim())) w('Write the duration as HH:MM:SS, such as 00:05:00.'); break
    case 'schedule': {
      const { blocks, bad } = scheduleBlocks(h.schedule)
      if (bad.length) w(`These lines aren’t day(s) and times: ${bad.join('; ')}. Write them like “mon-fri 06:30-08:00”.`)
      if (!blocks.length && !bad.length) w('Add at least one block, such as “mon-fri 06:30-08:00”.')
      if (blocks.some((b) => b.from >= b.to)) w('A block must end after it starts, and can’t cross midnight: split it into one block to 23:59:59 and one from 00:00 the next day.')
      for (const d of DAYS) {
        const bl = blocks.filter((b) => b.day === d).sort((a, b) => a.from.localeCompare(b.from))
        if (bl.some((b, k) => k > 0 && b.from < bl[k - 1]!.to)) { w(`Blocks overlap on ${d}; Home Assistant rejects overlapping blocks.`); break }
      }
      break
    }
    case 'group': {
      const e = list(h.entities)
      if (!e.length) w('A group needs its member entities.')
      const wrong = e.filter((x) => ENTITY.test(x) && !x.startsWith(`${h.groupDomain}.`))
      if (wrong.length) w(`A ${h.groupDomain} group should contain ${h.groupDomain} entities only: ${wrong.join(', ')}.`)
      const bad = e.filter((x) => !ENTITY.test(x))
      if (bad.length) w(`Entity IDs must be domain.object_id: ${bad.join(', ')}.`)
      if (h.groupDomain === 'sensor' && e.length < 2) i('A sensor group usually combines two or more sensors.')
      break
    }
    case 'utility_meter':
      if (/^sensor\.[a-z0-9_]*power/.test(h.source.trim())) w('A utility meter counts a running total, such as energy in kWh. For a power sensor in W, make an Integral helper first and meter that.')
      if (list(h.tariffs).length === 1) i('With one tariff you don’t need tariffs at all.')
      if (list(h.tariffs).length > 1) i('With tariffs, change the active one from an automation using the select entity Home Assistant creates (select.<meter name>).')
      if (h.offset.trim() && !/^\d{1,2}:\d{2}(:\d{2})?$/.test(h.offset.trim())) w('Write the offset as HH:MM or HH:MM:SS.')
      break
    case 'integration':
      if (h.method === 'trapezoidal') i('For a source that changes in steps (most power sensors), method left is usually more accurate than trapezoidal.')
      if (!h.unitPrefix && /power/.test(h.source)) i('For energy in kWh from power in W, set unit prefix k and time unit h.')
      break
    case 'statistics': if (!h.maxAgeHours.trim() && !h.samplingSize.trim()) w('Set a maximum age, a sampling size or both, so the sensor keeps a limited number of readings.'); break
    case 'min_max': if (list(h.entities).length < 2) w('Give at least two entities, all with the same unit.'); break
    case 'threshold': if (!h.lower.trim() && !h.upper.trim()) w('Set a lower limit, an upper limit or both.'); break
    case 'history_stats': {
      const given = [h.start, h.end, h.hsDuration].filter((x) => x.trim()).length
      if (given !== 2) w('Give exactly two of start, end and duration.')
      if (!h.state.trim()) w('Say which state to count, such as on or heat.')
      break
    }
    default: break
  }
  if (['utility_meter', 'integration', 'derivative', 'statistics', 'threshold', 'trend', 'history_stats'].includes(h.kind)) {
    if (!h.source.trim()) w('Choose the source entity.')
    else if (!ENTITY.test(h.source.trim())) w(`Entity IDs must be domain.object_id: ${h.source.trim()}.`)
  }
  if (PLATFORM_KINDS.includes(h.kind)) i('Paste this under the matching top-level key (sensor:, binary_sensor:, light: …) in configuration.yaml, merging with any list you already have; don’t add a second key of the same name.')
  if (!out.some((o) => o.level === 'warn')) out.push({ level: 'ok', text: `Valid structure. You can also create this in the UI under Settings → Devices & services → Helpers${PLATFORM_KINDS.includes(h.kind) || h.kind === 'utility_meter' ? '' : ', or keep it in YAML and reload'}.` })
  return out
}

export type HelperExample = { key: string; label: string; h: HelperX }
export const HELPER_EXAMPLES: HelperExample[] = [
  { key: 'guest', label: 'Toggle: guest mode', h: hx({ kind: 'input_boolean', name: 'Guest mode', icon: 'mdi:account-multiple' }) },
  { key: 'target', label: 'Number: target temperature', h: hx({ kind: 'input_number', name: 'Target temperature', min: '5', max: '25', step: '0.5', unit: '°C' }) },
  { key: 'mode', label: 'Dropdown: house mode', h: hx({ kind: 'input_select', name: 'House mode', options: 'Home\nAway\nNight\nHoliday' }) },
  { key: 'holiday', label: 'Date: holiday starts', h: hx({ kind: 'input_datetime', name: 'Holiday starts', hasDate: true, hasTime: false }) },
  { key: 'wakeup', label: 'Time: wake-up time', h: hx({ kind: 'input_datetime', name: 'Wake up', hasDate: false, hasTime: true }) },
  { key: 'note', label: 'Text: message for the dashboard', h: hx({ kind: 'input_text', name: 'Dashboard message', max: '100' }) },
  { key: 'reset', label: 'Button: reset the filter reminder', h: hx({ kind: 'input_button', name: 'Filter changed', icon: 'mdi:air-filter' }) },
  { key: 'counter', label: 'Counter: doorbell rings today', h: hx({ kind: 'counter', name: 'Doorbell rings', step: '1', min: '0' }) },
  { key: 'timer', label: 'Timer: bathroom fan run-on', h: hx({ kind: 'timer', name: 'Bathroom fan', duration: '00:10:00' }) },
  { key: 'schedule', label: 'Schedule: heating times', h: hx({ kind: 'schedule', name: 'Heating', schedule: 'mon-fri 06:30-08:30\nmon-fri 17:00-22:00\nsat-sun 08:00-22:30' }) },
  { key: 'lights', label: 'Group: downstairs lights', h: hx({ kind: 'group', name: 'Downstairs lights', groupDomain: 'light', entities: 'light.lounge, light.kitchen, light.hallway' }) },
  { key: 'temps', label: 'Group: mean of three temperatures', h: hx({ kind: 'group', name: 'House temperature', groupDomain: 'sensor', sensorType: 'mean', entities: 'sensor.lounge_temperature, sensor.kitchen_temperature, sensor.bedroom_temperature', unit: '°C', deviceClass: 'temperature' }) },
  { key: 'doors', label: 'Group: any door open', h: hx({ kind: 'group', name: 'Doors', groupDomain: 'binary_sensor', deviceClass: 'door', entities: 'binary_sensor.front_door, binary_sensor.back_door' }) },
  { key: 'meter', label: 'Utility meter: energy per day, peak and off-peak', h: hx({ kind: 'utility_meter', name: 'Energy daily', source: 'sensor.house_energy', cycle: 'daily', tariffs: 'peak\noffpeak' }) },
  { key: 'kwh', label: 'Integral: power (W) to energy (kWh)', h: hx({ kind: 'integration', name: 'Heat pump energy', source: 'sensor.heat_pump_power', unitPrefix: 'k', unitTime: 'h', method: 'left', round: '2' }) },
  { key: 'rate', label: 'Derivative: temperature change per hour', h: hx({ kind: 'derivative', name: 'Outside temperature change', source: 'sensor.outside_temperature', unitTime: 'h', timeWindow: '00:15:00', round: '1' }) },
  { key: 'stats', label: 'Statistics: humidity mean over 24 hours', h: hx({ kind: 'statistics', name: 'Bathroom humidity 24h mean', source: 'sensor.bathroom_humidity', characteristic: 'mean', maxAgeHours: '24', round: '1' }) },
  { key: 'minmax', label: 'Min/max: warmest room', h: hx({ kind: 'min_max', name: 'Warmest room', sensorType: 'max', entities: 'sensor.lounge_temperature, sensor.kitchen_temperature, sensor.bedroom_temperature' }) },
  { key: 'humid', label: 'Threshold: bathroom humid', h: hx({ kind: 'threshold', name: 'Bathroom humid', source: 'sensor.bathroom_humidity', upper: '70', hysteresis: '5', deviceClass: 'moisture' }) },
  { key: 'rising', label: 'Trend: outside temperature rising', h: hx({ kind: 'trend', name: 'Outside temperature rising', source: 'sensor.outside_temperature', sampleDuration: '7200', maxSamples: '120', minSamples: '20', minGradient: '0.0008', deviceClass: 'heat' }) },
  { key: 'heating', label: 'History stats: hours the heating was on today', h: hx({ kind: 'history_stats', name: 'Heating hours today', source: 'climate.living_room', state: 'heat', hsType: 'time' }) },
]
