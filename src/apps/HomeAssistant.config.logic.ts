/**
 * Configuration tab for the Home Assistant YAML Generator: common configuration.yaml blocks, secrets,
 * and a package that gathers the other tabs' output into one file.
 * Keys checked against home-assistant.io (release 2026.12): recorder, logger, homeassistant, MQTT sensor,
 * binary sensor and switch, RESTful (rest:), command_line, shell_command, notify groups, zone, HomeKit Bridge,
 * and packages. The http: block moved to the UI in 2026.8, so it's described, not written.
 */
import { Document, isMap, isScalar, isSeq, Scalar, YAMLMap, YAMLSeq, type Pair } from 'yaml'
import { num, slug, type Check } from './HomeAssistant.logic'
import { parseHa } from './HomeAssistant.paste.logic'

export type BlockKind = 'recorder' | 'logger' | 'homeassistant' | 'mqtt_sensor' | 'mqtt_binary_sensor' | 'mqtt_switch' | 'rest' | 'command_line_sensor' | 'command_line_switch' | 'shell_command' | 'notify_group' | 'zone' | 'homekit' | 'http'
export const BLOCK_GROUPS: { label: string; kinds: [BlockKind, string][] }[] = [
  { label: 'System', kinds: [['homeassistant', 'Core settings (homeassistant:)'], ['recorder', 'Recorder: history and database size'], ['logger', 'Logger: log levels'], ['http', 'HTTP and reverse proxy (now in the UI)']] },
  { label: 'Entities from elsewhere', kinds: [['mqtt_sensor', 'MQTT sensor'], ['mqtt_binary_sensor', 'MQTT binary sensor'], ['mqtt_switch', 'MQTT switch'], ['rest', 'RESTful sensor (rest:)'], ['command_line_sensor', 'Command line sensor'], ['command_line_switch', 'Command line switch']] },
  { label: 'Other', kinds: [['shell_command', 'Shell command'], ['notify_group', 'Notification group'], ['zone', 'Zone'], ['homekit', 'HomeKit Bridge (homekit:)']] },
]
export const BLOCK_LABEL = Object.fromEntries(BLOCK_GROUPS.flatMap((g) => g.kinds)) as Record<BlockKind, string>

export type Block = {
  kind: BlockKind; name: string; uniqueId: string
  // recorder
  keepDays: string; commitInterval: string; excludeDomains: string; excludeEntities: string; excludeGlobs: string; includeDomains: string; includeEntities: string
  // logger
  defaultLevel: string; logs: string
  // homeassistant
  unitSystem: string; timeZone: string; currency: string; country: string; externalUrl: string; internalUrl: string; allowlist: string
  // mqtt
  stateTopic: string; commandTopic: string; valueTemplate: string; unit: string; deviceClass: string; stateClass: string; availabilityTopic: string; payloadOn: string; payloadOff: string; retain: boolean
  // rest
  resource: string; method: string; headers: string; scanInterval: string; jsonAttributes: string
  // command line / shell
  command: string; commandOn: string; commandOff: string; commandState: string
  // notify group
  members: string
  // zone
  latitude: string; longitude: string; radius: string; icon: string; passive: boolean
  // homekit
  port: string; mode: string; includeDomainsHk: string; excludeEntitiesHk: string
}
export const block = (p: Partial<Block>): Block => ({
  kind: 'recorder', name: '', uniqueId: '',
  keepDays: '10', commitInterval: '', excludeDomains: '', excludeEntities: '', excludeGlobs: '', includeDomains: '', includeEntities: '',
  defaultLevel: 'warning', logs: '',
  unitSystem: 'metric', timeZone: 'Europe/London', currency: 'GBP', country: 'GB', externalUrl: '', internalUrl: '', allowlist: '',
  stateTopic: '', commandTopic: '', valueTemplate: '', unit: '', deviceClass: '', stateClass: '', availabilityTopic: '', payloadOn: 'ON', payloadOff: 'OFF', retain: false,
  resource: '', method: 'GET', headers: '', scanInterval: '', jsonAttributes: '',
  command: '', commandOn: '', commandOff: '', commandState: '',
  members: '',
  latitude: '', longitude: '', radius: '100', icon: '', passive: false,
  port: '21063', mode: 'bridge', includeDomainsHk: '', excludeEntitiesHk: '',
  ...p,
})

const list = (s: string) => s.split(/\n|,/).map((x) => x.trim()).filter(Boolean)
const kv = (s: string) => Object.fromEntries(s.split('\n').map((l) => l.trim()).filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]))
type O = Record<string, unknown>
const put = (o: O, k: string, v: string, asNum = false) => { if (v.trim()) o[k] = asNum ? num(v.trim()) : v.trim() }
const idOf = (b: Block) => slug(b.name || b.kind)

/** Values that look like credentials become !secret references; the names are collected for secrets.yaml. */
export class Secret { constructor(public name: string) {} }
const SECRET_KEY = /pass(word)?|token|api[_-]?key|secret|authori[sz]ation|bearer|client_secret/i
function secretise(o: unknown, prefix: string, out: Map<string, string>, key = ''): unknown {
  if (typeof o === 'string') {
    if (/^\{\{|\{%/.test(o)) return o
    const cred = /^(\w+:\/\/)([^/@\s:]+):([^/@\s]+)@/.exec(o)
    if (cred || (SECRET_KEY.test(key) && o)) {
      const name = slug(`${prefix}_${key || 'url'}`)
      out.set(name, cred ? 'url with the username and password' : key)
      return new Secret(name)
    }
    return o
  }
  if (Array.isArray(o)) return o.map((x) => secretise(x, prefix, out, key))
  if (o && typeof o === 'object' && !(o instanceof Secret)) return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, secretise(v, prefix, out, k)]))
  return o
}

/** One block as { topLevelKey: value } ready to merge, or null for UI-only settings. */
export function blockObj(b0: Block, secrets: Map<string, string>): O | null {
  const b = block(b0)
  const id = idOf(b)
  const o: O = {}
  switch (b.kind) {
    case 'http': return null
    case 'recorder': {
      put(o, 'purge_keep_days', b.keepDays, true); put(o, 'commit_interval', b.commitInterval, true)
      const ex: O = {}; if (list(b.excludeDomains).length) ex.domains = list(b.excludeDomains); if (list(b.excludeEntities).length) ex.entities = list(b.excludeEntities); if (list(b.excludeGlobs).length) ex.entity_globs = list(b.excludeGlobs)
      const inc: O = {}; if (list(b.includeDomains).length) inc.domains = list(b.includeDomains); if (list(b.includeEntities).length) inc.entities = list(b.includeEntities)
      if (Object.keys(inc).length) o.include = inc
      if (Object.keys(ex).length) o.exclude = ex
      return { recorder: o }
    }
    case 'logger': { o.default = b.defaultLevel; const l = kv(b.logs); if (Object.keys(l).length) o.logs = l; return { logger: o } }
    case 'homeassistant': {
      put(o, 'name', b.name); put(o, 'unit_system', b.unitSystem); put(o, 'time_zone', b.timeZone); put(o, 'currency', b.currency); put(o, 'country', b.country)
      put(o, 'external_url', b.externalUrl); put(o, 'internal_url', b.internalUrl)
      if (list(b.allowlist).length) o.allowlist_external_dirs = list(b.allowlist)
      return { homeassistant: o }
    }
    case 'mqtt_sensor': case 'mqtt_binary_sensor': case 'mqtt_switch': {
      o.name = b.name || 'MQTT entity'; o.unique_id = b.uniqueId.trim() || id
      put(o, 'state_topic', b.stateTopic)
      if (b.kind === 'mqtt_switch') { put(o, 'command_topic', b.commandTopic); put(o, 'payload_on', b.payloadOn); put(o, 'payload_off', b.payloadOff); if (b.retain) o.retain = true }
      if (b.kind === 'mqtt_binary_sensor') { put(o, 'payload_on', b.payloadOn); put(o, 'payload_off', b.payloadOff) }
      put(o, 'value_template', b.valueTemplate)
      if (b.kind === 'mqtt_sensor') { put(o, 'unit_of_measurement', b.unit); put(o, 'state_class', b.stateClass) }
      put(o, 'device_class', b.deviceClass); put(o, 'availability_topic', b.availabilityTopic)
      return { mqtt: { [b.kind.replace('mqtt_', '')]: [o] } }
    }
    case 'rest': {
      const r: O = { resource: b.resource.trim() }
      if (b.method !== 'GET') r.method = b.method
      const h = kv(b.headers); if (Object.keys(h).length) r.headers = h
      put(r, 'scan_interval', b.scanInterval, true)
      const s: O = { name: b.name || 'REST sensor', unique_id: b.uniqueId.trim() || id }
      put(s, 'value_template', b.valueTemplate); put(s, 'unit_of_measurement', b.unit); put(s, 'device_class', b.deviceClass)
      if (list(b.jsonAttributes).length) s.json_attributes = list(b.jsonAttributes)
      r.sensor = [s]
      return { rest: [secretise(r, id, secrets) as O] }
    }
    case 'command_line_sensor': {
      o.name = b.name || 'Command sensor'; o.unique_id = b.uniqueId.trim() || id; put(o, 'command', b.command)
      put(o, 'value_template', b.valueTemplate); put(o, 'unit_of_measurement', b.unit); put(o, 'scan_interval', b.scanInterval, true)
      return { command_line: [{ sensor: o }] }
    }
    case 'command_line_switch': {
      o.name = b.name || 'Command switch'; o.unique_id = b.uniqueId.trim() || id; put(o, 'command_on', b.commandOn); put(o, 'command_off', b.commandOff); put(o, 'command_state', b.commandState)
      return { command_line: [{ switch: o }] }
    }
    case 'shell_command': return { shell_command: { [id]: b.command.trim() } }
    case 'notify_group': return { notify: [{ platform: 'group', name: b.name || 'Everyone', services: list(b.members).map((m) => ({ action: m.replace(/^notify\./, '') })) }] }
    case 'zone': {
      o.name = b.name || 'Zone'; put(o, 'latitude', b.latitude, true); put(o, 'longitude', b.longitude, true); put(o, 'radius', b.radius, true); put(o, 'icon', b.icon)
      if (b.passive) o.passive = true
      return { zone: [o] }
    }
    case 'homekit': {
      put(o, 'name', b.name); if (b.port.trim() && b.port !== '21063') o.port = num(b.port); if (b.mode !== 'bridge') o.mode = b.mode
      const f: O = {}; if (list(b.includeDomainsHk).length) f.include_domains = list(b.includeDomainsHk); if (list(b.excludeEntitiesHk).length) f.exclude_entities = list(b.excludeEntitiesHk)
      if (Object.keys(f).length) o.filter = f
      return { homekit: [o] }
    }
  }
}

// ---------- Merging into one document ----------

/** Read a builder's YAML output back into plain values (with !secret kept as Secret). */
export function yamlToValue(y: string): unknown {
  const doc = parseHa(y)
  const walk = (n: unknown): unknown => {
    if (isScalar(n)) return n.tag === '!secret' ? new Secret(String(n.value)) : n.value
    if (isSeq(n)) return n.items.map(walk)
    if (isMap(n)) return Object.fromEntries(n.items.map((p) => [String((p as Pair).key && isScalar((p as Pair).key) ? ((p as Pair).key as Scalar).value : ''), walk((p as Pair).value)]))
    return n
  }
  return walk(doc.contents)
}
export function yamlToObj(y: string): O {
  const v = yamlToValue(y)
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as O) : {}
}
/** A tab's output as a package part: automations.yaml is a list, so it goes under automation:. */
export function partFrom(source: string, y: string, wrap?: string): Part | null {
  if (!y.trim()) return null
  const v = yamlToValue(y)
  if (wrap) return { source, obj: { [wrap]: v } }
  return v && typeof v === 'object' && !Array.isArray(v) ? { source, obj: v as O } : null
}

export type Part = { source: string; obj: O }
/** Lists join; maps merge key by key and report duplicates (Home Assistant needs keyed entries to be unique). */
export function mergeParts(parts: Part[]): { obj: O; dupes: string[] } {
  const obj: O = {}
  const dupes: string[] = []
  for (const p of parts) for (const [k, v] of Object.entries(p.obj)) {
    const cur = obj[k]
    if (cur === undefined) obj[k] = Array.isArray(v) ? [...v] : v && typeof v === 'object' && !(v instanceof Secret) ? { ...(v as O) } : v
    else if (Array.isArray(cur) && Array.isArray(v)) cur.push(...v)
    else if (k === 'mqtt' && typeof cur === 'object' && typeof v === 'object') {
      for (const [d, l] of Object.entries(v as O)) { const c = (cur as O)[d]; (cur as O)[d] = Array.isArray(c) ? [...c, ...(l as unknown[])] : l }
    } else if (cur && typeof cur === 'object' && v && typeof v === 'object' && !Array.isArray(cur)) {
      for (const [kk, vv] of Object.entries(v as O)) { if (kk in (cur as O)) dupes.push(`${k}.${kk}`); (cur as O)[kk] = vv }
    } else dupes.push(k)
  }
  return { obj, dupes }
}

export function toYamlDoc(obj: O, comment?: string): string {
  const doc = new Document()
  const node = (v: unknown): unknown => {
    if (v instanceof Secret) { const s = new Scalar(v.name); s.tag = '!secret'; return s }
    if (Array.isArray(v)) { const q = new YAMLSeq(); q.items = v.map(node) as never[]; return q }
    if (v && typeof v === 'object') { const m = new YAMLMap(); for (const [k, x] of Object.entries(v)) m.set(k, node(x)); return m }
    // Home Assistant reads YAML 1.1, where on, off, yes and no are booleans: keep those strings quoted.
    if (typeof v === 'string' && /^(on|off|yes|no|y|n|true|false|null|~)$/i.test(v)) { const s = new Scalar(v); s.type = Scalar.QUOTE_DOUBLE; return s }
    return v
  }
  doc.contents = node(obj) as YAMLMap
  if (comment) doc.commentBefore = ` ${comment}`
  return doc.toString({ lineWidth: 0 })
}

export function secretsYaml(secrets: Map<string, string>): string {
  if (!secrets.size) return ''
  return `# secrets.yaml: put the real values here; never share this file.\n${[...secrets].map(([k, what]) => `${k}: "REPLACE_ME"  # ${what}`).join('\n')}\n`
}

export function configYaml(blocks: Block[]): { yaml: string; secrets: Map<string, string>; dupes: string[] } {
  const secrets = new Map<string, string>()
  const parts = blocks.map((b) => ({ source: BLOCK_LABEL[block(b).kind], obj: blockObj(b, secrets) })).filter((p): p is Part => !!p.obj)
  const { obj, dupes } = mergeParts(parts)
  return { yaml: Object.keys(obj).length ? toYamlDoc(obj) : '', secrets, dupes }
}

export const PACKAGE_LINE = 'homeassistant:\n  packages: !include_dir_named packages\n'

// ---------- Checks ----------

const ENTITY = /^[a-z_]+\.[a-z0-9_]+$/
const LEVELS = ['critical', 'fatal', 'error', 'warning', 'warn', 'info', 'debug', 'notset']
export function blockChecks(b0: Block): Check[] {
  const b = block(b0)
  const out: Check[] = []
  const w = (t: string) => out.push({ level: 'warn', text: `${BLOCK_LABEL[b.kind]}: ${t}` })
  const i = (t: string) => out.push({ level: 'info', text: `${BLOCK_LABEL[b.kind]}: ${t}` })
  switch (b.kind) {
    case 'http': i('since Home Assistant 2026.8 this is set in the UI (Settings → System → Network): turn on Trust X-Forwarded-For and add your proxy under Trusted proxies. An old http: block is imported and removed, so it isn’t written here.'); break
    case 'recorder':
      if (b.keepDays.trim() && !(Number(b.keepDays) >= 1)) w('keep at least 1 day.')
      if (Number(b.keepDays) > 30) i('more than 30 days of history makes the database large; long-term statistics are kept anyway for sensors with a state class.')
      if ((b.includeDomains || b.includeEntities) && !(b.excludeDomains || b.excludeEntities || b.excludeGlobs)) i('with include, only what you list is recorded; everything else has no history.')
      if ([...list(b.excludeEntities), ...list(b.includeEntities)].some((e) => !ENTITY.test(e))) w('entity IDs must be domain.object_id.')
      break
    case 'logger': {
      if (!LEVELS.includes(b.defaultLevel)) w(`level must be one of ${LEVELS.join(', ')}.`)
      const bad = Object.entries(kv(b.logs)).filter(([, v]) => !LEVELS.includes(v)).map(([k]) => k)
      if (bad.length) w(`unknown level for ${bad.join(', ')}.`)
      if (b.defaultLevel === 'debug') i('debug for everything fills the log fast; set it per integration under logs instead.')
      break
    }
    case 'homeassistant':
      if (b.externalUrl.trim() && !/^https:\/\//.test(b.externalUrl.trim())) w('the external URL should be https://.')
      if (b.timeZone.trim() && !/^[A-Za-z_]+\/[A-Za-z_\-/]+$|^UTC$/.test(b.timeZone.trim())) w('the time zone is a name such as Europe/London.')
      i('settings set here are locked in the UI (Settings → System → General). Leave out any you’d rather change there.')
      break
    case 'mqtt_sensor': case 'mqtt_binary_sensor': case 'mqtt_switch':
      if (!b.stateTopic.trim() && b.kind !== 'mqtt_switch') w('state_topic is required.')
      if (b.kind === 'mqtt_switch' && !b.commandTopic.trim()) w('command_topic is required.')
      if (b.kind === 'mqtt_switch' && !b.stateTopic.trim()) i('with no state_topic the switch is optimistic: it shows what you last sent.')
      if (/[#+]/.test(b.stateTopic + b.commandTopic)) w('wildcards (# and +) can’t be used in an entity’s topics.')
      if (b.kind === 'mqtt_sensor' && b.unit && !b.stateClass) i('add a state class (measurement) to keep statistics and graphs.')
      break
    case 'rest':
      if (!/^https?:\/\//.test(b.resource.trim())) w('the resource is a full URL.')
      if (/^http:\/\//.test(b.resource.trim()) && !/^http:\/\/(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|localhost|[\w-]+\.local\b)/.test(b.resource.trim())) i('the URL is plain http over the internet; use https where you can.')
      if (!b.valueTemplate.trim()) i('without a value template the whole response becomes the state (cut off at 255 characters). For JSON use {{ value_json.field }}.')
      break
    case 'command_line_sensor': if (!b.command.trim()) w('command is required.'); if (!b.scanInterval.trim()) i('runs every 60 seconds by default; set scan_interval for anything slow.'); break
    case 'command_line_switch': if (!b.commandOn.trim() || !b.commandOff.trim()) w('command_on and command_off are both needed.'); break
    case 'shell_command':
      if (!b.command.trim()) w('add the command.')
      if (/\{\{/.test(b.command) && /[|>]|~/.test(b.command)) w('a command with a template runs without a shell, so pipes, redirects and ~ don’t work. Put them in a script file and call that.')
      if (!/^[a-z0-9_]+$/.test(idOf(b))) w('the name becomes the action; use lower case and underscores.')
      i('commands stop after 60 seconds.')
      break
    case 'notify_group':
      if (!list(b.members).length) w('add at least one notify action, such as mobile_app_alex_phone.')
      if (list(b.members).some((m) => /\s/.test(m))) w('members are action names with no spaces, such as mobile_app_alex_phone.')
      break
    case 'zone': {
      const la = Number(b.latitude), lo = Number(b.longitude)
      if (!b.latitude.trim() || !(la >= -90 && la <= 90)) w('latitude must be between -90 and 90.')
      if (!b.longitude.trim() || !(lo >= -180 && lo <= 180)) w('longitude must be between -180 and 180.')
      if (Number(b.radius) < 50) i('a radius under 50 m often misses arrivals; phones report location roughly.')
      break
    }
    case 'homekit':
      if (b.name.trim() && (b.name.trim().length < 3 || b.name.trim().length > 25)) w('the bridge name must be 3 to 25 characters.')
      if (b.mode === 'accessory') i('accessory mode exposes a single entity (needed for cameras, locks and some TVs): filter to exactly one.')
      i('an instance made in YAML is edited only in YAML; one made in the UI only in the UI.')
      break
  }
  return out
}

export function packageChecks(name: string, dupes: string[], parts: string[]): Check[] {
  const out: Check[] = []
  if (!/^[a-z0-9_]+$/.test(name)) out.push({ level: 'warn', text: 'A package name is lower case with no spaces (letters, numbers and underscores); it’s the file name.' })
  if (!parts.length) out.push({ level: 'warn', text: 'Tick at least one part to include.' })
  for (const d of dupes) out.push({ level: 'warn', text: `${d} appears twice. Entries keyed by name (scripts, helpers, shell commands) must be unique across packages and configuration.yaml.` })
  if (!out.some((o) => o.level === 'warn')) out.push({ level: 'ok', text: `Save it as packages/${name}.yaml next to configuration.yaml, add the packages line once, then check the configuration (Developer tools → YAML) and restart.` })
  return out
}

export type ConfigExample = { key: string; label: string; blocks: Block[] }
export const CONFIG_EXAMPLES: ConfigExample[] = [
  { key: 'recorder', label: 'Smaller database: recorder and logger', blocks: [block({ kind: 'recorder', keepDays: '7', excludeDomains: 'automation, update, camera', excludeGlobs: 'sensor.*_rssi, sensor.*_uptime' }), block({ kind: 'logger', defaultLevel: 'warning', logs: 'homeassistant.components.mqtt: info' })] },
  { key: 'mqtt', label: 'Zigbee2MQTT-style MQTT sensor and switch', blocks: [block({ kind: 'mqtt_sensor', name: 'Garage temperature', stateTopic: 'zigbee2mqtt/garage_sensor', valueTemplate: '{{ value_json.temperature }}', unit: '°C', deviceClass: 'temperature', stateClass: 'measurement', availabilityTopic: 'zigbee2mqtt/bridge/state' }), block({ kind: 'mqtt_switch', name: 'Garage heater', stateTopic: 'zigbee2mqtt/garage_plug', commandTopic: 'zigbee2mqtt/garage_plug/set', valueTemplate: '{{ value_json.state }}' })] },
  { key: 'rest', label: 'RESTful sensor with an API key (to secrets.yaml)', blocks: [block({ kind: 'rest', name: 'Solar forecast today', resource: 'https://api.example.com/v1/forecast?site=contoso', headers: 'Authorization: Bearer abc123\nAccept: application/json', valueTemplate: '{{ value_json.today_kwh }}', unit: 'kWh', deviceClass: 'energy', scanInterval: '3600' })] },
  { key: 'pi', label: 'Raspberry Pi: CPU temperature and a restart command', blocks: [block({ kind: 'command_line_sensor', name: 'CPU temperature', command: 'cat /sys/class/thermal/thermal_zone0/temp', valueTemplate: '{{ value | multiply(0.001) | round(1) }}', unit: '°C', scanInterval: '60' }), block({ kind: 'shell_command', name: 'restart_kiosk', command: 'systemctl --user restart kiosk' })] },
  { key: 'people', label: 'Notification group and a work zone', blocks: [block({ kind: 'notify_group', name: 'Family phones', members: 'mobile_app_alex_phone, mobile_app_sam_phone' }), block({ kind: 'zone', name: 'Contoso office', latitude: '51.5034', longitude: '-0.1276', radius: '150', icon: 'mdi:briefcase' })] },
  { key: 'homekit', label: 'HomeKit Bridge for lights and climate', blocks: [block({ kind: 'homekit', name: 'HA Bridge', includeDomainsHk: 'light, climate, cover', excludeEntitiesHk: 'light.garden_lights' })] },
]
