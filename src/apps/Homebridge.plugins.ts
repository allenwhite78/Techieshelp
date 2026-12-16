// Homebridge Config Builder HB2 (smart home handoff §2.2, §2.3, §2.5): plugin forms from each plugin's own
// config.schema.json, checks against those schemas, and recipes. The schemas are in ./homebridge/plugins.json,
// built by scripts/homebridge/plugins.mjs from the exact npm versions listed there (Verified plugins only).
import data from './homebridge/plugins.json'
import type { Block, Check } from './Homebridge.logic'

export type SchemaNode = {
  type?: string; title?: string; description?: string; default?: unknown
  enum?: unknown[]; enumNames?: string[]; minimum?: number; maximum?: number; minLength?: number; maxLength?: number
  pattern?: string; format?: string; placeholder?: unknown; minItems?: number; maxItems?: number; uniqueItems?: boolean; multipleOf?: number
  properties?: Record<string, SchemaNode>; required?: string[]; items?: SchemaNode
}
export type PluginInfo = {
  name: string; version: string; label: string; alias: string; pluginType: 'platform' | 'accessory'; singular: boolean
  license: string; repository: string; homepage: string; engines: { homebridge: string; node: string }; schema: SchemaNode
}

export const PLUGINS = (data as unknown as { checked: string; plugins: PluginInfo[] }).plugins
export const PLUGINS_CHECKED = (data as unknown as { checked: string }).checked
export const pluginByAlias = (alias: string) => PLUGINS.find((p) => p.alias.toLowerCase() === alias.trim().toLowerCase())
export const installCommand = (p: PluginInfo) => `sudo hb-service add ${p.name}@${p.version}`
export const repoUrl = (p: PluginInfo) => p.repository.replace(/^ssh:\/\/git@github\.com/, 'https://github.com').replace(/^git@github\.com:/, 'https://github.com/')

type O = Record<string, unknown>
const isObj = (x: unknown): x is O => !!x && typeof x === 'object' && !Array.isArray(x)

/** The smallest valid settings for a plugin: its required fields, with the schema's default where it has one. */
export function defaultsFor(s: SchemaNode): unknown {
  if (s.type === 'object' || s.properties) {
    const o: O = {}
    for (const k of s.required ?? []) {
      const p = s.properties?.[k]
      if (p && p.default === undefined) o[k] = defaultsFor(p)
    }
    return o
  }
  if (s.default !== undefined) return s.default
  if (s.type === 'array') return []
  if (s.type === 'boolean') return false
  if (s.type === 'integer' || s.type === 'number') return s.minimum ?? 0
  if (s.enum?.length) return s.enum[0]
  return ''
}

/** A block's settings (without platform/accessory, name and _bridge), checked against the plugin's schema. */
export function validate(value: unknown, s: SchemaNode, path = ''): string[] {
  const at = path || 'settings'
  const out: string[] = []
  if (value === undefined || value === null) return out
  const t = s.type ?? (s.properties ? 'object' : undefined)
  if (s.enum && !s.enum.some((e) => JSON.stringify(e) === JSON.stringify(value))) {
    if (!(t === 'array')) out.push(`${at} is ${JSON.stringify(value)}, but the plugin accepts ${s.enum.slice(0, 8).map((e) => JSON.stringify(e)).join(', ')}${s.enum.length > 8 ? '…' : ''}.`)
  }
  switch (t) {
    case 'object': {
      if (!isObj(value)) { out.push(`${at} should be an object ({ … }).`); break }
      for (const k of s.required ?? []) {
        const v = value[k]
        // Some schemas mark settings "required" that have a default (the Homebridge UI writes it in, and the
        // plugins' own README examples leave them out): only a required setting without a default is missing.
        if ((v === undefined || v === null || v === '') && s.properties?.[k]?.default === undefined) out.push(`${path ? `${path}.` : ''}${k} is required by the plugin.`)
      }
      for (const [k, v] of Object.entries(value)) if (s.properties?.[k]) out.push(...validate(v, s.properties[k]!, path ? `${path}.${k}` : k))
      break
    }
    case 'array': {
      if (!Array.isArray(value)) { out.push(`${at} should be a list ([ … ]).`); break }
      if (s.minItems !== undefined && value.length < s.minItems) out.push(`${at} needs at least ${s.minItems} item${s.minItems === 1 ? '' : 's'}.`)
      if (s.maxItems !== undefined && value.length > s.maxItems) out.push(`${at} allows at most ${s.maxItems} items.`)
      if (s.items) value.forEach((v, i) => out.push(...validate(v, s.items!, `${at}[${i + 1}]`)))
      break
    }
    case 'string':
      if (typeof value !== 'string') { out.push(`${at} should be text (in quotes).`); break }
      if (s.minLength !== undefined && value.length < s.minLength) out.push(`${at} needs at least ${s.minLength} characters.`)
      if (s.pattern && value && !new RegExp(s.pattern).test(value)) out.push(`${at} isn’t in the form the plugin expects.`)
      break
    case 'integer':
    case 'number':
      if (typeof value !== 'number' || (t === 'integer' && !Number.isInteger(value))) { out.push(`${at} should be a ${t === 'integer' ? 'whole number' : 'number'} (no quotes).`); break }
      if (s.minimum !== undefined && value < s.minimum) out.push(`${at} is ${value}; the plugin’s minimum is ${s.minimum}.`)
      if (s.maximum !== undefined && value > s.maximum) out.push(`${at} is ${value}; the plugin’s maximum is ${s.maximum}.`)
      if (s.multipleOf && value % s.multipleOf !== 0) out.push(`${at} should be a multiple of ${s.multipleOf}.`)
      break
    case 'boolean':
      if (typeof value !== 'boolean') out.push(`${at} should be true or false (no quotes).`)
      break
  }
  return out
}

const parseObj = (s: string): O | null => { try { const v = JSON.parse(s || '{}') as unknown; return isObj(v) ? v : null } catch { return null } }

/** The camera plugin's own start-up warnings (homebridge-camera-ffmpeg dist/platform.js), plus the re-encoding tip. */
function cameraChecks(who: string, settings: O): Check[] {
  const out: Check[] = []
  const cams = Array.isArray(settings.cameras) ? settings.cameras.filter(isObj) : []
  const names = new Map<string, number>()
  for (const [i, c] of cams.entries()) {
    const cn = typeof c.name === 'string' && c.name ? c.name : `camera ${i + 1}`
    names.set(cn.toLowerCase(), (names.get(cn.toLowerCase()) ?? 0) + 1)
    const vc = isObj(c.videoConfig) ? c.videoConfig : null
    if (!vc || typeof vc.source !== 'string' || !vc.source.trim()) { out.push({ level: 'warn', text: `${who}: ${cn} has no videoConfig source, so the plugin skips it.` }); continue }
    if (!vc.source.split(/\s+/).includes('-i')) out.push({ level: 'warn', text: `${who}: ${cn}’s source has no "-i". It should be -i followed by the camera’s URL, for example -i rtsp://…` })
    if (typeof vc.stillImageSource === 'string' && vc.stillImageSource && !vc.stillImageSource.split(/\s+/).includes('-i')) out.push({ level: 'warn', text: `${who}: ${cn}’s stillImageSource has no "-i".` })
    if (vc.vcodec === 'copy' && vc.videoFilter) out.push({ level: 'warn', text: `${who}: ${cn} copies the video (vcodec copy), so its videoFilter is ignored.` })
    if (!vc.vcodec) out.push({ level: 'info', text: `${who}: ${cn} re-encodes video with libx264, which is heavy on a Raspberry Pi. If the camera already sends H.264, try vcodec "copy" (the plugin then sends the camera’s own size, frame rate and bitrate).` })
  }
  for (const [n, c] of names) if (c > 1) out.push({ level: 'warn', text: `${who}: ${c} cameras are named “${n}”. The plugin skips duplicates: give each its own name.` })
  return out
}

/** Checks for blocks of known plugins: kind, one-per-config, schema, and plugin-specific ones. */
export function pluginChecks(blocks: Block[]): Check[] {
  const out: Check[] = []
  const counts = new Map<string, number>()
  for (const [i, b] of blocks.entries()) {
    const p = pluginByAlias(b.type)
    if (!p) continue
    const who = `${p.label} (${b.name || p.alias})`
    counts.set(p.alias, (counts.get(p.alias) ?? 0) + 1)
    if (b.kind !== p.pluginType) out.push({ level: 'warn', text: `${who} is a ${p.pluginType} plugin, but block ${i + 1} is an ${b.kind}. Move it to ${p.pluginType === 'platform' ? 'platforms' : 'accessories'}.` })
    if (p.alias !== b.type.trim()) out.push({ level: 'warn', text: `${who}: the ${b.kind} name must be exactly “${p.alias}” (Homebridge matches it with its capitals).` })
    const settings = parseObj(b.json)
    if (!settings) continue
    const full = { ...settings, ...(b.name ? { name: b.name } : {}) }
    for (const issue of validate(full, p.schema).slice(0, 8)) out.push({ level: 'warn', text: `${who}: ${issue}` })
    if (p.alias === 'Camera-ffmpeg') out.push(...cameraChecks(who, settings))
  }
  for (const [alias, n] of counts) {
    const p = pluginByAlias(alias)!
    if (p.singular && n > 1) out.push({ level: 'warn', text: `${p.label}: ${n} blocks, but the plugin allows one. Put everything in one block (most list several devices or accounts inside it), or use a child bridge per account if its README says so.` })
  }
  return out
}

// ---------- Recipes (§2.3): filled-in blocks, each valid against its plugin's schema (tested) ----------

export type Recipe = { key: string; group: string; label: string; plugin: string; name?: string; settings: O; child?: boolean; note: string }
const LAN = '192.168.1'

export const RECIPES: Recipe[] = [
  { key: 'doorbell-camera', group: 'Cameras', label: 'Doorbell camera with motion (RTSP)', plugin: 'Camera-ffmpeg', name: 'Camera FFmpeg', child: true,
    settings: { cameras: [{ name: 'Front door', doorbell: true, motion: true, switches: true, videoConfig: { source: `-rtsp_transport tcp -i rtsp://${LAN}.20:554/stream1`, stillImageSource: `-i http://${LAN}.20/snapshot.jpg`, maxStreams: 2, audio: false } }] },
    note: 'switches adds switches to trigger the doorbell and motion from HomeKit automations. A camera on its own child bridge keeps FFmpeg work away from the other plugins.' },
  { key: 'h264-camera', group: 'Cameras', label: 'H.264 camera without re-encoding', plugin: 'Camera-ffmpeg', name: 'Camera FFmpeg',
    settings: { cameras: [{ name: 'Garden', motion: true, videoConfig: { source: `-rtsp_transport tcp -i rtsp://${LAN}.21:554/h264`, vcodec: 'copy', maxStreams: 1 } }] },
    note: 'vcodec copy passes the camera’s H.264 straight through: far less CPU, at the camera’s own size and bitrate.' },
  { key: 'unifi-protect', group: 'Cameras', label: 'UniFi Protect controller', plugin: 'UniFi Protect', name: 'UniFi Protect',
    settings: { controllers: [{ address: `${LAN}.1`, username: 'homebridge', password: 'REPLACE_ME' }] },
    note: 'The plugin needs the controller’s address and a local user on the Protect controller (its README); the defaults suit most people.' },
  { key: 'ring', group: 'Cameras', label: 'Ring doorbell and alarm', plugin: 'Ring', name: 'Ring', child: true,
    settings: { refreshToken: 'REPLACE_ME', hideDoorbellSwitch: false },
    note: 'Make the refresh token with ring-auth-cli, as the plugin’s Refresh Tokens wiki page shows. It’s a credential: protect config.json.' },
  { key: 'hue', group: 'Lights and switches', label: 'Philips Hue bridge', plugin: 'Hue', name: 'Hue',
    settings: { hosts: [`${LAN}.30`], lights: true, groups: true, scenes: false, sensors: true },
    note: 'The plugin finds Hue bridges by itself, so hosts is optional. On the first run, press the link button on each bridge, as its README says.' },
  { key: 'kasa', group: 'Lights and switches', label: 'TP-Link Kasa plugs and bulbs', plugin: 'TplinkSmarthome', name: 'TplinkSmarthome',
    settings: { deviceTypes: ['plug', 'bulb'], devices: [{ host: `${LAN}.40` }] },
    note: 'The plugin finds devices by UDP broadcast, as the Kasa app does. Or list them by address under devices.' },
  { key: 'switchbot', group: 'Lights and switches', label: 'SwitchBot with the cloud API', plugin: 'SwitchBot', name: 'SwitchBot',
    settings: { openApiToken: 'REPLACE_ME', openApiSecret: 'REPLACE_ME', devices: [{ deviceId: 'REPLACE_ME', configDeviceType: 'Plug' }] },
    note: 'In the SwitchBot app: Profile → Preference, tap App version 10 times, then Developer Options to copy the token and secret (the plugin’s README).' },
  { key: 'away-switch', group: 'Helpers for automations', label: 'Dummy “Away mode” switch', plugin: 'HomebridgeDummy', name: 'Homebridge Dummy',
    settings: { accessories: [{ name: 'Away mode', type: 'Switch' }] },
    note: 'A switch that does nothing on its own: use it as a trigger or condition in Home app automations.' },
  { key: 'timer-switch', group: 'Helpers for automations', label: 'Dummy switch that turns itself off', plugin: 'HomebridgeDummy', name: 'Homebridge Dummy',
    settings: { accessories: [{ name: 'Doorbell pressed', type: 'Switch', autoReset: { type: 'TIMEOUT', time: 5, units: 'SECONDS' } }] },
    note: 'Turns itself off 5 seconds after it’s turned on, so an automation can “press” it again.' },
  { key: 'leak-sensor', group: 'Helpers for automations', label: 'Dummy leak sensor to test alerts', plugin: 'HomebridgeDummy', name: 'Homebridge Dummy',
    settings: { accessories: [{ name: 'Test leak', type: 'LeakSensor' }] },
    note: 'Lets you check that leak notifications reach every phone before a real one does.' },
  { key: 'z2m', group: 'Zigbee', label: 'Zigbee2MQTT devices', plugin: 'zigbee2mqtt', name: 'zigbee2mqtt',
    settings: { mqtt: { base_topic: 'zigbee2mqtt', server: `mqtt://${LAN}.10:1883` } },
    note: 'Every Zigbee2MQTT device appears in HomeKit. Pairs with our MQTT Topic & ACL Designer.' },
  { key: 'deconz', group: 'Zigbee', label: 'deCONZ gateway (ConBee, RaspBee)', plugin: 'deCONZ', name: 'deCONZ',
    settings: { hosts: [`${LAN}.31`] },
    note: 'Unless Homebridge runs on the same machine as the gateway, unlock the gateway so the plugin can get an API key: it tries for two minutes on first connection (its README).' },
  { key: 'tado', group: 'Heating', label: 'tado° heating', plugin: 'TadoPlatform', name: 'TadoPlatform',
    settings: { homes: [{ name: 'Contoso Home', username: 'alex@contoso.example' }] },
    note: 'On first start the plugin asks you to open a link and sign in to tado° (tado°’s device code flow); it handles the tokens after that.' },
  { key: 'nest', group: 'Heating', label: 'Nest thermostat (Google account)', plugin: 'NestAccfactory', name: 'NestAccfactory', child: true,
    settings: { accounts: [{ name: 'Contoso Home', type: 'google', issueToken: 'REPLACE_ME', cookie: 'REPLACE_ME' }] },
    note: 'The README shows how to copy the issueToken and cookie from a signed-in browser. Stay signed in to that Google account: signing out ends them.' },
  { key: 'sonos', group: 'TV and media', label: 'Sonos speakers', plugin: 'ZP', name: 'Sonos',
    settings: { service: 'speaker', speakers: true },
    note: 'Each Sonos zone gets an accessory; service sets its HomeKit service type (a switch by default; the README explains which types give volume control).' },
  { key: 'samsung-tv', group: 'TV and media', label: 'Samsung TV with inputs and apps', plugin: 'SamsungTizen', name: 'SamsungTizen',
    settings: { inputs: [{ name: 'HDMI 1', type: 'input', value: 'HDMI1' }, { name: 'Netflix', type: 'app', value: 'Netflix' }] },
    note: 'Each TV is published as its own accessory, so adding the bridge doesn’t add it: in the Home app, Add Accessory → More options, and use the setup code from the log.' },
  { key: 'vacuum', group: 'Cleaning', label: 'Roborock vacuum (local)', plugin: 'XiaomiRoborockVacuum', name: 'XiaomiRoborockVacuum',
    settings: { devices: [{ name: 'Robot vacuum', ip: `${LAN}.50`, token: 'REPLACE_ME' }] },
    note: 'In the Homebridge UI the plugin can read the token after a Xiaomi account QR log-in; by hand, its Xiaomi Cloud page shows how to get it.' },
  { key: 'garage', group: 'Doors', label: 'Garage door with ratgdo', plugin: 'Ratgdo', name: 'Ratgdo',
    settings: {},
    note: 'The plugin finds ratgdo devices running the ESPHome firmware by itself. If the device’s ESPHome API encryption key is on, add it as a feature option (Device.Encryption.Key).' },
  { key: 'camera-group', group: 'Cameras', label: 'Two cameras on one child bridge', plugin: 'Camera-ffmpeg', name: 'Camera FFmpeg', child: true,
    settings: { cameras: [
      { name: 'Drive', motion: true, videoConfig: { source: `-rtsp_transport tcp -i rtsp://${LAN}.22:554/stream1`, vcodec: 'copy' } },
      { name: 'Back door', motion: true, videoConfig: { source: `-rtsp_transport tcp -i rtsp://${LAN}.23:554/stream1`, vcodec: 'copy' } },
    ] },
    note: 'One platform block lists every camera, so they share one child bridge and one pairing.' },
]

export const recipeBlockJson = (r: Recipe) => JSON.stringify(r.settings, null, 2)

/** Server-rendered reference rows (TOOL_REFERENCE): every plugin with a form. */
export const referenceRows = () => PLUGINS.map((p) => ({ label: p.label, name: p.name, version: p.version, alias: p.alias, type: p.pluginType, license: p.license, homebridge: p.engines.homebridge, node: p.engines.node, repo: repoUrl(p) }))
