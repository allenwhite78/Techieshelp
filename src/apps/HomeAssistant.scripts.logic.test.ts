import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { EXAMPLES, ac, co, tr, type Automation } from './HomeAssistant.logic'
import {
  EMPTY_META, SCRIPT_EXAMPLES, blueprintChecks, blueprintPath, blueprintYaml, candidateValues, defaultY, fld, inp, normaliseScript, scriptChecks, scriptYaml, sel, selectorY, suggestInputs,
} from './HomeAssistant.scripts.logic'

/** Parse a blueprint, reading !input tags as { input: key } so the structure can be checked. */
const parseBp = (s: string) => parse(s, { customTags: [{ tag: '!input', resolve: (v: string) => ({ input: v }) }, { tag: '!secret', resolve: (v: string) => ({ secret: v }) }] })
const motion: Automation = {
  alias: 'Hall motion light', description: 'Hall light on with motion', mode: 'restart', max: '',
  triggers: [tr({ kind: 'state', entity: 'binary_sensor.hall_motion', to: 'on' })],
  conditions: [co({ kind: 'sun', sun: 'is_set' })],
  actions: [ac({ kind: 'on', entity: 'light.hall', brightness: '30' }), ac({ kind: 'wait_template', template: "{{ is_state('binary_sensor.hall_motion', 'off') }}", timeoutMin: 5 }), ac({ kind: 'off', entity: 'light.hall' })],
}

describe('selectors', () => {
  it('writes the documented selector shapes', () => {
    expect(selectorY(sel({ kind: 'entity', domain: 'binary_sensor', deviceClass: 'motion', multiple: true }))).toEqual({ entity: { filter: [{ domain: 'binary_sensor', device_class: 'motion' }], multiple: true } })
    expect(selectorY(sel({ kind: 'number', min: '0', max: '100', step: '10', unit: '%' }))).toEqual({ number: { min: 0, max: 100, step: 10, unit_of_measurement: '%', mode: 'slider' } })
    expect(selectorY(sel({ kind: 'select', options: 'Red\nGreen\nBlue' }))).toEqual({ select: { options: ['Red', 'Green', 'Blue'] } })
    expect(selectorY(sel({ kind: 'target', domain: 'light' }))).toEqual({ target: { entity: [{ domain: 'light' }] } })
    for (const k of ['time', 'boolean', 'duration', 'action'] as const) expect(selectorY(sel({ kind: k }))).toEqual({ [k]: {} })
  })
  it('types defaults', () => {
    expect(defaultY(sel({ kind: 'number' }), '5')).toBe(5)
    expect(defaultY(sel({ kind: 'boolean' }), 'on')).toBe(true)
    expect(defaultY(sel({ kind: 'entity', multiple: true }), 'a.b, c.d')).toEqual(['a.b', 'c.d'])
    expect(defaultY(sel({ kind: 'text' }), '')).toBeUndefined()
  })
})

describe('scripts', () => {
  it('every example parses, has a sequence and passes its checks', () => {
    for (const e of SCRIPT_EXAMPLES) {
      const doc = parse(scriptYaml(e.s))
      const body = doc[e.s.id]
      expect(body.sequence.length).toBeGreaterThan(0)
      expect(body.mode).toBe(e.s.mode)
      expect(scriptChecks(e.s).filter((c) => c.level === 'warn')).toEqual([])
    }
  })
  it('writes fields with name, description, required, default and selector', () => {
    const body = parse(scriptYaml(SCRIPT_EXAMPLES[0]!.s)).announce
    expect(body.fields.message).toMatchObject({ name: 'Message', required: true, selector: { text: null } })
    expect(body.fields.speakers.default).toEqual(['media_player.kitchen', 'media_player.lounge'])
    expect(body.fields.volume.selector.number.max).toBe(1)
    expect(body.icon).toBe('mdi:bullhorn')
    expect(body.max).toBe(5)
  })
  it('uses the slug of the name when there is no ID', () => {
    expect(Object.keys(parse(scriptYaml(normaliseScript({ alias: 'Good Night!', actions: [ac({ entity: 'light.x' })] }))))).toEqual(['good_night'])
  })
  it('flags bad IDs, keys, unused fields and optional fields without a fallback', () => {
    const s = normaliseScript({
      id: 'Bad-ID', alias: 'x', icon: 'bullhorn',
      fields: [fld({ key: 'Msg' }), fld({ key: 'unused' }), fld({ key: 'room' }), fld({ key: 'room' }), fld({ key: 'pick', selector: sel({ kind: 'select' }) })],
      actions: [ac({ kind: 'notify', message: '{{ Msg }} in {{ room }} {{ pick }}' })],
    })
    const t = scriptChecks(s).map((c) => c.text).join('\n')
    expect(t).toMatch(/lower-case letters, numbers and underscores/)
    expect(t).toMatch(/Field keys should be lower case.*Msg/)
    expect(t).toMatch(/share the key room/)
    expect(t).toMatch(/unused isn’t used/)
    expect(t).toMatch(/optional field is used without a fallback/)
    expect(t).toMatch(/dropdown field has no options/)
    expect(t).toMatch(/mdi:name/)
  })
  it('keeps the action checks but words them for scripts', () => {
    const t = scriptChecks(normaliseScript({ alias: 'x', actions: [ac({ kind: 'wait_template', template: '{{ true }}' })] })).map((c) => c.text).join('\n')
    expect(t).toMatch(/the script can wait forever/)
    expect(t).not.toMatch(/trigger has no entity|automation/)
  })
  it('accepts templated entities from fields', () => {
    expect(scriptChecks(SCRIPT_EXAMPLES[0]!.s).map((c) => c.text).join()).not.toMatch(/domain\.object_id/)
  })
})

describe('blueprints', () => {
  const inputs = [
    inp({ key: 'motion_sensor', name: 'Motion sensor', value: 'binary_sensor.hall_motion', selector: sel({ kind: 'entity', domain: 'binary_sensor', deviceClass: 'motion' }) }),
    inp({ key: 'light_target', name: 'Light', value: 'light.hall', dflt: false, selector: sel({ kind: 'entity', domain: 'light' }) }),
    inp({ key: 'brightness', name: 'Brightness', value: '30', selector: sel({ kind: 'number', min: '1', max: '100', unit: '%' }) }),
  ]
  it('writes the blueprint block and !input references that parse', () => {
    const y = blueprintYaml(motion, inputs, { ...EMPTY_META, name: 'Motion light', author: 'Contoso', minVersion: '2024.10.0', sourceUrl: 'https://github.com/contoso/bp/motion.yaml' })
    expect(y).toContain('entity_id: !input motion_sensor')
    const d = parseBp(y)
    expect(d.blueprint).toMatchObject({ name: 'Motion light', domain: 'automation', author: 'Contoso', homeassistant: { min_version: '2024.10.0' }, source_url: 'https://github.com/contoso/bp/motion.yaml' })
    expect(d.blueprint.input.motion_sensor).toMatchObject({ name: 'Motion sensor', default: 'binary_sensor.hall_motion', selector: { entity: { filter: [{ domain: 'binary_sensor', device_class: 'motion' }] } } })
    expect(d.blueprint.input.light_target.default).toBeUndefined()
    expect(d.blueprint.input.brightness.default).toBe(30)
    expect(d.triggers[0].entity_id).toEqual({ input: 'motion_sensor' })
    expect(d.actions[0].target.entity_id).toEqual({ input: 'light_target' })
    expect(d.actions[0].data.brightness_pct).toEqual({ input: 'brightness' })
    expect(d.actions.at(-1).target.entity_id).toEqual({ input: 'light_target' })
    expect(d.mode).toBe('restart')
    expect(d.alias).toBeUndefined()
    expect(d.id).toBeUndefined()
  })
  it('checks that every input is defined and used, and warns about templates', () => {
    const t = blueprintChecks(motion, [...inputs, inp({ key: 'nope', value: 'light.kitchen' })], EMPTY_META).map((c) => c.text).join('\n')
    expect(t).toMatch(/nope isn’t used/)
    expect(t).toMatch(/motion_sensor also appears inside a template/)
    expect(blueprintChecks(motion, inputs, { ...EMPTY_META, name: 'x' }).filter((c) => c.level === 'warn')).toEqual([])
    expect(blueprintChecks(motion, [], EMPTY_META).map((c) => c.text).join()).toMatch(/at least one input/)
    expect(blueprintChecks(motion, inputs, { ...EMPTY_META, sourceUrl: 'github.com/x', minVersion: '2024.10' }).map((c) => c.text).join()).toMatch(/https:\/\/.*YYYY/s)
  })
  it('suggests inputs from the entities and lists candidate values', () => {
    const s = suggestInputs(motion)
    expect(s.map((x) => x.value)).toEqual(['binary_sensor.hall_motion', 'light.hall'])
    expect(s[0]!.selector.domain).toBe('binary_sensor')
    expect(blueprintChecks(motion, s, { ...EMPTY_META, name: 'x' }).filter((c) => c.level === 'warn' && /used/.test(c.text))).toEqual([])
    expect(candidateValues(motion)).toEqual(expect.arrayContaining(['binary_sensor.hall_motion', 'on', 'light.hall', '30']))
  })
  it('turns every automation example into a blueprint that parses', () => {
    for (const e of EXAMPLES) {
      const d = parseBp(blueprintYaml(e.a, suggestInputs(e.a), EMPTY_META))
      expect(d.blueprint.domain).toBe('automation')
      expect(d.triggers.length).toBeGreaterThan(0)
    }
  })
  it('suggests a file path under blueprints/automation', () => {
    expect(blueprintPath({ ...EMPTY_META, author: 'Contoso', name: 'Motion light' }, motion)).toBe('config/blueprints/automation/contoso/motion_light.yaml')
  })
})
