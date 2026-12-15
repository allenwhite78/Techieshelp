import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { CARD_GROUPS, DASH_EXAMPLES, FEATURES, card, cardChecks, cardY, dashboardChecks, dashboardYaml, normaliseView, view, vis, visY } from './HomeAssistant.dashboard.logic'

const t = (c: Parameters<typeof card>[0]) => cardChecks(card(c)).map((x) => x.text).join('\n')

describe('dashboard cards', () => {
  it('every example parses and passes its checks', () => {
    for (const e of DASH_EXAMPLES) {
      const d = parse(dashboardYaml(e.v))
      expect(d.views).toHaveLength(1)
      expect(dashboardChecks(e.v).filter((c) => c.level === 'warn'), e.key).toEqual([])
    }
  })
  it('writes a sections view with heading cards and grid options', () => {
    const v = parse(dashboardYaml(DASH_EXAMPLES[0]!.v)).views[0]
    expect(v).toMatchObject({ title: 'Home', path: 'home', type: 'sections' })
    expect(v.sections[0].type).toBe('grid')
    expect(v.sections[0].cards[0]).toEqual({ type: 'heading', heading: 'Lounge' })
    expect(v.sections[0].cards[1]).toMatchObject({ type: 'tile', entity: 'light.lounge', features: [{ type: 'light-brightness' }], grid_options: { columns: 6 } })
    expect(v.sections[0].cards[3].features[1]).toEqual({ type: 'climate-hvac-modes', hvac_modes: ['heat', 'off'] })
    expect(v.sections[1].cards[3].visibility).toEqual([{ condition: 'state', entity: 'binary_sensor.back_door', state: 'on' }])
    expect(v.sections[2].cards[2].severity).toEqual({ green: 0, yellow: 3000, red: 5000 })
  })
  it('writes masonry and panel views as cards, without grid options', () => {
    const v = parse(dashboardYaml(DASH_EXAMPLES.find((x) => x.key === 'climate')!.v)).views[0]
    expect(v.type).toBeUndefined()
    expect(v.cards.map((c: { type: string }) => c.type)).toEqual(['thermostat', 'history-graph', 'grid', 'conditional'])
    expect(v.cards[3]).toMatchObject({ conditions: [{ condition: 'numeric_state', entity: 'sensor.bathroom_humidity', above: 70 }], card: { type: 'markdown' } })
    const p = parse(dashboardYaml(view({ type: 'panel', sections: [{ title: '', cards: [card({ kind: 'map', entities: 'person.alex', gridCols: '6' }), card({})] }] }))).views[0]
    expect(p.type).toBe('panel')
    expect(p.cards).toHaveLength(1)
    expect(p.cards[0].grid_options).toBeUndefined()
  })
  it('writes every card type with the documented keys', () => {
    const kinds = CARD_GROUPS.flatMap((g) => g.kinds.map(([k]) => k))
    for (const k of kinds) expect(() => parse(dashboardYaml(view({ sections: [{ title: '', cards: [card({ kind: k, entity: 'sensor.x', entities: 'sensor.x' })] }] })))).not.toThrow()
    expect(cardY(card({ kind: 'statistics-graph', entities: 'sensor.e', period: 'month', statTypes: 'change', chartType: 'bar', days: '365' }))).toMatchObject({ period: 'month', stat_types: ['change'], chart_type: 'bar', days_to_show: 365 })
    expect(cardY(card({ kind: 'button', name: 'Energy', tap: 'navigate', path: '/energy' })).tap_action).toEqual({ action: 'navigate', navigation_path: '/energy' })
    expect(cardY(card({ kind: 'weather-forecast', entity: 'weather.home', forecastType: 'hourly', showCurrent: false }))).toMatchObject({ forecast_type: 'hourly', show_current: false })
    expect(cardY(card({ kind: 'energy', energyType: 'energy-usage-graph' })).type).toBe('energy-usage-graph')
    expect(cardY(card({ kind: 'picture-elements', image: '/local/plan.png', elements: 'light.a 30% 40%' })).elements).toEqual([{ type: 'state-icon', entity: 'light.a', tap_action: { action: 'toggle' }, style: { left: '30%', top: '40%' } }])
  })
  it('writes the four condition types', () => {
    expect(visY(vis({ kind: 'state', entity: 'climate.x', state: 'off', not: true }))).toEqual({ condition: 'state', entity: 'climate.x', state_not: 'off' })
    expect(visY(vis({ kind: 'screen', media: '(min-width: 1024px)' }))).toEqual({ condition: 'screen', media_query: '(min-width: 1024px)' })
    expect(visY(vis({ kind: 'user', users: 'a, b' }))).toEqual({ condition: 'user', users: ['a', 'b'] })
  })
  it('knows the list key for features that take one', () => {
    expect(FEATURES.find((f) => f.type === 'vacuum-commands')).toMatchObject({ listKey: 'commands', required: true })
    expect(new Set(FEATURES.map((f) => f.type)).size).toBe(FEATURES.length)
  })
  it('opens partial saved drafts', () => {
    expect(normaliseView({ title: 'X', sections: [{ title: '', cards: [{ kind: 'tile' } as never] }] }).sections[0]!.cards[0]!.visibility).toEqual([])
  })
})

describe('dashboard checks', () => {
  it('flags the usual mistakes', () => {
    expect(t({ kind: 'tile' })).toMatch(/choose an entity/)
    expect(t({ kind: 'thermostat', entity: 'sensor.temp' })).toMatch(/expects a climate or water_heater/)
    expect(t({ kind: 'tile', entity: 'light.a', features: [{ type: 'cover-open-close', list: '' }] })).toMatch(/doesn’t work with light/)
    expect(t({ kind: 'tile', entity: 'vacuum.a', features: [{ type: 'vacuum-commands', list: '' }] })).toMatch(/needs its commands list/)
    expect(t({ kind: 'gauge', entity: 'sensor.a', min: '10', max: '5' })).toMatch(/minimum must be lower/)
    expect(t({ kind: 'gauge', entity: 'sensor.a', green: '0' })).toMatch(/all three/)
    expect(t({ kind: 'statistics-graph', entities: 'sensor.a', period: '5minute', days: '30' })).toMatch(/10 days/)
    expect(t({ kind: 'statistics-graph', entities: 'sensor.a', statTypes: 'average' })).toMatch(/unknown statistic types: average/)
    expect(t({ kind: 'history-graph', entities: '' })).toMatch(/at least one entity/)
    expect(t({ kind: 'button', tap: 'navigate' })).toMatch(/path/)
    expect(t({ kind: 'markdown' })).toMatch(/content/)
    expect(t({ kind: 'conditional' })).toMatch(/at least one condition/)
    expect(t({ kind: 'grid' })).toMatch(/cards it holds/)
    expect(t({ kind: 'tile', entity: 'light.a', visibility: [vis({ kind: 'user', users: 'Alex' })] })).toMatch(/user IDs/)
    expect(t({ kind: 'tile', entity: 'light.a', visibility: [vis({ kind: 'numeric_state', entity: 'sensor.a' })] })).toMatch(/above, below/)
    expect(t({ kind: 'tile', entity: 'light.a', gridCols: '13' })).toMatch(/1 to 12/)
  })
  it('checks nested cards and names where they are', () => {
    const c = dashboardChecks(view({ sections: [{ title: '', cards: [card({ kind: 'vertical-stack', cards: [card({ kind: 'light', entity: 'switch.a' })] })] }] }))
    expect(c.map((x) => x.text).join()).toMatch(/Vertical stack 1 › Light 1: expects a light entity/)
    expect(dashboardChecks(view({ type: 'masonry', sections: [{ title: '', cards: [card({ entity: 'light.a', gridCols: '6' })] }] })).map((x) => x.text).join()).toMatch(/only apply in a sections view/)
    expect(dashboardChecks(view({ path: 'My View', sections: [{ title: '', cards: [card({ entity: 'light.a' })] }] })).map((x) => x.text).join()).toMatch(/hyphens/)
  })
})
