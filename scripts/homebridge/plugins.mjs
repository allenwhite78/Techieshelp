#!/usr/bin/env node
// Builds src/apps/homebridge/plugins.json from each plugin's own config.schema.json (smart home handoff §2.2).
// For each plugin pinned below: `npm pack` the exact version, read config.schema.json and package.json, keep the
// parts a form needs (resolving $ref, folding `required: true` into lists, turning oneOf/titleMap into labelled
// enums), and record version, licence, repository and engines. Run by hand when a plugin is re-checked:
//   node scripts/homebridge/plugins.mjs
// Only Homebridge Verified plugins (homebridge/plugins verified-plugins.json) published in the last 12 months.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const PLUGINS = [
  ['@homebridge-plugins/homebridge-camera-ffmpeg', '4.2.0', 'Cameras (RTSP, FFmpeg)'],
  ['homebridge-unifi-protect', '8.5.2', 'UniFi Protect cameras and doorbells'],
  ['homebridge-ring', '15.0.0', 'Ring doorbells, cameras and alarm'],
  ['homebridge-nest-accfactory', '0.4.4', 'Nest and Google thermostats, cameras and smoke alarms'],
  ['homebridge-hue', '0.15.13', 'Philips Hue bridges'],
  ['homebridge-deconz', '1.3.8', 'deCONZ (Zigbee gateways)'],
  ['homebridge-z2m', '1.11.0', 'Zigbee2MQTT'],
  ['homebridge-tplink-smarthome', '8.0.4', 'TP-Link Kasa plugs, switches and bulbs'],
  ['@switchbot/homebridge-switchbot', '5.7.0', 'SwitchBot devices'],
  ['@homebridge-plugins/homebridge-tado', '10.2.0', 'tado° heating'],
  ['homebridge-zp', '1.4.72', 'Sonos speakers'],
  ['homebridge-samsung-tizen', '6.2.0', 'Samsung TVs (Tizen)'],
  ['homebridge-xiaomi-roborock-vacuum', '1.13.1', 'Xiaomi and Roborock vacuums'],
  ['homebridge-ratgdo', '3.2.0', 'Garage doors with a ratgdo controller'],
  ['homebridge-dummy', '2.1.7', 'Dummy switches, sensors and timers for HomeKit automations'],
]

const KEEP = ['type', 'title', 'description', 'default', 'enum', 'enumNames', 'minimum', 'maximum', 'minLength', 'maxLength', 'pattern', 'format', 'placeholder', 'minItems', 'maxItems', 'uniqueItems', 'multipleOf']

function normalise(node, root) {
  if (!node || typeof node !== 'object') return node
  if (node.$ref) {
    const name = node.$ref.replace(/^#\/(definitions|\$defs)\//, '')
    const target = root.definitions?.[name] ?? root.$defs?.[name] ?? root.schema?.definitions?.[name]
    if (!target) throw new Error(`unresolved ${node.$ref}`)
    return normalise({ ...target, ...Object.fromEntries(Object.entries(node).filter(([k]) => k !== '$ref')) }, root)
  }
  const out = {}
  for (const k of KEEP) if (node[k] !== undefined) out[k] = node[k]
  const choice = node.oneOf ?? node.anyOf
  if (Array.isArray(choice) && choice.length && choice.every((c) => c && Array.isArray(c.enum) && c.enum.length === 1)) {
    out.enum = choice.map((c) => c.enum[0])
    out.enumNames = choice.map((c) => c.title ?? String(c.enum[0]))
    out.type ??= typeof out.enum[0] === 'number' ? 'number' : typeof out.enum[0] === 'boolean' ? 'boolean' : 'string'
  }
  if (Array.isArray(node.titleMap) && !out.enumNames) { out.enum = node.titleMap.map((t) => t.value); out.enumNames = node.titleMap.map((t) => t.name) }
  if (node.properties) {
    out.type ??= 'object'
    out.properties = {}
    const req = new Set(Array.isArray(node.required) ? node.required : [])
    for (const [k, v] of Object.entries(node.properties)) {
      if (v && v.required === true) req.add(k)
      out.properties[k] = normalise(v, root)
    }
    if (req.size) out.required = [...req].filter((k) => k in out.properties)
  }
  if (node.items && !Array.isArray(node.items)) out.items = normalise(node.items, root)
  if (Array.isArray(out.type)) out.type = out.type.find((t) => t !== 'null') ?? 'string'
  return out
}

const out = []
for (const [name, version, label] of PLUGINS) {
  const dir = mkdtempSync(join(tmpdir(), 'hbp-'))
  try {
    execFileSync('npm', ['pack', `${name}@${version}`, '--silent'], { cwd: dir, stdio: ['ignore', 'pipe', 'ignore'] })
    const tgz = execFileSync('sh', ['-c', 'ls *.tgz'], { cwd: dir }).toString().trim()
    execFileSync('tar', ['xzf', tgz, 'package/config.schema.json', 'package/package.json'], { cwd: dir })
    const raw = JSON.parse(readFileSync(join(dir, 'package/config.schema.json'), 'utf8'))
    const pkg = JSON.parse(readFileSync(join(dir, 'package/package.json'), 'utf8'))
    const schemaRoot = raw.schema.type === 'object' && raw.schema.properties ? raw.schema : { type: 'object', properties: raw.schema }
    const repo = (typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url ?? '').replace(/^git\+/, '').replace(/\.git$/, '').replace(/^git:\/\//, 'https://').replace(/^github:/, 'https://github.com/')
    out.push({
      name, version, label,
      alias: raw.pluginAlias, pluginType: raw.pluginType, singular: !!raw.singular,
      license: pkg.license ?? '', repository: repo, homepage: pkg.homepage ?? repo,
      engines: { homebridge: pkg.engines?.homebridge ?? '', node: pkg.engines?.node ?? '' },
      schema: normalise(schemaRoot, { ...raw, ...raw.schema, definitions: raw.definitions ?? raw.schema.definitions, $defs: raw.$defs ?? raw.schema.$defs }),
    })
    console.log(`ok ${name}@${version} (${raw.pluginAlias}, ${raw.pluginType})`)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
const file = new URL('../../src/apps/homebridge/plugins.json', import.meta.url)
writeFileSync(file, `${JSON.stringify({ checked: new Date().toISOString().slice(0, 10), plugins: out })}\n`)
console.log(`wrote ${out.length} plugins`)
