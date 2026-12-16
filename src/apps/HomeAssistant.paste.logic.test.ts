import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { EXAMPLES, automationYaml } from './HomeAssistant.logic'
import { checkPaste, parseEntityList, unknownIn } from './HomeAssistant.paste.logic'
import { SCRIPT_EXAMPLES, scriptYaml } from './HomeAssistant.scripts.logic'
import { DASH_EXAMPLES, dashboardYaml } from './HomeAssistant.dashboard.logic'

const OLD = `# Hall light
- id: '1'
  alias: Hall light
  trigger:
    - platform: state   # motion
      entity_id: binary_sensor.hall_motion
      to: 'on'
  condition:
    - condition: sun
      after: sunset
  action:
    - service: light.turn_on
      target:
        entity_id: light.hall
      data_template:
        brightness_pct: 40
    - choose:
        - conditions:
            - condition: state
              entity_id: light.hall
              state: 'on'
          sequence:
            - service: notify.mobile_app_phone
              data:
                message: hi
`
const warn = (s: string, k: string[] = []) => checkPaste(s, k).checks.filter((c) => c.level === 'warn').map((c) => c.text).join('\n')

describe('paste-in upgrade', () => {
  it('upgrades the pre-2024.10 automation syntax and keeps comments', () => {
    const r = checkPaste(OLD)
    expect(r.kind).toBe('automations')
    expect(r.changes.map((c) => `${c.from}>${c.to}`)).toEqual(['trigger>triggers', 'condition>conditions', 'action>actions', 'platform>trigger', 'service>action', 'data_template>data', 'service>action'])
    expect(r.upgraded).toContain('# Hall light')
    expect(r.upgraded).toContain('# motion')
    const a = parse(r.upgraded)[0]
    expect(a.triggers[0]).toEqual({ trigger: 'state', entity_id: 'binary_sensor.hall_motion', to: 'on' })
    expect(a.actions[0]).toMatchObject({ action: 'light.turn_on', data: { brightness_pct: 40 } })
    expect(a.actions[1].choose[0].sequence[0].action).toBe('notify.mobile_app_phone')
    expect(checkPaste(r.upgraded).changes).toEqual([])
  })
  it('leaves the builders’ own output alone and finds no warnings in it', () => {
    for (const e of EXAMPLES) { const r = checkPaste(automationYaml(e.a)); expect(r.changes, e.key).toEqual([]); expect(r.errors).toEqual([]) }
    for (const e of SCRIPT_EXAMPLES) expect(checkPaste(scriptYaml(e.s)).changes).toEqual([])
    for (const e of DASH_EXAMPLES) expect(checkPaste(dashboardYaml(e.v)).kind).toBe('dashboard')
  })
  it('moves legacy template sensors to template: and keeps other platforms and tags', () => {
    const r = checkPaste(`sensor:\n  - platform: template\n    sensors:\n      lounge_avg:\n        friendly_name: Lounge average\n        unit_of_measurement: °C\n        value_template: "{{ 1 }}"\n        availability_template: "{{ true }}"\n  - platform: time_date\n    display_options: [time]\nbinary_sensor:\n  - platform: template\n    sensors:\n      door:\n        value_template: "{{ true }}"\n        delay_on: 5\napi_key: !secret api\n`)
    expect(r.kind).toBe('configuration')
    expect(warn(r.upgraded ? '' : 'x')).toBe('')
    const d = parse(r.upgraded, { customTags: [{ tag: '!secret', resolve: (v: string) => `secret:${v}` }] })
    expect(d.sensor).toEqual([{ platform: 'time_date', display_options: ['time'] }])
    expect(d.binary_sensor).toBeUndefined()
    expect(d.template[0].sensor[0]).toEqual({ name: 'Lounge average', unique_id: 'lounge_avg', state: '{{ 1 }}', unit_of_measurement: '°C', availability: '{{ true }}' })
    expect(d.template[0].binary_sensor[0]).toMatchObject({ name: 'door', delay_on: 5 })
    expect(r.upgraded).toContain('!secret api')
  })
})

describe('paste-in lint', () => {
  it('reports errors with line numbers', () => {
    expect(checkPaste('a: 1\na: 2\n').errors[0]).toMatchObject({ line: 2, text: expect.stringMatching(/same key/) })
    expect(checkPaste('a:\n\tb: 1').errors[0]!.text).toMatch(/Tabs/)
  })
  it('finds the usual mistakes', () => {
    const base = (act: string, trig = '- trigger: state\n    entity_id: light.a') => `triggers:\n  ${trig}\nactions:\n  ${act}\n`
    expect(warn(base('- action: notify.notify.phone'))).toMatch(/written twice/)
    expect(warn(base('- action: sensor.turn_on'))).toMatch(/can’t be controlled/)
    expect(warn(base('- target: {entity_id: light.a}'))).toMatch(/no action: key/)
    expect(warn(base('- delay: 5', '- trigger: statee'))).toMatch(/Unknown trigger type: statee/)
    expect(warn(base('- delay: 5', '- trigger: time\n    at: "7am"'))).toMatch(/HH:MM/)
    expect(warn(base('- action: light.turn_on\n    data: {brightness: "{{ states(\'sensor.a\') | int }}"}'))).toMatch(/without a default/)
    expect(warn(base('- action: light.turn_on\n    target: {entity_id: Light.Hall}'))).toMatch(/Not entity IDs/)
    expect(warn(base('- delay: 5'), ['light.b'])).toMatch(/Not in your entity list: light.a/)
    expect(checkPaste(base('- wait_template: "{{ true }}"')).checks.map((c) => c.text).join()).toMatch(/no timeout/)
    expect(warn(base('- delay: 5', '- trigger: sun.sunset'))).toBe('')
    expect(warn(base('- delay: 5', '- trigger: state\n    entity_id: light.a\n    to: on'))).toMatch(/unquoted to: on/)
  })
})

describe('entity list', () => {
  it('pulls entity IDs out of a States table copy', () => {
    expect(parseEntityList('light.hall\tHall\ton\nsensor.power 230 W\nsee www.example.com and config.yaml\nlight.hall')).toEqual(['light.hall', 'sensor.power'])
  })
  it('names entities a builder output uses that aren’t in the list', () => {
    expect(unknownIn('triggers:\n  - trigger: state\n    entity_id: [light.a, light.b]\n', ['light.a'])).toEqual(['light.b'])
    expect(unknownIn('x: 1', [])).toEqual([])
  })
})
