import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { HELPER_EXAMPLES, HELPER_GROUPS, helperChecks, helperYamlX, hx, normaliseHelper, scheduleBlocks } from './HomeAssistant.helpers.logic'

const y = (p: Parameters<typeof hx>[0]) => parse(helperYamlX(hx(p)))
const texts = (p: Parameters<typeof hx>[0]) => helperChecks(hx(p)).map((c) => c.text).join('\n')

describe('helpers', () => {
  it('covers every helper type, with an example for each that parses and passes', () => {
    const kinds = HELPER_GROUPS.flatMap((g) => g.kinds.map(([k]) => k))
    expect(kinds).toHaveLength(18)
    for (const k of kinds) expect(HELPER_EXAMPLES.some((e) => e.h.kind === k), k).toBe(true)
    for (const e of HELPER_EXAMPLES) {
      expect(() => parse(helperYamlX(e.h)), e.key).not.toThrow()
      expect(helperChecks(e.h).filter((c) => c.level === 'warn'), e.key).toEqual([])
    }
  })
  it('writes input helpers under their domain', () => {
    expect(y({ kind: 'input_number', name: 'Target temp', min: '5', max: '25', step: '0.5', unit: '°C' }).input_number.target_temp).toMatchObject({ min: 5, max: 25, step: 0.5, mode: 'slider', unit_of_measurement: '°C' })
    expect(y({ kind: 'input_datetime', name: 'Wake', hasDate: false, hasTime: true }).input_datetime.wake).toMatchObject({ has_date: false, has_time: true })
    expect(y({ kind: 'input_select', name: 'Mode', options: 'Home\nAway' }).input_select.mode.options).toEqual(['Home', 'Away'])
    expect(y({ kind: 'counter', name: 'Rings', step: '1', min: '0', restore: false }).counter.rings).toMatchObject({ step: 1, minimum: 0, restore: false })
  })
  it('writes a schedule with HH:MM:SS blocks per day', () => {
    const d = y({ kind: 'schedule', name: 'Heating', schedule: 'mon-wed 06:30-08:00\nsun 9:00-10:30' }).schedule.heating
    expect(d.monday).toEqual([{ from: '06:30:00', to: '08:00:00' }])
    expect(d.wednesday).toHaveLength(1)
    expect(d.thursday).toBeUndefined()
    expect(d.sunday).toEqual([{ from: '09:00:00', to: '10:30:00' }])
    expect(scheduleBlocks('sat-mon 10:00-11:00').blocks.map((b) => b.day)).toEqual(['saturday', 'sunday', 'monday'])
  })
  it('writes platform sensors and groups as lists under their domain', () => {
    expect(y({ kind: 'group', name: 'Temps', groupDomain: 'sensor', sensorType: 'mean', entities: 'sensor.a, sensor.b' }).sensor[0]).toMatchObject({ platform: 'group', type: 'mean', entities: ['sensor.a', 'sensor.b'] })
    expect(y({ kind: 'group', name: 'L', groupDomain: 'light', entities: 'light.a', all: true }).light[0].all).toBe(true)
    expect(y({ kind: 'integration', name: 'E', source: 'sensor.p', unitPrefix: 'k', method: 'left' }).sensor[0]).toMatchObject({ platform: 'integration', unit_prefix: 'k', unit_time: 'h', method: 'left' })
    expect(y({ kind: 'statistics', name: 'S', source: 'sensor.h', maxAgeHours: '24' }).sensor[0].max_age).toEqual({ hours: 24 })
    expect(y({ kind: 'trend', name: 'Rising', source: 'sensor.t' }).binary_sensor[0].sensors.rising).toMatchObject({ entity_id: 'sensor.t', friendly_name: 'Rising' })
    expect(y({ kind: 'utility_meter', name: 'Energy daily', source: 'sensor.e', tariffs: 'peak\noffpeak' }).utility_meter.energy_daily).toEqual({ source: 'sensor.e', cycle: 'daily', tariffs: ['peak', 'offpeak'] })
    expect(y({ kind: 'history_stats', name: 'H', source: 'climate.x', state: 'heat' }).sensor[0]).toMatchObject({ start: '{{ today_at() }}', end: '{{ now() }}', type: 'time' })
  })
  it('opens drafts from the old helper form', () => {
    expect(normaliseHelper({ kind: 'input_select', name: 'House mode', options: 'Home, Away, Night' } as never).options).toBe('Home\nAway\nNight')
  })
  it('checks', () => {
    expect(texts({ kind: 'input_number', name: 'x', min: '10', max: '5' })).toMatch(/minimum must be lower/)
    expect(texts({ kind: 'input_text', name: 'x', max: '300' })).toMatch(/255/)
    expect(texts({ kind: 'input_select', name: 'x', options: 'a\na' })).toMatch(/same/)
    expect(texts({ kind: 'input_datetime', name: 'x', hasDate: false, hasTime: false })).toMatch(/date, a time or both/)
    expect(texts({ kind: 'timer', name: 'x', duration: '5 min' })).toMatch(/HH:MM:SS/)
    expect(texts({ kind: 'schedule', name: 'x', schedule: 'mon 22:00-06:00' })).toMatch(/cross midnight/)
    expect(texts({ kind: 'schedule', name: 'x', schedule: 'mon 07:00-09:00\nmon 08:00-10:00' })).toMatch(/overlap on monday/)
    expect(texts({ kind: 'schedule', name: 'x', schedule: 'someday 7-9' })).toMatch(/aren’t day/)
    expect(texts({ kind: 'group', name: 'x', groupDomain: 'light', entities: 'switch.a' })).toMatch(/light entities only/)
    expect(texts({ kind: 'utility_meter', name: 'x', source: 'sensor.house_power' })).toMatch(/Integral/)
    expect(texts({ kind: 'statistics', name: 'x', source: 'sensor.a', maxAgeHours: '' })).toMatch(/maximum age/)
    expect(texts({ kind: 'min_max', name: 'x', entities: 'sensor.a' })).toMatch(/two entities/)
    expect(texts({ kind: 'threshold', name: 'x', source: 'sensor.a' })).toMatch(/lower limit/)
    expect(texts({ kind: 'history_stats', name: 'x', source: 'climate.a', hsDuration: '01:00' })).toMatch(/exactly two/)
    expect(texts({ kind: 'trend', name: 'x', source: 'Sensor A' })).toMatch(/domain\.object_id/)
    expect(texts({ kind: 'input_boolean', name: '' })).toMatch(/Give it a name/)
  })
})
