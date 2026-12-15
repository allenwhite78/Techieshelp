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

import { EXAMPLES, co as C, normalise, flow, triggerY, conditionY, actionY } from './HomeAssistant.logic'
const y1 = (a: Parameters<typeof automationYaml>[0]) => parse(automationYaml(a))[0]
const base = PRESETS[0].a

describe('Home Assistant YAML: H1 triggers, conditions and actions', () => {
  it('has about 30 grouped examples, every one valid YAML with no warnings', () => {
    expect(EXAMPLES.length).toBeGreaterThanOrEqual(30)
    expect(new Set(EXAMPLES.map((e) => e.key)).size).toBe(EXAMPLES.length)
    for (const e of EXAMPLES) {
      const d = y1(e.a)
      expect(d.triggers.length, e.key).toBeGreaterThan(0)
      expect(d.actions.length, e.key).toBeGreaterThan(0)
      expect(checks(e.a).filter((c) => c.level === 'warn').map((c) => `${e.key}: ${c.text}`)).toEqual([])
    }
  })
  it('writes each trigger in the documented shape', () => {
    expect(triggerY(tr({ kind: 'sun', event: 'sunset', offset: '-00:30:00' }))).toEqual({ trigger: 'sun.sunset', options: { offset: '-00:30:00' } })
    expect(triggerY(tr({ kind: 'zone', entity: 'person.nina', zone: 'zone.work', zoneEvent: 'enter' }))).toEqual({ trigger: 'zone.entered', target: { entity_id: 'person.nina' }, options: { zone: 'zone.work' } })
    expect(triggerY(tr({ kind: 'elevation', below: '-4.0' }))).toEqual({ trigger: 'numeric_state', entity_id: 'sun.sun', attribute: 'elevation', below: -4 })
    expect(triggerY(tr({ kind: 'time', at: 'input_datetime.daily_reminder', weekdays: 'Mon, tue' }))).toEqual({ trigger: 'time', at: 'input_datetime.daily_reminder', weekday: ['mon', 'tue'] })
    expect(triggerY(tr({ kind: 'webhook', webhookId: 'abc', methods: 'POST, PUT' }))).toEqual({ trigger: 'webhook', webhook_id: 'abc' })
    expect(triggerY(tr({ kind: 'webhook', webhookId: 'abc', methods: 'post', localOnly: false }))).toEqual({ trigger: 'webhook', webhook_id: 'abc', allowed_methods: ['POST'], local_only: false })
    expect(triggerY(tr({ kind: 'calendar', entity: 'calendar.personal', calEvent: 'start', offset: '-00:15:00' }))).toEqual({ trigger: 'calendar', event: 'start', entity_id: 'calendar.personal', offset: '-00:15:00' })
    expect(triggerY(tr({ kind: 'conversation', sentences: "[it's ]party time\nhappy (new year|birthday)" })).command).toEqual(["[it's ]party time", 'happy (new year|birthday)'])
    expect(triggerY(tr({ kind: 'tag', tagId: 'A7-6B-90-5F', id: 'tag' }))).toEqual({ trigger: 'tag', tag_id: 'A7-6B-90-5F', id: 'tag' })
    expect(triggerY(tr({ kind: 'mqtt', topic: 'living_room/switch/ac', payload: 'on' }))).toEqual({ trigger: 'mqtt', topic: 'living_room/switch/ac', payload: 'on' })
    const st = parse(automationYaml({ ...base, triggers: [tr({ entity: 'sensor.x', to: 'null', forMin: 30 }), tr({ entity: 'lock.a', notTo: 'unavailable, unknown', attribute: '' })] }))[0].triggers
    expect(st[0]).toEqual({ trigger: 'state', entity_id: 'sensor.x', to: null, for: { minutes: 30 } })
    expect(st[1].not_to).toEqual(['unavailable', 'unknown'])
  })
  it('writes conditions, including groups and the purpose-specific sun and zone ones', () => {
    expect(conditionY(C({ kind: 'sun', sun: 'is_up' }))).toEqual({ condition: 'sun.is_up' })
    expect(conditionY(C({ kind: 'sun', sun: 'daylight' }))).toEqual({ condition: 'sun.is_up' })
    expect(conditionY(C({ kind: 'zone', entity: 'person.nina', zone: 'zone.home' }))).toEqual({ condition: 'zone.in_zone', target: { entity_id: 'person.nina' }, options: { zone: 'zone.home' } })
    expect(conditionY(C({ kind: 'trigger', triggerId: 'front_door_opened, back_door_opened' }))).toEqual({ condition: 'trigger', id: ['front_door_opened', 'back_door_opened'] })
    expect(conditionY(C({ kind: 'or', children: [C({ entity: 'person.a', state: 'home' }), C({ kind: 'numeric', entity: 'sensor.t', below: '20' })] }))).toEqual({ condition: 'or', conditions: [{ condition: 'state', entity_id: 'person.a', state: 'home' }, { condition: 'numeric_state', entity_id: 'sensor.t', below: 20 }] })
    expect(conditionY(C({ kind: 'time', after: 'input_datetime.quiet_start', before: '06:00' }))).toEqual({ condition: 'time', after: 'input_datetime.quiet_start', before: '06:00:00' })
    expect(conditionY(C({ entity: 'climate.a', state: 'heat', attribute: 'hvac_action', forMin: 5 }))).toEqual({ condition: 'state', entity_id: 'climate.a', attribute: 'hvac_action', state: 'heat' })
  })
  it('writes nested blocks: choose, if, repeat, parallel, waits', () => {
    const d = y1({ ...base, actions: [
      ac({ kind: 'choose', options: [{ conds: [C({ kind: 'trigger', triggerId: 'a' })], actions: [ac({ entity: 'light.a' })] }], dflt: [ac({ kind: 'off', entity: 'light.a' })] }),
      ac({ kind: 'if', conds: [C({ kind: 'sun', sun: 'is_set' })], then: [ac({ entity: 'light.b' })], else: [ac({ kind: 'stop', message: 'Daylight' })] }),
      ac({ kind: 'repeat', repeat: 'while', conds: [C({ kind: 'template', template: '{{ repeat.index <= 20 }}' })], seq: [ac({ kind: 'delay', minutes: 1 })] }),
      ac({ kind: 'repeat', repeat: 'for_each', items: 'light.a, light.b', seq: [ac({ kind: 'toggle', entity: '{{ repeat.item }}' })] }),
      ac({ kind: 'parallel', seq: [ac({ kind: 'lock', entity: 'lock.front' }), ac({ kind: 'cover_position', entity: 'cover.blind', value: '50' })] }),
      ac({ kind: 'wait_trigger', waitTrigger: tr({ entity: 'binary_sensor.door', to: 'off' }), timeoutMin: 5, continueOnTimeout: false }),
      ac({ kind: 'wait_template', template: "{{ is_state('cover.g', 'closed') }}", timeoutMin: 2 }),
      ac({ kind: 'notify', target: 'mobile_app_x', message: 'hi', continueOnError: true, disabled: true, alias: 'Tell Alex' }),
    ] })
    expect(d.actions[0].choose[0]).toEqual({ conditions: [{ condition: 'trigger', id: 'a' }], sequence: [{ action: 'light.turn_on', target: { entity_id: 'light.a' } }] })
    expect(d.actions[0].default[0].action).toBe('light.turn_off')
    expect(d.actions[1]).toEqual({ if: [{ condition: 'sun.is_set' }], then: [{ action: 'light.turn_on', target: { entity_id: 'light.b' } }], else: [{ stop: 'Daylight' }] })
    expect(d.actions[2].repeat.while[0].value_template).toMatch(/repeat.index/)
    expect(d.actions[3].repeat.for_each).toEqual(['light.a', 'light.b'])
    expect(d.actions[4].parallel[1]).toEqual({ action: 'cover.set_cover_position', target: { entity_id: 'cover.blind' }, data: { position: 50 } })
    expect(d.actions[5]).toEqual({ wait_for_trigger: [{ trigger: 'state', entity_id: 'binary_sensor.door', to: 'off' }], timeout: { minutes: 5 }, continue_on_timeout: false })
    expect(d.actions[6].timeout).toEqual({ minutes: 2 })
    expect(d.actions[7]).toEqual({ alias: 'Tell Alex', action: 'notify.mobile_app_x', data: { message: 'hi' }, continue_on_error: true, enabled: false })
  })
  it('writes device and helper actions with the documented data keys', () => {
    expect(actionY(ac({ kind: 'tts', engine: 'tts.example', entity: 'media_player.kitchen', message: 'Hi' }))[0]).toEqual({ action: 'tts.speak', target: { entity_id: 'tts.example' }, data: { media_player_entity_id: 'media_player.kitchen', message: 'Hi' } })
    expect(actionY(ac({ kind: 'media_play', entity: 'media_player.lr', value: 'https://example.com/a.mp3', mediaType: 'music' }))[0].data).toEqual({ media_content_id: 'https://example.com/a.mp3', media_content_type: 'music' })
    expect(actionY(ac({ kind: 'volume', entity: 'media_player.lr', value: '0.5' }))[0].data).toEqual({ volume_level: 0.5 })
    expect(actionY(ac({ kind: 'source', entity: 'media_player.lr', value: 'HDMI 1' }))[0].data).toEqual({ source: 'HDMI 1' })
    expect(actionY(ac({ kind: 'select_option', entity: 'input_select.who', value: 'Alex' }))[0].data).toEqual({ option: 'Alex' })
    expect(actionY(ac({ kind: 'timer_start', entity: 'timer.laundry', value: '00:05:00' }))[0].data).toEqual({ duration: '00:05:00' })
    expect(actionY(ac({ kind: 'datetime_set', entity: 'input_datetime.x', value: '05:30' }))[0].data).toEqual({ time: '05:30:00' })
    expect(actionY(ac({ kind: 'vacuum_dock', entity: 'vacuum.living_room' }))[0]).toEqual({ action: 'vacuum.return_to_base', target: { entity_id: 'vacuum.living_room' } })
    const s = parse(automationYaml({ ...base, actions: [ac({ kind: 'script', value: 'announce', data: 'message: Dinner is ready' })] }))[0].actions[0]
    expect(s).toEqual({ action: 'script.announce', data: { message: 'Dinner is ready' } })
  })
  it('builds the actionable notification as the Companion docs describe', () => {
    const steps = parse(automationYaml({ ...base, actions: [ac({ kind: 'actionable', target: 'mobile_app_alex_phone', message: 'Garage open', buttons: 'CLOSE: Close it\nIGNORE: Leave it', timeoutMin: 15 })] }))[0].actions
    expect(steps[0].variables.action_close).toBe("{{ 'CLOSE_' ~ context.id }}")
    expect(steps[1].data.data.actions).toEqual([{ action: '{{ action_close }}', title: 'Close it' }, { action: '{{ action_ignore }}', title: 'Leave it' }])
    expect(steps[2].wait_for_trigger[0]).toEqual({ trigger: 'event', event_type: 'mobile_app_notification_action', event_data: { action: '{{ action_close }}' }, id: 'close' })
    expect(steps[2].timeout).toEqual({ minutes: 15 })
  })
  it('adds max for queued and parallel modes', () => {
    expect(y1({ ...base, mode: 'queued', max: '5' }).max).toBe(5)
    expect(checks({ ...base, mode: 'parallel', max: '' }).map((c) => c.text).join(' ')).toMatch(/Set “max”/)
  })
  it('runs the new checks', () => {
    const t = (a: Parameters<typeof checks>[0]) => checks(a).map((c) => c.text).join(' | ')
    expect(t({ ...base, conditions: [C({ kind: 'trigger', triggerId: 'nope' })] })).toMatch(/no trigger has that ID/)
    expect(t({ ...base, actions: [ac({ kind: 'wait_trigger', waitTrigger: tr({ entity: 'binary_sensor.a', to: 'on' }) })] })).toMatch(/no timeout/)
    expect(t({ ...base, actions: [ac({ kind: 'repeat', repeat: 'while', conds: [C({ entity: 'switch.a', state: 'on' })], seq: [ac({ kind: 'delay' })] })] })).toMatch(/no limit/)
    expect(t({ ...base, conditions: [C({ kind: 'template', template: "{{ states('sensor.t') > 20 }}" })] })).toMatch(/float\(0\)/)
    expect(t({ ...base, conditions: [C({ kind: 'template', template: '{{ states.sensor.t.state }}' })] })).toMatch(/states\('sensor.x'\)/)
    expect(t({ ...base, actions: [ac({ kind: 'notify', target: 'notify.notify.alex', message: 'x' })] })).toMatch(/twice/)
    expect(t({ ...base, actions: [ac({ kind: 'off', entity: 'binary_sensor.door' })] })).toMatch(/can’t be controlled/)
    expect(t({ ...base, triggers: [tr({ kind: 'time', at: '7am' })] })).toMatch(/HH:MM/)
    expect(t({ ...base, actions: [ac({ kind: 'choose', options: [{ conds: [], actions: [ac({ entity: 'light.a' })] }] })] })).toMatch(/always matches/)
    expect(t({ ...base, triggers: [tr({ kind: 'webhook', webhookId: 'short' })] })).toMatch(/long, random webhook ID/)
    expect(t({ ...base, conditions: [C({ kind: 'and' })] })).toMatch(/group has no conditions/)
  })
  it('opens automations saved by the previous version', () => {
    const old = { alias: 'Old', description: '', mode: 'single', triggers: [{ kind: 'state', entity: 'binary_sensor.a', to: 'on', from: '', above: '', below: '', forMin: 0, at: '07:00', event: 'sunset', offset: '', minutes: '/5', topic: '', haEvent: 'start' }], conditions: [{ kind: 'sun', entity: '', state: 'on', above: '', below: '', after: '', before: '', sun: 'daylight', weekdays: '' }], actions: [{ kind: 'on', entity: 'light.a', brightness: '', message: '', title: '', target: 'notify', temp: '', minutes: 1, service: '', data: '' }] }
    const a = normalise(old as never)
    expect(a.max).toBe('')
    expect(a.actions[0]!.then).toEqual([])
    expect(y1(a).conditions[0]).toEqual({ condition: 'sun.is_up' })
  })
  it('draws a flow with a column per part', () => {
    const f = flow(EXAMPLES.find((e) => e.key === 'cheapev')!.a)
    expect(f.triggers[0]).toMatch(/^\[start\]/)
    expect(f.actions[0]).toMatch(/choose from 2 options/)
  })
})
