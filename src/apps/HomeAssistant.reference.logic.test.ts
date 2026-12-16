import { describe, expect, it } from 'vitest'
import { ACTION_LABEL, CONDITION_OPTIONS, TRIGGER_OPTIONS, ac, actionY, co, conditionY, tr, triggerY } from './HomeAssistant.logic'
import { actionRows, conditionRows, referenceMarkdown, triggerRows } from './HomeAssistant.reference.logic'

describe('reference list', () => {
  it('lists every trigger, condition and action the form offers', () => {
    expect(triggerRows()).toHaveLength(TRIGGER_OPTIONS.length)
    expect(conditionRows()).toHaveLength(CONDITION_OPTIONS.length)
    expect(actionRows()).toHaveLength(Object.keys(ACTION_LABEL).length - 1)
    for (const r of [...triggerRows(), ...conditionRows(), ...actionRows()]) expect(r.key, r.label).toMatch(/^[a-z_]+(: \S+|:)/)
  })
  it('the hand-written forms match what the generator writes', () => {
    expect(triggerY(tr({ kind: 'sun', event: 'sunrise' } as never)).trigger).toBe('sun.sunrise')
    expect(triggerY(tr({ kind: 'sun', event: 'sunset' } as never)).trigger).toBe('sun.sunset')
    expect(triggerY(tr({ kind: 'zone', zoneEvent: 'enter' } as never)).trigger).toBe('zone.entered')
    expect(triggerY(tr({ kind: 'zone', zoneEvent: 'leave' } as never)).trigger).toBe('zone.left')
    expect(conditionY(co({ kind: 'sun', sun: 'is_up' } as never)).condition).toBe('sun.is_up')
    expect(conditionY(co({ kind: 'sun', sun: 'is_set' } as never)).condition).toBe('sun.is_set')
    expect(actionY(ac({ kind: 'on', entity: 'switch.kettle' }))[0]!.action).toBe('switch.turn_on')
    expect(actionY(ac({ kind: 'actionable', target: 'mobile_app_phone' })).some((m) => m.action === 'notify.mobile_app_phone' )).toBe(true)
    expect(actionY(ac({ kind: 'actionable', target: 'mobile_app_phone' })).some((m) => 'wait_for_trigger' in m)).toBe(true)
  })
  it('the Markdown twin has the three tables', () => {
    const md = referenceMarkdown()
    expect(md).toContain('### Triggers')
    expect(md).toContain('`condition: zone.in_zone`')
    expect(md).toContain('`parallel:`')
  })
})

describe('page copy', () => {
  it('the feature counts match the tool', async () => {
    const { TOOL_CONTENT } = await import('../seed/tool-content')
    const f = TOOL_CONTENT['home-assistant-yaml']!.features.map((x) => x.title).join(' ')
    expect(f).toContain(`${triggerRows().length} triggers, ${conditionRows().length} conditions, ${actionRows().length} actions`)
  })
})
