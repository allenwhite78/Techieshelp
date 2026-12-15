/**
 * Template entities for the Home Assistant YAML Generator.
 * Keys checked against home-assistant.io's template integration page (release 2026.12): the modern
 * `template:` format (the old `platform: template` format is no longer supported), plural `triggers`
 * for trigger-based templates, and the per-platform keys below.
 */
import {
  ac, actionsY, normalise, num, slug, toYaml, tr, triggerY,
  type Action, type Check, type M, type Sensor, type Trigger, type Y,
} from './HomeAssistant.logic'

export type TplKind = 'sensor' | 'binary_sensor' | 'switch' | 'button' | 'number' | 'select' | 'image' | 'weather'
export const TPL_LABEL: Record<TplKind, string> = {
  sensor: 'Sensor', binary_sensor: 'Binary sensor (on/off)', switch: 'Switch', button: 'Button', number: 'Number', select: 'Select (dropdown)', image: 'Image', weather: 'Weather',
}
export type TemplateEntity = {
  kind: TplKind; name: string; uniqueId: string; state: string; icon: string; availability: string; attributes: string
  unit: string; deviceClass: string; stateClass: string
  delayOn: string; delayOff: string; autoOff: string
  turnOn: Action[]; turnOff: Action[]; press: Action[]; setValue: Action[]; selectOption: Action[]
  min: string; max: string; step: string; options: string
  url: string; verifySsl: boolean
  condition: string; temperature: string; humidity: string; temperatureUnit: string; pressure: string; windSpeed: string
  triggered: boolean; triggers: Trigger[]
}
export const tpl = (p: Partial<TemplateEntity>): TemplateEntity => ({
  kind: 'sensor', name: '', uniqueId: '', state: '', icon: '', availability: '', attributes: '', unit: '', deviceClass: '', stateClass: '',
  delayOn: '', delayOff: '', autoOff: '', turnOn: [], turnOff: [], press: [], setValue: [], selectOption: [],
  min: '0', max: '100', step: '1', options: '', url: '', verifySsl: true,
  condition: '', temperature: '', humidity: '', temperatureUnit: '°C', pressure: '', windSpeed: '',
  triggered: false, triggers: [],
  ...p,
})
/** Bring a saved draft (or the old one-sensor form) up to the current shape. */
export function normaliseTpl(t: Partial<TemplateEntity> | undefined, old?: Sensor): TemplateEntity {
  if (!t && old) return tpl({ kind: 'sensor', name: old.name, state: old.state, unit: old.unit, deviceClass: old.deviceClass, stateClass: old.stateClass, icon: old.icon })
  const x = tpl(t ?? {})
  const acts = (l: Action[]) => normalise({ actions: l ?? [] }).actions
  return { ...x, turnOn: acts(x.turnOn), turnOff: acts(x.turnOff), press: acts(x.press), setValue: acts(x.setValue), selectOption: acts(x.selectOption), triggers: (x.triggers ?? []).map((y) => tr(y)) }
}

/** Lines of "name: template" become the attributes map. */
export function attributesOf(s: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const l of s.split('\n')) {
    const i = l.indexOf(':')
    if (i > 0 && l.slice(0, i).trim()) out[l.slice(0, i).trim()] = l.slice(i + 1).trim()
  }
  return out
}
const dur = (s: string) => (/^\d+$/.test(s.trim()) ? { seconds: Number(s) } : s.trim())
export const tplId = (t: TemplateEntity) => t.uniqueId.trim() || slug(t.name || 'my_template')

export function entityY(t: TemplateEntity): M {
  const e: M = { name: t.name || 'My template', unique_id: tplId(t) }
  const opt = (k: string, v: string | undefined) => { if (v && v.trim()) e[k] = v.trim() }
  const acts = (k: string, l: Action[]) => { if (l.length) e[k] = actionsY(l) }
  switch (t.kind) {
    case 'sensor': opt('state', t.state || '{{ 0 }}'); opt('unit_of_measurement', t.unit); opt('device_class', t.deviceClass); opt('state_class', t.stateClass); break
    case 'binary_sensor': opt('state', t.state || '{{ false }}'); opt('device_class', t.deviceClass); if (t.delayOn.trim()) e.delay_on = dur(t.delayOn); if (t.delayOff.trim()) e.delay_off = dur(t.delayOff); if (t.autoOff.trim()) e.auto_off = dur(t.autoOff); break
    case 'switch': opt('state', t.state); acts('turn_on', t.turnOn); acts('turn_off', t.turnOff); break
    case 'button': acts('press', t.press); opt('device_class', t.deviceClass); break
    case 'number': opt('state', t.state); e.min = num(t.min || '0'); e.max = num(t.max || '100'); e.step = num(t.step || '1'); opt('unit_of_measurement', t.unit); acts('set_value', t.setValue); break
    case 'select': opt('state', t.state); opt('options', t.options); acts('select_option', t.selectOption); break
    case 'image': opt('url', t.url); if (!t.verifySsl) e.verify_ssl = false; break
    case 'weather':
      opt('condition', t.condition); opt('temperature', t.temperature); opt('humidity', t.humidity); opt('pressure', t.pressure); opt('wind_speed', t.windSpeed)
      opt('temperature_unit', t.temperatureUnit); break
  }
  opt('icon', t.icon)
  opt('availability', t.availability)
  const at = attributesOf(t.attributes)
  if (Object.keys(at).length) e.attributes = at
  return e
}

export function templateEntityYaml(t0: TemplateEntity): string {
  const t = normaliseTpl(t0)
  const block: M = {}
  if (t.triggered) block.triggers = t.triggers.map(triggerY) as Y[]
  block[t.kind] = [entityY(t)]
  return toYaml({ template: [block] })
}

// ---------- Checks ----------

/** Units Home Assistant accepts for common device classes (from the sensor docs). */
const UNITS: Record<string, string[]> = {
  temperature: ['°C', '°F', 'K'], humidity: ['%'], battery: ['%'], moisture: ['%'], power_factor: ['%'],
  power: ['mW', 'W', 'kW', 'MW', 'GW', 'TW', 'BTU/h'], energy: ['J', 'kJ', 'MJ', 'GJ', 'mWh', 'Wh', 'kWh', 'MWh', 'GWh', 'TWh', 'cal', 'kcal', 'Mcal', 'Gcal'],
  voltage: ['µV', 'mV', 'V', 'kV', 'MV'], current: ['mA', 'A'], illuminance: ['lx'], frequency: ['Hz', 'kHz', 'MHz', 'GHz'],
  pressure: ['Pa', 'hPa', 'kPa', 'bar', 'cbar', 'mbar', 'mmHg', 'inHg', 'psi', 'mmH₂O'], duration: ['d', 'h', 'min', 's', 'ms', 'µs'],
}
const templates = (t: TemplateEntity) => [t.state, t.availability, t.options, t.url, t.condition, t.temperature, t.humidity, t.pressure, t.windSpeed, ...Object.values(attributesOf(t.attributes))].filter((s) => /\{\{|\{%/.test(s))

export function templateChecks(t0: TemplateEntity): Check[] {
  const t = normaliseTpl(t0)
  const out: Check[] = []
  const tpls = templates(t)
  const all = tpls.join('\n')
  if (!t.name.trim() && !t.uniqueId.trim()) out.push({ level: 'warn', text: 'Give it a name. The unique_id comes from it, and without a unique_id you can’t rename or change the entity in the UI.' })
  if (t.uniqueId.trim() && !/^[a-z0-9_]+$/.test(t.uniqueId.trim())) out.push({ level: 'info', text: 'Use a unique_id of lower-case letters, numbers and underscores; it must never change once the entity exists.' })
  // Templates
  if (/states\(\s*'[^']+'\s*\)\s*\|\s*(float|int)(?!\s*\()/.test(all)) out.push({ level: 'warn', text: 'A state is turned into a number without a default. Use | float(0) or | int(0), or an availability template, so “unavailable” doesn’t raise an error.' })
  if (/states\(\s*'[^']+'\s*\)\s*[-+*/<>]/.test(all)) out.push({ level: 'warn', text: 'A state is used in a sum or comparison as text. States are strings: add | float(0) first.' })
  if (/states\.[a-z_]+\.[a-z0-9_]+\.state\b/.test(all)) out.push({ level: 'warn', text: 'Use states(\'sensor.x\') rather than states.sensor.x.state: the second errors if the entity doesn’t exist yet.' })
  if (/[-+*/]\s*\d+(\.\d+)?\s*\|\s*(round|int|float)/.test(all)) out.push({ level: 'warn', text: 'A filter is applied to a number in a sum, such as / 2 | round(1). Filters bind tighter than maths, so that rounds the 2. Wrap the sum in brackets first: (a / 2) | round(1).' })
  if (['sensor', 'binary_sensor'].includes(t.kind) && !t.state.trim()) out.push({ level: 'warn', text: 'A state template is required.' })
  if (!t.triggered && /\bnow\(\)/.test(all)) out.push({ level: 'info', text: 'A template that uses now() is re-rendered at the start of every minute. For anything slower, a trigger-based template with a time pattern is lighter.' })
  if (/\bstates\.(sensor|light|binary_sensor|switch)\b(?!\.)/.test(all) && !t.triggered) out.push({ level: 'info', text: 'Looping over every entity of a domain re-renders on any change in that domain. Fine for a few dozen; for big systems use a trigger-based template or a label.' })
  // Per type
  if (t.kind === 'sensor') {
    const u = t.unit.trim(), dc = t.deviceClass.trim()
    if (dc && UNITS[dc] && u && !UNITS[dc]!.includes(u)) out.push({ level: 'warn', text: `“${u}” isn’t a unit Home Assistant accepts for device class ${dc}. Use ${UNITS[dc]!.join(', ')}.` })
    if (dc && UNITS[dc] && !u) out.push({ level: 'warn', text: `Device class ${dc} needs a unit, such as ${UNITS[dc]![0]}.` })
    if (u && !t.stateClass) out.push({ level: 'info', text: 'Add a state class (measurement, or total_increasing for meters) to keep long-term statistics and graphs.' })
    if (dc === 'energy' && t.stateClass === 'measurement') out.push({ level: 'warn', text: 'Energy sensors need state class total or total_increasing to appear in the Energy dashboard; measurement isn’t accepted for energy.' })
    if (dc === 'monetary' && t.stateClass === 'measurement') out.push({ level: 'warn', text: 'A monetary sensor can’t use state class measurement. Use total, or leave it empty.' })
  }
  if (t.kind === 'binary_sensor') {
    if (t.autoOff.trim() && !t.triggered) out.push({ level: 'warn', text: 'auto_off only works on a trigger-based binary sensor. Turn on “Update on triggers” or remove it.' })
    if (t.unit.trim()) out.push({ level: 'info', text: 'Binary sensors have no unit, so it’s left out.' })
  }
  if (t.kind === 'switch') {
    if (!t.turnOn.length || !t.turnOff.length) out.push({ level: 'warn', text: 'A template switch needs a turn on and a turn off action, or the switch does nothing.' })
    if (!t.state.trim()) out.push({ level: 'info', text: 'With no state template the switch is optimistic: it shows what you last pressed, not what the device is doing.' })
  }
  if (t.kind === 'button' && !t.press.length) out.push({ level: 'warn', text: 'A template button needs a press action.' })
  if (t.kind === 'number') {
    if (!t.setValue.length) out.push({ level: 'warn', text: 'A template number needs a set value action. The chosen number is in {{ value }}.' })
    if (Number(t.min) >= Number(t.max)) out.push({ level: 'warn', text: 'The minimum must be lower than the maximum.' })
  }
  if (t.kind === 'select') {
    if (!t.options.trim()) out.push({ level: 'warn', text: 'A template select needs an options template, such as {{ [\'Home\', \'Away\'] }}.' })
    if (!t.selectOption.length) out.push({ level: 'info', text: 'Without a select option action, choosing an option does nothing. The chosen option is in {{ option }}.' })
  }
  if (t.kind === 'image') {
    if (!t.url.trim()) out.push({ level: 'warn', text: 'A template image needs a URL.' })
    if (/^http:\/\//.test(t.url.trim())) out.push({ level: 'info', text: 'The image URL is plain http. Use https where the camera or site supports it.' })
    if (!t.verifySsl) out.push({ level: 'info', text: 'Certificate checks are off. Only do this for a device on your own network with a self-signed certificate.' })
  }
  if (t.kind === 'weather' && (!t.condition.trim() || !t.temperature.trim() || !t.humidity.trim())) out.push({ level: 'warn', text: 'A template weather entity needs condition, temperature and humidity templates.' })
  if (t.triggered && !t.triggers.length) out.push({ level: 'warn', text: 'A trigger-based template needs at least one trigger.' })
  if (t.icon.trim() && !/^(mdi:[a-z0-9-]+|\{\{[\s\S]*\}\})$/.test(t.icon.trim())) out.push({ level: 'warn', text: 'Icons are written as mdi:name (or a template that returns one).' })
  if (!out.some((o) => o.level === 'warn')) out.push({ level: 'ok', text: 'Valid structure. Add it under template: in configuration.yaml (merge with any template: block you already have), then reload template entities.' })
  return out
}

// ---------- Examples ----------

export type TplExample = { key: string; label: string; t: TemplateEntity }
export const TEMPLATE_EXAMPLES: TplExample[] = [
  { key: 'avg', label: 'Sensor: average of two temperatures', t: tpl({ name: 'Downstairs average temperature', state: "{{ ['sensor.lounge_temperature', 'sensor.kitchen_temperature'] | map('states') | select('is_number') | map('float') | list | average(0) | round(1) }}", unit: '°C', deviceClass: 'temperature', stateClass: 'measurement' }) },
  { key: 'kw', label: 'Sensor: power in kW, unavailable when the meter is', t: tpl({ name: 'House power kW', state: "{{ (states('sensor.house_power') | float(0) / 1000) | round(2) }}", availability: "{{ has_value('sensor.house_power') }}", unit: 'kW', deviceClass: 'power', stateClass: 'measurement' }) },
  { key: 'windows', label: 'Binary sensor: any window open, with a list', t: tpl({ kind: 'binary_sensor', name: 'Any window open', deviceClass: 'window', delayOn: '30', state: "{{ states.binary_sensor | selectattr('attributes.device_class', 'defined') | selectattr('attributes.device_class', 'eq', 'window') | selectattr('state', 'eq', 'on') | list | count > 0 }}", attributes: "open: {{ states.binary_sensor | selectattr('attributes.device_class', 'defined') | selectattr('attributes.device_class', 'eq', 'window') | selectattr('state', 'eq', 'on') | map(attribute='name') | join(', ') }}" }) },
  { key: 'doorbell', label: 'Binary sensor: doorbell pressed (trigger-based, turns off itself)', t: tpl({ kind: 'binary_sensor', name: 'Doorbell pressed', triggered: true, triggers: [tr({ kind: 'event', eventType: 'doorbell_pressed' })], state: '{{ true }}', autoOff: '10' }) },
  { key: 'daily', label: 'Sensor: today’s high, updated hourly (trigger-based)', t: tpl({ name: 'Outside temperature at the hour', triggered: true, triggers: [tr({ kind: 'pattern', minutes: '0' })], state: "{{ states('sensor.outside_temperature') | float(0) | round(1) }}", unit: '°C', deviceClass: 'temperature', stateClass: 'measurement' }) },
  { key: 'switch', label: 'Switch: garage door as a switch', t: tpl({ kind: 'switch', name: 'Garage door', state: "{{ is_state('cover.garage_door', 'open') }}", turnOn: [], turnOff: [], icon: 'mdi:garage' }) },
  { key: 'button', label: 'Button: restart the router', t: tpl({ kind: 'button', name: 'Restart router', deviceClass: 'restart', icon: 'mdi:router-wireless' }) },
  { key: 'number', label: 'Number: heating boost minutes', t: tpl({ kind: 'number', name: 'Boost minutes', state: "{{ states('input_number.boost_minutes') | int(30) }}", min: '15', max: '120', step: '15', unit: 'min', icon: 'mdi:timer' }) },
  { key: 'select', label: 'Select: house mode', t: tpl({ kind: 'select', name: 'House mode', state: "{{ states('input_select.house_mode') }}", options: "{{ ['Home', 'Away', 'Night'] }}" }) },
  { key: 'image', label: 'Image: camera snapshot from a URL', t: tpl({ kind: 'image', name: 'Driveway snapshot', url: 'https://192.0.2.10/snapshot.jpg', verifySsl: true }) },
  { key: 'weather', label: 'Weather: from your own sensors', t: tpl({ kind: 'weather', name: 'Garden weather', condition: "{{ states('weather.forecast_home') }}", temperature: "{{ states('sensor.garden_temperature') | float(0) }}", humidity: "{{ states('sensor.garden_humidity') | float(0) }}", pressure: "{{ states('sensor.garden_pressure') | float(0) }}", temperatureUnit: '°C' }) },
]
// The actions the switch, button, number and select examples run.
for (const e of TEMPLATE_EXAMPLES) {
  if (e.key === 'switch') { e.t.turnOn = [ac({ kind: 'cover_open', entity: 'cover.garage_door' })]; e.t.turnOff = [ac({ kind: 'cover_close', entity: 'cover.garage_door' })] }
  if (e.key === 'button') e.t.press = [ac({ kind: 'on', entity: 'switch.router_plug_restart' })]
  if (e.key === 'number') e.t.setValue = [ac({ kind: 'custom', service: 'input_number.set_value', entity: 'input_number.boost_minutes', data: 'value: "{{ value }}"' })]
  if (e.key === 'select') e.t.selectOption = [ac({ kind: 'custom', service: 'input_select.select_option', entity: 'input_select.house_mode', data: 'option: "{{ option }}"' })]
}

// ---------- Jinja snippets ----------

export type Snippet = { key: string; group: string; label: string; for: 'sensor' | 'binary_sensor' | 'availability' | 'attribute'; template: string; unit?: string; deviceClass?: string; stateClass?: string; why: string }
export const SNIPPETS: Snippet[] = [
  // Several sensors
  { key: 'avg', group: 'Several sensors', label: 'Average of several sensors', for: 'sensor', template: "{{ ['sensor.lounge_temperature', 'sensor.kitchen_temperature'] | map('states') | select('is_number') | map('float') | list | average(0) | round(1) }}", unit: '°C', deviceClass: 'temperature', stateClass: 'measurement', why: 'select(\'is_number\') drops sensors that are unavailable, and average(0) gives 0 if none are left.' },
  { key: 'min', group: 'Several sensors', label: 'Lowest of several sensors', for: 'sensor', template: "{{ (['sensor.lounge_temperature', 'sensor.bedroom_temperature'] | map('states') | select('is_number') | map('float') | list or [0]) | min }}", unit: '°C', deviceClass: 'temperature', stateClass: 'measurement', why: 'or [0] stops min failing on an empty list when every sensor is unavailable.' },
  { key: 'max', group: 'Several sensors', label: 'Highest of several sensors', for: 'sensor', template: "{{ (['sensor.lounge_temperature', 'sensor.bedroom_temperature'] | map('states') | select('is_number') | map('float') | list or [0]) | max }}", unit: '°C', deviceClass: 'temperature', stateClass: 'measurement', why: 'Same guard as the lowest: or [0] for an empty list.' },
  { key: 'diff', group: 'Several sensors', label: 'Difference between two sensors', for: 'sensor', template: "{{ (states('sensor.indoor_temperature') | float(0) - states('sensor.outside_temperature') | float(0)) | round(1) }}", unit: '°C', deviceClass: 'temperature', stateClass: 'measurement', why: 'Each state gets | float(0) before the subtraction; brackets go round the sum before rounding.' },
  { key: 'pct', group: 'Several sensors', label: 'Share of a total, as %', for: 'sensor', template: "{% set used = states('sensor.house_energy_today') | float(0) %}{{ ((states('sensor.solar_energy_today') | float(0) / used * 100) if used > 0 else 0) | round(0) }}", unit: '%', stateClass: 'measurement', why: 'Checks the total is above 0 so it never divides by zero.' },
  // Counting
  { key: 'lights', group: 'Counting and lists', label: 'Number of lights on', for: 'sensor', template: "{{ states.light | selectattr('state', 'eq', 'on') | list | count }}", stateClass: 'measurement', why: 'Counts every light entity that is on. No default needed: the count is always a number.' },
  { key: 'area', group: 'Counting and lists', label: 'Lights on in one area', for: 'sensor', template: "{{ area_entities('Lounge') | select('match', 'light\\\\.') | select('is_state', 'on') | list | count }}", stateClass: 'measurement', why: 'area_entities uses the area’s name or ID from your Home Assistant, so it follows when you move devices.' },
  { key: 'label', group: 'Counting and lists', label: 'Entities with a label that are on', for: 'sensor', template: "{{ label_entities('Security') | select('is_state', 'on') | list | count }}", stateClass: 'measurement', why: 'Labels let you group entities across areas without editing the template.' },
  { key: 'openlist', group: 'Counting and lists', label: 'List of open windows', for: 'attribute', template: "{{ states.binary_sensor | selectattr('attributes.device_class', 'defined') | selectattr('attributes.device_class', 'eq', 'window') | selectattr('state', 'eq', 'on') | map(attribute='name') | join(', ') or 'None' }}", why: 'selectattr(…, \'defined\') skips sensors with no device class; or \'None\' gives text when nothing is open. Long text belongs in an attribute: a state is cut off at 255 characters.' },
  { key: 'battery', group: 'Counting and lists', label: 'Batteries below 20%', for: 'attribute', template: "{% set ns = namespace(low=[]) %}{% for s in states.sensor | selectattr('attributes.device_class', 'defined') | selectattr('attributes.device_class', 'eq', 'battery') %}{% if s.state | is_number and s.state | float < 20 %}{% set ns.low = ns.low + [s.name] %}{% endif %}{% endfor %}{{ ns.low | join(', ') or 'None' }}", why: 'A namespace lets the loop build a list; is_number skips batteries that are unavailable.' },
  { key: 'people', group: 'Counting and lists', label: 'Who is home', for: 'attribute', template: "{{ states.person | selectattr('state', 'eq', 'home') | map(attribute='name') | join(', ') or 'Nobody' }}", why: 'Uses person entities, which combine each person’s trackers.' },
  // On/off
  { key: 'anyone', group: 'On or off', label: 'Anyone home', for: 'binary_sensor', template: "{{ states.person | selectattr('state', 'eq', 'home') | list | count > 0 }}", deviceClass: 'occupancy', why: 'A binary sensor’s state template returns true or false.' },
  { key: 'anywindow', group: 'On or off', label: 'Any window open', for: 'binary_sensor', template: "{{ states.binary_sensor | selectattr('attributes.device_class', 'defined') | selectattr('attributes.device_class', 'eq', 'window') | selectattr('state', 'eq', 'on') | list | count > 0 }}", deviceClass: 'window', why: 'Pair with a delay on of 30 seconds so a window opened briefly doesn’t count.' },
  { key: 'weekend', group: 'On or off', label: 'It’s the weekend', for: 'binary_sensor', template: '{{ now().weekday() >= 5 }}', why: 'weekday() is 0 for Monday, so 5 and 6 are Saturday and Sunday.' },
  { key: 'above', group: 'On or off', label: 'Above a threshold set by a helper', for: 'binary_sensor', template: "{{ states('sensor.lounge_humidity') | float(0) > states('input_number.humidity_limit') | float(70) }}", deviceClass: 'moisture', why: 'The limit lives in a helper so you can change it from the dashboard.' },
  { key: 'iif', group: 'On or off', label: 'Text for on and off (iif)', for: 'sensor', template: "{{ iif(is_state('binary_sensor.front_door', 'on'), 'Open', 'Closed') }}", why: 'iif(condition, if true, if false) is shorter than an if/else block.' },
  // Time
  { key: 'since', group: 'Time', label: 'Minutes since a door last changed', for: 'sensor', template: "{{ ((now() - states['binary_sensor.front_door'].last_changed).total_seconds() / 60) | round(0) }}", unit: 'min', deviceClass: 'duration', stateClass: 'measurement', why: 'states[\'…\'] with brackets reads the last-changed time. now() makes it update each minute.' },
  { key: 'relative', group: 'Time', label: 'How long ago, in words', for: 'attribute', template: "{{ relative_time(states['binary_sensor.front_door'].last_changed) }}", why: 'relative_time gives text such as “5 minutes”.' },
  { key: 'days', group: 'Time', label: 'Days until a date', for: 'sensor', template: "{{ ((as_datetime('2027-05-28') | as_local) - today_at()).days }}", unit: 'd', deviceClass: 'duration', why: 'today_at() is midnight today in your time zone; as_local puts the date in the same zone before subtracting.' },
  { key: 'sunrise', group: 'Time', label: 'Next sunrise as HH:MM', for: 'sensor', template: "{{ as_timestamp(state_attr('sun.sun', 'next_rising')) | timestamp_custom('%H:%M') }}", why: 'next_rising is tomorrow’s sunrise once today’s has passed.' },
  { key: 'part', group: 'Time', label: 'Part of the day', for: 'sensor', template: "{% set h = now().hour %}{{ 'Night' if h < 6 else 'Morning' if h < 12 else 'Afternoon' if h < 18 else 'Evening' }}", why: 'A chain of if … else picks one label from the hour.' },
  // Units
  { key: 'kw', group: 'Units and maths', label: 'Watts to kilowatts', for: 'sensor', template: "{{ (states('sensor.house_power') | float(0) / 1000) | round(2) }}", unit: 'kW', deviceClass: 'power', stateClass: 'measurement', why: 'Brackets round the result, not the 1000.' },
  { key: 'f2c', group: 'Units and maths', label: '°F to °C', for: 'sensor', template: "{{ ((states('sensor.outside_temperature_f') | float(0) - 32) * 5 / 9) | round(1) }}", unit: '°C', deviceClass: 'temperature', stateClass: 'measurement', why: 'Home Assistant can also convert units itself: in the entity’s settings, pick the display unit.' },
  { key: 'cost', group: 'Units and maths', label: 'Energy cost today', for: 'sensor', template: "{{ (states('sensor.energy_today') | float(0) * states('input_number.price_per_kwh') | float(0)) | round(2) }}", unit: 'GBP', deviceClass: 'monetary', stateClass: 'total', why: 'Keep the price in a helper; monetary sensors take total, not measurement.' },
  { key: 'attr', group: 'Units and maths', label: 'A number from an attribute', for: 'sensor', template: "{{ state_attr('climate.living_room', 'current_temperature') | float(0) }}", unit: '°C', deviceClass: 'temperature', stateClass: 'measurement', why: 'state_attr returns None when the attribute is missing, so | float(0) gives 0 instead of an error.' },
  // Availability
  { key: 'has', group: 'Availability', label: 'Only when the source has a value', for: 'availability', template: "{{ has_value('sensor.house_power') }}", why: 'has_value is false for unknown and unavailable, so the template entity shows unavailable instead of a wrong 0.' },
  { key: 'has2', group: 'Availability', label: 'Only when both sources have values', for: 'availability', template: "{{ has_value('sensor.indoor_temperature') and has_value('sensor.outside_temperature') }}", why: 'Use with the difference snippet so a missing sensor doesn’t give a false reading.' },
]
