import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { PRESETS, SENSOR_SAMPLES, ac, automationYaml, checks, helperYaml, q, summary, templateYaml, tr } from './HomeAssistant.logic'

describe('Home Assistant YAML', () => {
  it('writes every preset as valid YAML in the current syntax', () => {
    for (const p of PRESETS) {
      const doc = parse(automationYaml(p.a))
      expect(Array.isArray(doc)).toBe(true)
      expect(doc[0].triggers[0].trigger).toBeTruthy()
      expect(doc[0].actions.length).toBeGreaterThan(0)
    }
  })
  it('quotes on/off and times so YAML doesn’t turn them into booleans or numbers', () => {
    const d = parse(automationYaml(PRESETS[0].a))[0]
    expect(d.triggers[0].to).toBe('on')
    expect(q('07:00')).toBe('"07:00"')
    expect(q('Hall light')).toBe('Hall light')
  })
  it('builds the motion light correctly', () => {
    const d = parse(automationYaml(PRESETS[0].a))[0]
    expect(d.conditions[0]).toEqual({ condition: 'sun', after: 'sunset' })
    expect(d.actions[0]).toEqual({ action: 'light.turn_on', target: { entity_id: 'light.hall' }, data: { brightness_pct: 30 } })
    expect(d.actions[1]).toEqual({ delay: { minutes: 2 } })
    expect(d.mode).toBe('restart')
  })
  it('uses for: on state triggers and notify actions', () => {
    const d = parse(automationYaml(PRESETS[1].a))[0]
    expect(d.triggers[0].for).toEqual({ minutes: 10 })
    expect(d.actions[0].action).toBe('notify.mobile_app_alex_phone')
    expect(d.actions[0].data.message).toMatch(/10 minutes/)
  })
  it('supports several entities', () => {
    const d = parse(automationYaml({ ...PRESETS[0].a, actions: [ac({ entity: 'light.a, light.b' })] }))[0]
    expect(d.actions[0].target.entity_id).toEqual(['light.a', 'light.b'])
  })
  it('writes template sensors and helpers', () => {
    const t = parse(templateYaml(SENSOR_SAMPLES[0].s))
    expect(t.template[0].sensor[0]).toMatchObject({ name: 'Downstairs average temperature', unit_of_measurement: '°C', device_class: 'temperature' })
    expect(t.template[0].sensor[0].state).toMatch(/^\{\{/)
    expect(parse(helperYaml({ kind: 'input_number', name: 'Target temp', min: '5', max: '25', step: '0.5', duration: '', options: '' })).input_number.target_temp).toMatchObject({ min: 5, max: 25, step: 0.5 })
    expect(parse(helperYaml({ kind: 'input_select', name: 'House mode', min: '', max: '', step: '', duration: '', options: 'Home, Away, Night' })).input_select.house_mode.options).toEqual(['Home', 'Away', 'Night'])
  })
  it('checks entity IDs, loops and modes', () => {
    const t = checks({ ...PRESETS[0].a, mode: 'single', triggers: [tr({ entity: 'Light.Hall', to: 'on' })], actions: [ac({ entity: 'light.hall' }), ac({ kind: 'delay', minutes: 1 })] }).map((c) => c.text).join(' ')
    expect(t).toMatch(/lower case/)
    expect(t).toMatch(/Use “restart”/)
    expect(checks({ ...PRESETS[0].a, triggers: [tr({ entity: 'light.hall', to: 'on' })] }).map((c) => c.text).join(' ')).toMatch(/loop/)
    expect(checks(PRESETS[0].a).some((c) => c.level === 'warn')).toBe(false)
  })
  it('summarises in words', () => {
    expect(summary(PRESETS[0].a)).toBe('When binary_sensor.hall_motion changes to on, if it’s after sunset, then 3 actions.')
  })
})
