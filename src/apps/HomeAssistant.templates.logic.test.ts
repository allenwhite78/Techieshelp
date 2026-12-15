import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { ac, tr } from './HomeAssistant.logic'
import { SNIPPETS, TEMPLATE_EXAMPLES, attributesOf, normaliseTpl, templateChecks, templateEntityYaml, tpl } from './HomeAssistant.templates.logic'

const doc = (t: Parameters<typeof templateEntityYaml>[0]) => parse(templateEntityYaml(t)).template[0]
const texts = (t: Parameters<typeof templateChecks>[0]) => templateChecks(t).map((c) => c.text).join('\n')

describe('template entities', () => {
  it('every example parses under template: and passes its checks', () => {
    for (const e of TEMPLATE_EXAMPLES) {
      const b = doc(e.t)
      expect(b[e.t.kind]).toHaveLength(1)
      expect(b[e.t.kind][0].unique_id).toMatch(/^[a-z0-9_]+$/)
      expect(templateChecks(e.t).filter((c) => c.level === 'warn')).toEqual([])
    }
  })
  it('writes the documented keys per platform', () => {
    const bs = doc(TEMPLATE_EXAMPLES.find((x) => x.key === 'windows')!.t).binary_sensor[0]
    expect(bs).toMatchObject({ device_class: 'window', delay_on: { seconds: 30 } })
    expect(bs.attributes.open).toMatch(/join/)
    const sw = doc(TEMPLATE_EXAMPLES.find((x) => x.key === 'switch')!.t).switch[0]
    expect(sw.turn_on[0].action).toBe('cover.open_cover')
    expect(sw.turn_off[0].action).toBe('cover.close_cover')
    const n = doc(TEMPLATE_EXAMPLES.find((x) => x.key === 'number')!.t).number[0]
    expect(n).toMatchObject({ min: 15, max: 120, step: 15, unit_of_measurement: 'min' })
    expect(n.set_value[0]).toMatchObject({ action: 'input_number.set_value', data: { value: '{{ value }}' } })
    const w = doc(TEMPLATE_EXAMPLES.find((x) => x.key === 'weather')!.t).weather[0]
    expect(Object.keys(w)).toEqual(expect.arrayContaining(['condition', 'temperature', 'humidity', 'temperature_unit']))
    expect(doc(TEMPLATE_EXAMPLES.find((x) => x.key === 'image')!.t).image[0].url).toMatch(/^https:/)
  })
  it('writes a trigger-based block with plural triggers', () => {
    const b = doc(TEMPLATE_EXAMPLES.find((x) => x.key === 'doorbell')!.t)
    expect(b.triggers[0]).toMatchObject({ trigger: 'event', event_type: 'doorbell_pressed' })
    expect(b.binary_sensor[0].auto_off).toEqual({ seconds: 10 })
  })
  it('opens drafts saved by the old one-sensor form', () => {
    const t = normaliseTpl(undefined, { name: 'Old', state: '{{ 1 }}', unit: 'W', deviceClass: 'power', stateClass: 'measurement', icon: '' })
    expect(doc(t).sensor[0]).toMatchObject({ name: 'Old', unique_id: 'old', unit_of_measurement: 'W' })
  })
  it('reads attributes as name: template lines', () => {
    expect(attributesOf('a: {{ 1 }}\n\nb: x: y')).toEqual({ a: '{{ 1 }}', b: 'x: y' })
  })
})

describe('template checks', () => {
  it('flags numbers without defaults, text maths and filter precedence', () => {
    expect(texts(tpl({ name: 'x', state: "{{ states('sensor.a') | float + 1 }}" }))).toMatch(/without a default/)
    expect(texts(tpl({ name: 'x', state: "{{ states('sensor.a') > 20 }}" }))).toMatch(/as text/)
    expect(texts(tpl({ name: 'x', state: '{{ (a + b) / 2 | round(1) }}' }))).toMatch(/rounds the 2/)
    expect(texts(tpl({ name: 'x', state: '{{ states.sensor.a.state }}' }))).toMatch(/states\('sensor\.x'\)/)
  })
  it('checks device class, unit and state class', () => {
    expect(texts(tpl({ name: 'x', state: '{{ 1 }}', deviceClass: 'temperature', unit: '%', stateClass: 'measurement' }))).toMatch(/isn’t a unit/)
    expect(texts(tpl({ name: 'x', state: '{{ 1 }}', deviceClass: 'power' }))).toMatch(/needs a unit/)
    expect(texts(tpl({ name: 'x', state: '{{ 1 }}', unit: 'W' }))).toMatch(/state class/)
    expect(texts(tpl({ name: 'x', state: '{{ 1 }}', deviceClass: 'energy', unit: 'kWh', stateClass: 'measurement' }))).toMatch(/total_increasing/)
  })
  it('checks each platform’s required parts', () => {
    expect(texts(tpl({ kind: 'binary_sensor', name: 'x', state: '{{ true }}', autoOff: '5' }))).toMatch(/auto_off only works/)
    expect(texts(tpl({ kind: 'switch', name: 'x' }))).toMatch(/turn on and a turn off/)
    expect(texts(tpl({ kind: 'button', name: 'x' }))).toMatch(/press action/)
    expect(texts(tpl({ kind: 'number', name: 'x', min: '5', max: '5', setValue: [ac({})] }))).toMatch(/minimum must be lower/)
    expect(texts(tpl({ kind: 'select', name: 'x' }))).toMatch(/options template/)
    expect(texts(tpl({ kind: 'image', name: 'x' }))).toMatch(/needs a URL/)
    expect(texts(tpl({ kind: 'weather', name: 'x' }))).toMatch(/condition, temperature and humidity/)
    expect(texts(tpl({ name: 'x', state: '{{ 1 }}', triggered: true }))).toMatch(/at least one trigger/)
    expect(texts(tpl({ state: '{{ 1 }}' }))).toMatch(/Give it a name/)
    expect(texts(tpl({ name: 'x', state: '{{ now().hour }}' }))).toMatch(/every minute/)
    expect(texts(tpl({ name: 'x', state: '{{ now().hour }}', triggered: true, triggers: [tr({ kind: 'pattern' })] }))).not.toMatch(/every minute/)
  })
})

describe('Jinja snippets', () => {
  it('has about 25, each with an explanation, and none trips a warning', () => {
    expect(SNIPPETS.length).toBeGreaterThanOrEqual(25)
    expect(new Set(SNIPPETS.map((s) => s.key)).size).toBe(SNIPPETS.length)
    for (const s of SNIPPETS) {
      expect(s.why.length).toBeGreaterThan(20)
      const t = s.for === 'availability' ? tpl({ name: 'x', state: '{{ 1 }}', availability: s.template })
        : s.for === 'attribute' ? tpl({ name: 'x', state: '{{ 1 }}', attributes: `v: ${s.template}` })
          : tpl({ kind: s.for, name: 'x', state: s.template, unit: s.unit ?? '', deviceClass: s.deviceClass ?? '', stateClass: s.stateClass ?? '' })
      expect(templateChecks(t).filter((c) => c.level === 'warn'), s.key).toEqual([])
      expect(() => parse(templateEntityYaml(t)), s.key).not.toThrow()
    }
  })
  it('keeps the area regex escape through YAML', () => {
    const t = tpl({ name: 'x', state: SNIPPETS.find((s) => s.key === 'area')!.template })
    expect(doc(t).sensor[0].state).toContain("select('match', 'light\\\\.')")
  })
})
