import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { EXAMPLES, automationYaml } from './HomeAssistant.logic'
import { SCRIPT_EXAMPLES, scriptYaml } from './HomeAssistant.scripts.logic'
import { TEMPLATE_EXAMPLES, templateEntityYaml } from './HomeAssistant.templates.logic'
import { HELPER_EXAMPLES, helperYamlX } from './HomeAssistant.helpers.logic'
import { CONFIG_EXAMPLES, block, blockChecks, blockObj, configYaml, mergeParts, packageChecks, partFrom, secretsYaml, toYamlDoc } from './HomeAssistant.config.logic'
import { checkPaste } from './HomeAssistant.paste.logic'

const SECRET = { customTags: [{ tag: '!secret', resolve: (v: string) => `secret:${v}` }] }
const warns = (b: Parameters<typeof block>[0]) => blockChecks(block(b)).filter((c) => c.level === 'warn').map((c) => c.text).join('\n')

describe('configuration blocks', () => {
  it('every example parses and has no warnings', () => {
    for (const e of CONFIG_EXAMPLES) {
      const r = configYaml(e.blocks)
      expect(() => parse(r.yaml, SECRET), e.key).not.toThrow()
      expect(e.blocks.flatMap(blockChecks).filter((c) => c.level === 'warn'), e.key).toEqual([])
      expect(r.dupes).toEqual([])
    }
  })
  it('writes the documented keys', () => {
    const d = parse(configYaml([...CONFIG_EXAMPLES[0]!.blocks, ...CONFIG_EXAMPLES[1]!.blocks, ...CONFIG_EXAMPLES[3]!.blocks, ...CONFIG_EXAMPLES[4]!.blocks, ...CONFIG_EXAMPLES[5]!.blocks]).yaml, SECRET)
    expect(d.recorder).toEqual({ purge_keep_days: 7, exclude: { domains: ['automation', 'update', 'camera'], entity_globs: ['sensor.*_rssi', 'sensor.*_uptime'] } })
    expect(d.logger).toEqual({ default: 'warning', logs: { 'homeassistant.components.mqtt': 'info' } })
    expect(d.mqtt.sensor[0]).toMatchObject({ name: 'Garage temperature', unique_id: 'garage_temperature', state_topic: 'zigbee2mqtt/garage_sensor', state_class: 'measurement' })
    expect(d.mqtt.switch[0]).toMatchObject({ command_topic: 'zigbee2mqtt/garage_plug/set', payload_on: 'ON', payload_off: 'OFF' })
    expect(d.command_line[0].sensor).toMatchObject({ command: 'cat /sys/class/thermal/thermal_zone0/temp', scan_interval: 60 })
    expect(d.shell_command).toEqual({ restart_kiosk: 'systemctl --user restart kiosk' })
    expect(d.notify[0]).toEqual({ platform: 'group', name: 'Family phones', services: [{ action: 'mobile_app_alex_phone' }, { action: 'mobile_app_sam_phone' }] })
    expect(d.zone[0]).toMatchObject({ latitude: 51.5034, longitude: -0.1276, radius: 150 })
    expect(d.homekit[0]).toEqual({ name: 'HA Bridge', filter: { include_domains: ['light', 'climate', 'cover'], exclude_entities: ['light.garden_lights'] } })
  })
  it('moves credentials to !secret with a secrets.yaml stub, and never writes the value', () => {
    const r = configYaml(CONFIG_EXAMPLES.find((e) => e.key === 'rest')!.blocks)
    expect(r.yaml).toContain('Authorization: !secret solar_forecast_today_authorization')
    expect(r.yaml).not.toContain('abc123')
    expect(secretsYaml(r.secrets)).toMatch(/^solar_forecast_today_authorization: "REPLACE_ME"/m)
    const u = configYaml([block({ kind: 'rest', name: 'NAS', resource: 'https://admin:pa55@nas.local/api' })])
    expect(u.yaml).toContain('resource: !secret nas_resource')
    expect(u.yaml).not.toContain('pa55')
    expect(parse(u.yaml, SECRET).rest[0].sensor[0].name).toBe('NAS')
  })
  it('describes http instead of writing it', () => {
    expect(blockObj(block({ kind: 'http' }), new Map())).toBeNull()
    expect(blockChecks(block({ kind: 'http' }))[0]!.text).toMatch(/Settings → System → Network/)
  })
  it('checks each block', () => {
    expect(warns({ kind: 'logger', defaultLevel: 'loud' })).toMatch(/level must be/)
    expect(warns({ kind: 'mqtt_sensor', name: 'x' })).toMatch(/state_topic is required/)
    expect(warns({ kind: 'mqtt_switch', name: 'x', stateTopic: 'a/#' })).toMatch(/command_topic is required[\s\S]*wildcards/)
    expect(warns({ kind: 'rest', resource: 'api.example.com' })).toMatch(/full URL/)
    expect(warns({ kind: 'shell_command', name: 'x', command: 'echo {{ a }} > /tmp/x' })).toMatch(/pipes, redirects/)
    expect(warns({ kind: 'zone', latitude: '95', longitude: '0' })).toMatch(/latitude/)
    expect(warns({ kind: 'homekit', name: 'HA' })).toMatch(/3 to 25/)
    expect(warns({ kind: 'notify_group' })).toMatch(/at least one/)
    expect(warns({ kind: 'homeassistant', externalUrl: 'http://x' })).toMatch(/https/)
  })
})

describe('packages', () => {
  it('gathers every tab into one file that parses and has no old syntax', () => {
    const parts = [
      partFrom('Automation', automationYaml(EXAMPLES[0]!.a), 'automation'), partFrom('Script', scriptYaml(SCRIPT_EXAMPLES[0]!.s), 'script'),
      partFrom('Template', templateEntityYaml(TEMPLATE_EXAMPLES[0]!.t)), partFrom('Helper', helperYamlX(HELPER_EXAMPLES[0]!.h)),
      { source: 'MQTT', obj: blockObj(CONFIG_EXAMPLES[1]!.blocks[0]!, new Map())! },
    ].filter((p) => p !== null)
    const m = mergeParts(parts as never)
    const y = toYamlDoc(m.obj, 'packages/test.yaml')
    const d = parse(y)
    expect(Object.keys(d)).toEqual(['automation', 'script', 'template', 'input_boolean', 'mqtt'])
    expect(d.automation[0].alias).toBe(EXAMPLES[0]!.a.alias)
    expect(d.script.announce.sequence.length).toBeGreaterThan(0)
    expect(m.dupes).toEqual([])
    expect(y).toContain('to: "on"')
    expect(checkPaste(y).changes).toEqual([])
    expect(checkPaste(y).errors).toEqual([])
  })
  it('joins lists, merges maps and reports keyed duplicates', () => {
    const m = mergeParts([{ source: 'a', obj: { sensor: [1], input_boolean: { x: {} }, mqtt: { sensor: [1] } } }, { source: 'b', obj: { sensor: [2], input_boolean: { x: {}, y: {} }, mqtt: { sensor: [2], switch: [3] } } }])
    expect(m.obj).toEqual({ sensor: [1, 2], input_boolean: { x: {}, y: {} }, mqtt: { sensor: [1, 2], switch: [3] } })
    expect(m.dupes).toEqual(['input_boolean.x'])
  })
  it('checks the package name and duplicates', () => {
    expect(packageChecks('My Package', [], ['x']).map((c) => c.text).join()).toMatch(/lower case/)
    expect(packageChecks('ok', ['script.announce'], ['x']).map((c) => c.text).join()).toMatch(/script.announce appears twice/)
    expect(packageChecks('ok', [], ['x'])[0]!.text).toMatch(/packages\/ok\.yaml/)
  })
})
