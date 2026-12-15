/**
 * Dashboard (Lovelace) card builder for the Home Assistant YAML Generator.
 * Card keys, card features, visibility conditions and the sections view checked against
 * home-assistant.io/dashboards (release 2026.12).
 */
import { num, slug, toYaml, type Check, type M, type Y } from './HomeAssistant.logic'

export type CardKind =
  | 'tile' | 'entities' | 'glance' | 'button' | 'gauge' | 'sensor' | 'thermostat' | 'light' | 'media-control' | 'weather-forecast'
  | 'history-graph' | 'statistics-graph' | 'map' | 'markdown' | 'picture-elements' | 'energy'
  | 'vertical-stack' | 'horizontal-stack' | 'grid' | 'conditional'
export const CARD_GROUPS: { label: string; kinds: [CardKind, string][] }[] = [
  { label: 'Entities', kinds: [['tile', 'Tile'], ['entities', 'Entities list'], ['glance', 'Glance'], ['button', 'Button'], ['gauge', 'Gauge'], ['sensor', 'Sensor'], ['thermostat', 'Thermostat'], ['light', 'Light'], ['media-control', 'Media control'], ['weather-forecast', 'Weather forecast']] },
  { label: 'Graphs and maps', kinds: [['history-graph', 'History graph'], ['statistics-graph', 'Statistics graph'], ['map', 'Map'], ['energy', 'Energy card']] },
  { label: 'Content', kinds: [['markdown', 'Markdown'], ['picture-elements', 'Picture elements (basic)']] },
  { label: 'Layout', kinds: [['vertical-stack', 'Vertical stack'], ['horizontal-stack', 'Horizontal stack'], ['grid', 'Grid'], ['conditional', 'Conditional']] },
]
export const CARD_LABEL = Object.fromEntries(CARD_GROUPS.flatMap((g) => g.kinds)) as Record<CardKind, string>
export const CONTAINERS: CardKind[] = ['vertical-stack', 'horizontal-stack', 'grid', 'conditional']

export type VisKind = 'state' | 'numeric_state' | 'screen' | 'user'
export type Vis = { kind: VisKind; entity: string; state: string; not: boolean; above: string; below: string; media: string; users: string }
export const vis = (p: Partial<Vis>): Vis => ({ kind: 'state', entity: '', state: 'on', not: false, above: '', below: '', media: '(max-width: 767px)', users: '', ...p })
export const SCREENS: [string, string][] = [['(max-width: 767px)', 'Phones'], ['(min-width: 768px) and (max-width: 1023px)', 'Tablets'], ['(min-width: 1024px)', 'Desktops'], ['(min-width: 768px)', 'Tablets and desktops']]

export type Feature = { type: string; list: string }
/** Every card feature type on home-assistant.io/dashboards/features, with the list key it takes (if any) and the domains it suits. */
export const FEATURES: { type: string; listKey?: string; domains: string[]; required?: boolean }[] = [
  { type: 'toggle', domains: ['light', 'switch', 'fan', 'input_boolean', 'climate', 'humidifier', 'media_player', 'automation', 'siren', 'vacuum'] },
  { type: 'light-brightness', domains: ['light'] }, { type: 'light-color-temp', domains: ['light'] }, { type: 'light-color-favorites', domains: ['light'] }, { type: 'light-effect', listKey: 'effects', domains: ['light'] },
  { type: 'cover-open-close', domains: ['cover'] }, { type: 'cover-position', domains: ['cover'] }, { type: 'cover-position-favorite', domains: ['cover'] }, { type: 'cover-tilt', domains: ['cover'] }, { type: 'cover-tilt-position', domains: ['cover'] },
  { type: 'climate-hvac-modes', listKey: 'hvac_modes', domains: ['climate'] }, { type: 'climate-preset-modes', listKey: 'preset_modes', domains: ['climate'] }, { type: 'climate-fan-modes', listKey: 'fan_modes', domains: ['climate'] },
  { type: 'target-temperature', domains: ['climate', 'water_heater'] }, { type: 'target-humidity', domains: ['humidifier'] }, { type: 'humidifier-toggle', domains: ['humidifier'] }, { type: 'humidifier-modes', listKey: 'modes', domains: ['humidifier'] },
  { type: 'fan-speed', domains: ['fan'] }, { type: 'fan-preset-modes', listKey: 'preset_modes', domains: ['fan'] }, { type: 'fan-oscillate', domains: ['fan'] }, { type: 'fan-direction', domains: ['fan'] },
  { type: 'vacuum-commands', listKey: 'commands', domains: ['vacuum'], required: true }, { type: 'vacuum-fan-speed', listKey: 'fan_speeds', domains: ['vacuum'] }, { type: 'lawn-mower-commands', listKey: 'commands', domains: ['lawn_mower'] },
  { type: 'lock-commands', domains: ['lock'] }, { type: 'lock-open-door', domains: ['lock'] }, { type: 'alarm-modes', listKey: 'modes', domains: ['alarm_control_panel'] },
  { type: 'media-player-volume-slider', domains: ['media_player'] }, { type: 'media-player-volume-buttons', domains: ['media_player'] }, { type: 'media-player-source', listKey: 'sources', domains: ['media_player'] },
  { type: 'select-options', listKey: 'options', domains: ['select', 'input_select'] }, { type: 'numeric-input', domains: ['number', 'input_number'] }, { type: 'date-set', domains: ['date', 'datetime', 'input_datetime'] },
  { type: 'counter-actions', listKey: 'actions', domains: ['counter'] }, { type: 'timer-actions', listKey: 'actions', domains: ['timer'] }, { type: 'timer-presets', domains: ['timer'] },
  { type: 'valve-open-close', domains: ['valve'] }, { type: 'valve-position', domains: ['valve'] }, { type: 'water-heater-operation-modes', listKey: 'operation_modes', domains: ['water_heater'] },
  { type: 'update-actions', domains: ['update'] }, { type: 'trend-graph', domains: ['sensor'] }, { type: 'bar-gauge', domains: ['sensor', 'number', 'input_number'] },
]
const FEATURE = new Map(FEATURES.map((f) => [f.type, f]))
export const ENERGY = ['energy-distribution', 'energy-usage-graph', 'energy-solar-graph', 'energy-sources-table', 'energy-devices-graph', 'energy-date-selection', 'energy-self-sufficiency-gauge', 'energy-solar-consumed-gauge', 'energy-grid-neutrality-gauge', 'energy-carbon-consumed-gauge', 'energy-gas-graph', 'energy-water-graph']

export type Card = {
  kind: CardKind; title: string; entity: string; entities: string; name: string; icon: string
  color: string; vertical: boolean; hideState: boolean; features: Feature[]
  min: string; max: string; unit: string; needle: boolean; green: string; yellow: string; red: string
  hours: string; days: string; period: string; statTypes: string; chartType: string
  tap: 'default' | 'toggle' | 'more-info' | 'navigate' | 'none'; path: string; showState: boolean
  content: string; image: string; elements: string
  zoom: string; themeMode: string; forecastType: string; showCurrent: boolean; showForecast: boolean
  columns: string; square: boolean; energyType: string
  cards: Card[]; conditions: Vis[]; visibility: Vis[]; gridCols: string; gridRows: string
}
export const card = (p: Partial<Card>): Card => ({
  kind: 'tile', title: '', entity: '', entities: '', name: '', icon: '', color: '', vertical: false, hideState: false, features: [],
  min: '0', max: '100', unit: '', needle: false, green: '', yellow: '', red: '',
  hours: '24', days: '30', period: 'day', statTypes: 'mean, min, max', chartType: 'line',
  tap: 'default', path: '', showState: true, content: '', image: '', elements: '',
  zoom: '', themeMode: 'auto', forecastType: 'daily', showCurrent: true, showForecast: true,
  columns: '3', square: false, energyType: 'energy-distribution',
  cards: [], conditions: [], visibility: [], gridCols: '', gridRows: '',
  ...p,
})
export type Section = { title: string; cards: Card[] }
export type View = { title: string; path: string; icon: string; type: 'sections' | 'masonry' | 'panel'; maxColumns: string; sections: Section[] }
export const view = (p: Partial<View>): View => ({ title: 'Home', path: '', icon: '', type: 'sections', maxColumns: '4', sections: [], ...p })

const list = (s: string) => s.split(/\n|,/).map((x) => x.trim()).filter(Boolean)
const str = (o: M, k: string, v: string) => { if (v.trim()) o[k] = v.trim() }
const n = (o: M, k: string, v: string) => { if (v.trim()) o[k] = num(v.trim()) }

export function normaliseCard(c: Partial<Card>): Card {
  const x = card(c)
  return { ...x, cards: (x.cards ?? []).map(normaliseCard), conditions: (x.conditions ?? []).map(vis), visibility: (x.visibility ?? []).map(vis), features: x.features ?? [] }
}
export function normaliseView(v: Partial<View> | undefined): View {
  const x = view(v ?? {})
  return { ...x, sections: (x.sections ?? []).map((s) => ({ title: s.title ?? '', cards: (s.cards ?? []).map(normaliseCard) })) }
}

export function visY(v: Vis): M {
  switch (v.kind) {
    case 'state': return { condition: 'state', entity: v.entity.trim(), [v.not ? 'state_not' : 'state']: v.state.trim() }
    case 'numeric_state': { const o: M = { condition: 'numeric_state', entity: v.entity.trim() }; n(o, 'above', v.above); n(o, 'below', v.below); return o }
    case 'screen': return { condition: 'screen', media_query: v.media.trim() }
    case 'user': return { condition: 'user', users: list(v.users) }
  }
}
export function featureY(f: Feature): M {
  const spec = FEATURE.get(f.type)
  const o: M = { type: f.type }
  if (spec?.listKey && list(f.list).length) o[spec.listKey] = list(f.list)
  return o
}
const entityList = (s: string): Y[] => list(s)

export function cardY(c0: Card, inSections = true): M {
  const c = normaliseCard(c0)
  const o: M = { type: c.kind === 'energy' ? c.energyType : c.kind }
  const ent = () => str(o, 'entity', c.entity)
  switch (c.kind) {
    case 'tile':
      ent(); str(o, 'name', c.name); str(o, 'icon', c.icon); str(o, 'color', c.color)
      if (c.vertical) o.vertical = true
      if (c.hideState) o.hide_state = true
      if (c.features.length) o.features = c.features.map(featureY)
      break
    case 'entities': str(o, 'title', c.title); o.entities = entityList(c.entities); break
    case 'glance': str(o, 'title', c.title); o.entities = entityList(c.entities); if (c.columns.trim() && c.columns !== '3') n(o, 'columns', c.columns); break
    case 'button':
      ent(); str(o, 'name', c.name); str(o, 'icon', c.icon)
      if (c.entity.trim() && c.showState) o.show_state = true
      if (c.tap === 'navigate') o.tap_action = { action: 'navigate', navigation_path: c.path.trim() }
      else if (c.tap !== 'default') o.tap_action = { action: c.tap }
      break
    case 'gauge':
      ent(); str(o, 'name', c.name); str(o, 'unit', c.unit); n(o, 'min', c.min); n(o, 'max', c.max)
      if (c.needle) o.needle = true
      if (c.green.trim() && c.yellow.trim() && c.red.trim()) o.severity = { green: num(c.green), yellow: num(c.yellow), red: num(c.red) }
      break
    case 'sensor': ent(); str(o, 'name', c.name); o.graph = c.chartType === 'none' ? 'none' : 'line'; n(o, 'hours_to_show', c.hours); break
    case 'thermostat': ent(); str(o, 'name', c.name); if (c.features.length) o.features = c.features.map(featureY); break
    case 'light': case 'media-control': ent(); if (c.kind === 'light') str(o, 'name', c.name); break
    case 'weather-forecast':
      ent(); str(o, 'name', c.name); o.forecast_type = c.forecastType
      if (!c.showCurrent) o.show_current = false
      if (!c.showForecast) o.show_forecast = false
      break
    case 'history-graph': str(o, 'title', c.title); o.entities = entityList(c.entities); n(o, 'hours_to_show', c.hours); break
    case 'statistics-graph':
      str(o, 'title', c.title); o.entities = entityList(c.entities); n(o, 'days_to_show', c.days); o.period = c.period
      o.stat_types = list(c.statTypes); o.chart_type = c.chartType === 'none' ? 'line' : c.chartType
      break
    case 'map': str(o, 'title', c.title); o.entities = entityList(c.entities); n(o, 'hours_to_show', c.hours === '24' ? '' : c.hours); n(o, 'default_zoom', c.zoom); if (c.themeMode !== 'auto') o.theme_mode = c.themeMode; break
    case 'markdown': str(o, 'title', c.title); o.content = c.content; break
    case 'picture-elements': {
      o.image = c.image.trim()
      o.elements = c.elements.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
        const [e, x, y] = l.split(/\s+/)
        return { type: 'state-icon', entity: e ?? '', tap_action: { action: 'toggle' }, style: { left: x ?? '50%', top: y ?? '50%' } } as M
      })
      break
    }
    case 'energy': break
    case 'vertical-stack': case 'horizontal-stack': str(o, 'title', c.title); o.cards = c.cards.map((x) => cardY(x, false)); break
    case 'grid': str(o, 'title', c.title); n(o, 'columns', c.columns); if (c.square) o.square = true; else o.square = false; o.cards = c.cards.map((x) => cardY(x, false)); break
    case 'conditional': o.conditions = c.conditions.map(visY); o.card = c.cards[0] ? cardY(c.cards[0], false) : { type: 'markdown', content: '' }; break
  }
  if (c.visibility.length) o.visibility = c.visibility.map(visY)
  if (inSections && (c.gridCols.trim() || c.gridRows.trim())) { const g: M = {}; n(g, 'columns', c.gridCols); n(g, 'rows', c.gridRows); o.grid_options = g }
  return o
}

export function viewY(v0: View): M {
  const v = normaliseView(v0)
  const o: M = { title: v.title || 'Home', path: v.path.trim() || slug(v.title || 'home').replace(/_/g, '-') }
  str(o, 'icon', v.icon)
  if (v.type === 'sections') {
    o.type = 'sections'
    if (v.maxColumns.trim() && v.maxColumns !== '4') n(o, 'max_columns', v.maxColumns)
    o.sections = v.sections.map((s) => ({ type: 'grid', cards: [...(s.title.trim() ? [{ type: 'heading', heading: s.title.trim() } as M] : []), ...s.cards.map((c) => cardY(c, true))] }))
  } else {
    if (v.type === 'panel') o.type = 'panel'
    const cards = v.sections.flatMap((s) => s.cards)
    o.cards = (v.type === 'panel' ? cards.slice(0, 1) : cards).map((c) => cardY(c, false))
  }
  return o
}
export const dashboardYaml = (v: View) => toYaml({ views: [viewY(v)] })
export const cardYaml = (c: Card) => toYaml(cardY(c, false))

// ---------- Checks ----------

const ENTITY = /^[a-z_]+\.[a-z0-9_]+$/
const domainOf = (e: string) => e.split('.')[0] ?? ''
const NEEDS_ENTITY: Partial<Record<CardKind, string[]>> = {
  tile: [], gauge: ['sensor', 'number', 'input_number', 'counter'], sensor: ['sensor', 'binary_sensor', 'number', 'input_number', 'counter'], thermostat: ['climate', 'water_heater'],
  light: ['light'], 'media-control': ['media_player'], 'weather-forecast': ['weather'],
}
export function walkCards(cards: Card[], f: (c: Card, depth: number, path: string) => void, depth = 0, path = '') {
  cards.forEach((c, i) => { const p = `${path}${path ? ' › ' : ''}${CARD_LABEL[c.kind]} ${i + 1}`; f(c, depth, p); walkCards(c.cards, f, depth + 1, p) })
}

export function cardChecks(c0: Card, where = CARD_LABEL[c0.kind]): Check[] {
  const c = normaliseCard(c0)
  const out: Check[] = []
  const w = (t: string) => out.push({ level: 'warn', text: `${where}: ${t}` })
  const i = (t: string) => out.push({ level: 'info', text: `${where}: ${t}` })
  const need = NEEDS_ENTITY[c.kind]
  if (need) {
    if (!c.entity.trim()) w('choose an entity.')
    else if (!ENTITY.test(c.entity.trim())) w(`${c.entity.trim()} isn’t an entity ID (domain.object_id).`)
    else if (need.length && !need.includes(domainOf(c.entity.trim()))) w(`expects a ${need.join(' or ')} entity, not ${domainOf(c.entity.trim())}.`)
  }
  if (['entities', 'glance', 'history-graph', 'statistics-graph', 'map'].includes(c.kind)) {
    const e = list(c.entities)
    if (!e.length) w('add at least one entity.')
    const bad = e.filter((x) => !ENTITY.test(x))
    if (bad.length) w(`not entity IDs: ${bad.join(', ')}.`)
    if (c.kind === 'map' && e.some((x) => !['person', 'device_tracker', 'zone', 'geo_location'].includes(domainOf(x)) && ENTITY.test(x))) i('the map shows entities with a location (people, device trackers, zones); others are ignored.')
  }
  if (c.kind === 'statistics-graph') {
    i('only entities with long-term statistics (a state class) can be drawn.')
    if (c.period === '5minute' && Number(c.days) > 10) i('5-minute statistics are only kept as long as the recorder keeps history (10 days by default).')
    if (!list(c.statTypes).length) w('pick at least one statistic type.')
    const okStats = ['min', 'max', 'mean', 'sum', 'state', 'change']
    const badStats = list(c.statTypes).filter((s) => !okStats.includes(s))
    if (badStats.length) w(`unknown statistic types: ${badStats.join(', ')}. Use ${okStats.join(', ')}.`)
  }
  if (c.kind === 'gauge') {
    if (!(Number(c.min) < Number(c.max))) w('the minimum must be lower than the maximum.')
    const sev = [c.green, c.yellow, c.red].filter((x) => x.trim())
    if (sev.length && sev.length < 3) w('severity needs all three of green, yellow and red.')
    if (sev.length === 3 && sev.some((x) => Number(x) < Number(c.min) || Number(x) > Number(c.max))) i('a severity value is outside the minimum and maximum.')
  }
  if (c.kind === 'tile' || c.kind === 'thermostat') {
    const d = domainOf(c.entity.trim())
    for (const f of c.features) {
      const spec = FEATURE.get(f.type)
      if (!spec) { w(`unknown feature ${f.type}.`); continue }
      if (d && !spec.domains.includes(d)) w(`feature ${f.type} doesn’t work with ${d} entities.`)
      if (spec.required && !list(f.list).length) w(`feature ${f.type} needs its ${spec.listKey} list.`)
    }
  }
  if (c.kind === 'button' && c.tap === 'navigate' && !c.path.trim()) w('give the path to go to, such as /dashboard-energy/0.')
  if (c.kind === 'button' && !c.entity.trim() && c.tap === 'default') w('with no entity, set what a tap does.')
  if (c.kind === 'markdown' && !c.content.trim()) w('add some content.')
  if (c.kind === 'picture-elements') { if (!c.image.trim()) w('add an image URL, such as /local/floorplan.png.'); if (!c.elements.trim()) w('add at least one element.') }
  if (c.kind === 'energy') i('energy cards need the Energy dashboard set up first.')
  if (['vertical-stack', 'horizontal-stack', 'grid'].includes(c.kind) && !c.cards.length) w('add the cards it holds.')
  if (c.kind === 'horizontal-stack' && c.cards.length > 3) i('more than three cards side by side gets cramped on a phone; a grid wraps.')
  if (c.kind === 'conditional') { if (!c.conditions.length) w('add at least one condition.'); if (!c.cards.length) w('add the card to show.') }
  for (const v of [...c.conditions, ...c.visibility]) {
    if ((v.kind === 'state' || v.kind === 'numeric_state') && !ENTITY.test(v.entity.trim())) w('a condition needs an entity ID.')
    if (v.kind === 'numeric_state' && !v.above.trim() && !v.below.trim()) w('a numeric condition needs above, below or both.')
    if (v.kind === 'user' && list(v.users).some((u) => !/^[0-9a-f]{32}$/.test(u))) w('user conditions take user IDs (32 hex characters, from Settings → People), not names.')
  }
  if (c.gridCols.trim() && !(Number(c.gridCols) >= 1 && Number(c.gridCols) <= 12)) w('grid columns are 1 to 12 in a sections view.')
  return out
}

export function dashboardChecks(v0: View): Check[] {
  const v = normaliseView(v0)
  const out: Check[] = []
  if (!v.sections.some((s) => s.cards.length)) out.push({ level: 'warn', text: 'Add at least one card.' })
  if (v.path.trim() && !/^[a-z0-9-]+$/.test(v.path.trim())) out.push({ level: 'warn', text: 'A view path uses lower-case letters, numbers and hyphens.' })
  if (v.type === 'sections' && v.sections.some((s) => !s.cards.length)) out.push({ level: 'info', text: 'A section has no cards; it shows as an empty space.' })
  if (v.type === 'panel' && v.sections.flatMap((s) => s.cards).length > 1) out.push({ level: 'info', text: 'A panel view shows only the first card, full width. Use a stack or grid to show more.' })
  if (v.type !== 'sections') {
    let sized = false
    walkCards(v.sections.flatMap((s) => s.cards), (c) => { if (c.gridCols || c.gridRows) sized = true })
    if (sized) out.push({ level: 'info', text: 'Card sizes (grid columns and rows) only apply in a sections view, so they’re left out.' })
  }
  const cards = v.sections.flatMap((s) => s.cards)
  walkCards(cards, (c, _d, p) => out.push(...cardChecks(c, p)))
  if (!out.some((o) => o.level === 'warn')) out.push({ level: 'ok', text: 'Valid structure. To use it, open the dashboard, choose Edit, then the ⋮ menu → Raw configuration editor, and paste it (or add just the view or a card).' })
  return out
}

// ---------- Examples ----------

export type DashExample = { key: string; label: string; v: View }
export const DASH_EXAMPLES: DashExample[] = [
  {
    key: 'home', label: 'Home overview (sections view)', v: view({
      title: 'Home', icon: 'mdi:home', sections: [
        { title: 'Lounge', cards: [
          card({ kind: 'tile', entity: 'light.lounge', features: [{ type: 'light-brightness', list: '' }], gridCols: '6' }),
          card({ kind: 'tile', entity: 'cover.lounge_blinds', features: [{ type: 'cover-open-close', list: '' }], gridCols: '6' }),
          card({ kind: 'tile', entity: 'climate.living_room', features: [{ type: 'target-temperature', list: '' }, { type: 'climate-hvac-modes', list: 'heat, off' }], gridCols: '12' }),
        ] },
        { title: 'Security', cards: [
          card({ kind: 'tile', entity: 'lock.front_door', features: [{ type: 'lock-commands', list: '' }] }),
          card({ kind: 'tile', entity: 'alarm_control_panel.house', features: [{ type: 'alarm-modes', list: 'armed_home, armed_away' }] }),
          card({ kind: 'tile', entity: 'binary_sensor.back_door', visibility: [vis({ kind: 'state', entity: 'binary_sensor.back_door', state: 'on' })] }),
        ] },
        { title: 'Outside', cards: [
          card({ kind: 'weather-forecast', entity: 'weather.forecast_home', forecastType: 'daily' }),
          card({ kind: 'gauge', entity: 'sensor.house_power', name: 'Power now', unit: 'W', min: '0', max: '6000', green: '0', yellow: '3000', red: '5000' }),
        ] },
      ],
    }),
  },
  {
    key: 'energy', label: 'Energy (sections view)', v: view({
      title: 'Energy', icon: 'mdi:lightning-bolt', sections: [
        { title: 'Today', cards: [card({ kind: 'energy', energyType: 'energy-date-selection', gridCols: '12' }), card({ kind: 'energy', energyType: 'energy-distribution', gridCols: '12' })] },
        { title: 'This month', cards: [card({ kind: 'statistics-graph', title: 'Daily use', entities: 'sensor.house_energy', period: 'day', days: '30', statTypes: 'change', chartType: 'bar', gridCols: '12' })] },
      ],
    }),
  },
  {
    key: 'climate', label: 'Climate (masonry view)', v: view({
      title: 'Climate', type: 'masonry', icon: 'mdi:thermometer', sections: [
        { title: '', cards: [
          card({ kind: 'thermostat', entity: 'climate.living_room' }),
          card({ kind: 'history-graph', title: 'Temperatures', entities: 'sensor.lounge_temperature, sensor.bedroom_temperature, sensor.outside_temperature', hours: '24' }),
          card({ kind: 'grid', columns: '3', cards: [card({ kind: 'sensor', entity: 'sensor.lounge_humidity' }), card({ kind: 'sensor', entity: 'sensor.bedroom_humidity' }), card({ kind: 'sensor', entity: 'sensor.bathroom_humidity' })] }),
          card({ kind: 'conditional', conditions: [vis({ kind: 'numeric_state', entity: 'sensor.bathroom_humidity', above: '70' })], cards: [card({ kind: 'markdown', content: 'Bathroom humidity is **{{ states(\'sensor.bathroom_humidity\') }}%**. Open a window.' })] }),
        ] },
      ],
    }),
  },
  {
    key: 'phone', label: 'Phone and tablet (screen conditions)', v: view({
      title: 'Wall tablet', sections: [
        { title: 'Quick controls', cards: [
          card({ kind: 'button', entity: 'scene.movie_night', name: 'Movie night', showState: false, icon: 'mdi:movie-open' }),
          card({ kind: 'button', name: 'Energy', icon: 'mdi:lightning-bolt', tap: 'navigate', path: '/energy' }),
          card({ kind: 'media-control', entity: 'media_player.lounge', visibility: [vis({ kind: 'screen', media: '(min-width: 768px)' })] }),
          card({ kind: 'markdown', content: 'Good {{ \'morning\' if now().hour < 12 else \'afternoon\' if now().hour < 18 else \'evening\' }}.', visibility: [vis({ kind: 'screen', media: '(max-width: 767px)' })] }),
        ] },
      ],
    }),
  },
]
