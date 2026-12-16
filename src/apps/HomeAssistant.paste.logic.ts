/**
 * "Check or upgrade my YAML" for the Home Assistant YAML Generator: parse pasted YAML in the browser,
 * upgrade the pre-2024.10 automation and script syntax (keeping comments), move legacy template
 * sensors to the template: format, and lint against the same rules as the builders. Nothing is sent anywhere.
 */
import { isMap, isScalar, isSeq, parseDocument, YAMLMap, YAMLSeq, type Document, type Node, type Pair, type Scalar } from 'yaml'
import type { Check } from './HomeAssistant.logic'

/** Home Assistant's own tags, kept as written. */
const HA_TAGS = ['!secret', '!input', '!include', '!include_dir_list', '!include_dir_named', '!include_dir_merge_list', '!include_dir_merge_named', '!env_var'].map((tag) => ({
  tag, resolve: (v: string) => v, identify: () => false,
}))
export const parseHa = (src: string) => parseDocument(src, { customTags: HA_TAGS, keepSourceTokens: true, uniqueKeys: true })

const TRIGGERS = new Set(['state', 'numeric_state', 'time', 'time_pattern', 'sun', 'zone', 'geo_location', 'homeassistant', 'event', 'mqtt', 'template', 'webhook', 'tag', 'calendar', 'device', 'conversation', 'persistent_notification'])
const CONDITIONS = new Set(['and', 'or', 'not', 'state', 'numeric_state', 'template', 'time', 'trigger', 'sun', 'zone', 'device'])
/** Keys that make a list item an action, other than action: itself. */
const ACTION_KEYS = ['action', 'service', 'choose', 'if', 'repeat', 'delay', 'wait_template', 'wait_for_trigger', 'parallel', 'sequence', 'variables', 'stop', 'event', 'scene', 'condition', 'set_conversation_response', 'device_id']
const ENTITY = /^[a-z_]+\.[a-z0-9_]+$/

type Change = { path: string; from: string; to: string }
export type PasteResult = {
  ok: boolean
  kind: string
  errors: { text: string; line?: number }[]
  changes: Change[]
  upgraded: string
  checks: Check[]
  entities: string[]
}

const keyOf = (p: Pair) => (isScalar(p.key) ? String(p.key.value) : '')
function renameKey(m: YAMLMap, from: string, to: string, path: string, changes: Change[]) {
  const p = m.items.find((x) => keyOf(x as Pair) === from) as Pair | undefined
  if (!p || m.items.some((x) => keyOf(x as Pair) === to)) return
  ;(p.key as Scalar).value = to
  changes.push({ path, from, to })
}
const asList = (n: unknown): unknown[] => (isSeq(n) ? n.items : n ? [n] : [])

/** Walk a list of actions, upgrading service → action, data_template → data, and nested blocks. */
function upgradeActions(n: unknown, path: string, ch: Change[]) {
  for (const [i, it] of asList(n).entries()) {
    if (!isMap(it)) continue
    const p = `${path}[${i}]`
    renameKey(it, 'service', 'action', p, ch)
    renameKey(it, 'service_template', 'action', p, ch)
    renameKey(it, 'data_template', 'data', p, ch)
    for (const k of ['sequence', 'then', 'else', 'default', 'parallel']) upgradeActions(it.get(k), `${p}.${k}`, ch)
    const rep = it.get('repeat')
    if (isMap(rep)) upgradeActions(rep.get('sequence'), `${p}.repeat.sequence`, ch)
    const choose = it.get('choose')
    for (const [j, opt] of asList(choose).entries()) if (isMap(opt)) { upgradeConditions(opt.get('conditions'), `${p}.choose[${j}].conditions`, ch); upgradeActions(opt.get('sequence'), `${p}.choose[${j}].sequence`, ch) }
    if (it.has('if')) upgradeConditions(it.get('if'), `${p}.if`, ch)
    const wft = it.get('wait_for_trigger')
    if (wft) upgradeTriggers(wft, `${p}.wait_for_trigger`, ch)
  }
}
function upgradeTriggers(n: unknown, path: string, ch: Change[]) {
  for (const [i, it] of asList(n).entries()) if (isMap(it)) renameKey(it, 'platform', 'trigger', `${path}[${i}]`, ch)
}
function upgradeConditions(n: unknown, path: string, ch: Change[]) {
  for (const [i, it] of asList(n).entries()) if (isMap(it)) for (const k of ['conditions']) upgradeConditions(it.get(k), `${path}[${i}].${k}`, ch)
}
/** An automation or a trigger-based template block. */
function upgradeAutomationLike(m: YAMLMap, path: string, ch: Change[]) {
  renameKey(m, 'trigger', 'triggers', path, ch)
  renameKey(m, 'condition', 'conditions', path, ch)
  const act = m.get('action')
  if (act !== undefined && !isScalar(act)) renameKey(m, 'action', 'actions', path, ch)
  upgradeTriggers(m.get('triggers'), `${path}.triggers`, ch)
  upgradeConditions(m.get('conditions'), `${path}.conditions`, ch)
  upgradeActions(m.get('actions'), `${path}.actions`, ch)
}

/** Legacy `- platform: template` sensors and binary sensors become a template: block. */
function convertLegacyTemplates(doc: Document, ch: Change[]): number {
  const root = doc.contents
  if (!isMap(root)) return 0
  let moved = 0
  const block = new YAMLMap()
  for (const domain of ['sensor', 'binary_sensor'] as const) {
    const list = root.get(domain)
    if (!isSeq(list)) continue
    const keep = new YAMLSeq()
    const out = new YAMLSeq()
    for (const it of list.items) {
      if (!(isMap(it) && it.get('platform') === 'template' && isMap(it.get('sensors')))) { keep.items.push(it); continue }
      for (const sp of (it.get('sensors') as YAMLMap).items) {
        const id = keyOf(sp as Pair)
        const s = (sp as Pair).value
        if (!isMap(s)) continue
        const e = new YAMLMap()
        const v = (k: string) => s.get(k, true) as Node | undefined
        e.set('name', v('friendly_name') ?? id)
        e.set('unique_id', v('unique_id') ?? id)
        if (v('value_template')) e.set('state', v('value_template'))
        for (const [from, to] of [['unit_of_measurement', 'unit_of_measurement'], ['device_class', 'device_class'], ['state_class', 'state_class'], ['icon_template', 'icon'], ['entity_picture_template', 'picture'], ['availability_template', 'availability'], ['attribute_templates', 'attributes'], ['delay_on', 'delay_on'], ['delay_off', 'delay_off']] as const) {
          const x = v(from)
          if (x !== undefined) e.set(to, x)
        }
        out.items.push(e)
        moved++
        ch.push({ path: `${domain}.${id}`, from: 'platform: template', to: `template: ${domain}` })
      }
    }
    if (out.items.length) block.set(domain, out)
    if (keep.items.length) root.set(domain, keep)
    else root.delete(domain)
  }
  if (moved) {
    const existing = root.get('template')
    if (isSeq(existing)) existing.items.push(block)
    else { const seq = new YAMLSeq(); seq.items.push(block); root.set('template', seq) }
  }
  return moved
}

/** What the paste looks like, so the right upgrades and checks run. */
function kindOf(root: unknown): string {
  if (isSeq(root)) {
    const first = root.items[0]
    if (isMap(first) && (first.has('trigger') || first.has('triggers'))) return 'automations'
    if (isMap(first) && first.has('type')) return 'cards'
    return 'list'
  }
  if (!isMap(root)) return 'unknown'
  if (root.has('blueprint')) return 'blueprint'
  if (root.has('trigger') || root.has('triggers')) return 'automation'
  if (root.has('views')) return 'dashboard'
  if (root.has('type') && root.has('cards')) return 'card'
  if (root.has('type')) return 'card'
  if (root.has('sequence')) return 'script'
  const vals = root.items.map((p) => (p as Pair).value)
  if (vals.length && vals.every((v) => isMap(v) && v.has('sequence'))) return 'scripts'
  if (root.has('automation') || root.has('script') || root.has('template') || root.has('sensor') || root.has('homeassistant') || root.has('input_boolean')) return 'configuration'
  return 'unknown'
}

function allStrings(n: unknown, out: string[] = [], key = '', keys: string[] = []): string[] {
  if (isScalar(n)) { if (typeof n.value === 'string') { out.push(n.value); keys.push(key) } }
  else if (isMap(n)) for (const p of n.items) allStrings((p as Pair).value, out, keyOf(p as Pair), keys)
  else if (isSeq(n)) for (const x of n.items) allStrings(x, out, key, keys)
  return out
}
/** Every value under an entity_id-like key. */
function entityValues(n: unknown, out: string[] = []): string[] {
  if (isMap(n)) for (const p of n.items) {
    const k = keyOf(p as Pair), v = (p as Pair).value
    if (['entity_id', 'entity', 'entities', 'entity_ids'].includes(k)) {
      for (const x of isSeq(v) ? v.items : [v]) {
        if (isScalar(x) && typeof x.value === 'string' && !x.tag) out.push(...x.value.split(',').map((s) => s.trim()))
        else if (isMap(x) && isScalar(x.get('entity', true))) out.push(String(x.get('entity')))
      }
    } else entityValues(v, out)
  }
  else if (isSeq(n)) for (const x of n.items) entityValues(x, out)
  return out.filter(Boolean)
}

/** Every trigger, condition and action map in an automation-like structure. */
function walkAutomation(m: YAMLMap, f: { t: (x: YAMLMap) => void; c: (x: YAMLMap) => void; a: (x: YAMLMap) => void }) {
  const acts = (n: unknown) => {
    for (const it of asList(n)) {
      if (!isMap(it)) continue
      f.a(it)
      for (const k of ['sequence', 'then', 'else', 'default', 'parallel']) acts(it.get(k))
      const rep = it.get('repeat'); if (isMap(rep)) { acts(rep.get('sequence')); conds(rep.get('while')); conds(rep.get('until')) }
      for (const opt of asList(it.get('choose'))) if (isMap(opt)) { conds(opt.get('conditions')); acts(opt.get('sequence')) }
      if (it.has('if')) conds(it.get('if'))
      for (const t of asList(it.get('wait_for_trigger'))) if (isMap(t)) f.t(t)
    }
  }
  const conds = (n: unknown) => {
    for (const it of asList(n)) {
      if (isScalar(it)) continue // a template shorthand
      if (!isMap(it)) continue
      f.c(it)
      conds(it.get('conditions'))
    }
  }
  for (const t of asList(m.get('triggers') ?? m.get('trigger'))) if (isMap(t)) f.t(t)
  conds(m.get('conditions') ?? m.get('condition'))
  acts(m.get('actions') ?? m.get('action') ?? m.get('sequence'))
}

function lint(doc: Document, kind: string, known: Set<string>): Check[] {
  const out: Check[] = []
  const w = (text: string) => out.push({ level: 'warn', text })
  const i = (text: string) => out.push({ level: 'info', text })
  const root = doc.contents
  const units: YAMLMap[] = []
  if (kind === 'automation' || kind === 'script' || kind === 'blueprint') { if (isMap(root)) units.push(root) }
  else if (kind === 'automations') for (const x of (root as YAMLSeq).items) { if (isMap(x)) units.push(x) }
  else if (kind === 'scripts' && isMap(root)) for (const p of root.items) { const v = (p as Pair).value; if (isMap(v)) units.push(v) }
  const unknownT = new Set<string>(), unknownC = new Set<string>(), sensorActs = new Set<string>(), doubleNotify = new Set<string>(), badAt = new Set<string>()
  let noAction = 0, deprecated = 0
  for (const u of units) {
    if (u.has('trigger') || u.has('condition') || (u.has('action') && !isScalar(u.get('action'))) ) deprecated++
    if (['parallel', 'queued'].includes(String(u.get('mode'))) && !u.has('max')) i(`${u.get('alias') ?? 'An automation'} uses mode ${u.get('mode')} without max; Home Assistant allows 10 runs at once by default.`)
    walkAutomation(u, {
      t: (t) => {
        const k = String(t.get('trigger') ?? t.get('platform') ?? '')
        if (t.has('platform')) deprecated++
        if (k && !TRIGGERS.has(k) && !k.includes('.')) unknownT.add(k)
        if (k === 'time') for (const a of asList(t.get('at', true))) { const s = isScalar(a) ? String(a.value) : ''; if (s && !/^\d{1,2}:\d{2}(:\d{2})?$/.test(s) && !ENTITY.test(s) && !(isScalar(a) && a.tag)) badAt.add(s) }
      },
      c: (c) => { const k = String(c.get('condition') ?? ''); if (k && !CONDITIONS.has(k) && !k.includes('.')) unknownC.add(k) },
      a: (a) => {
        if (a.has('service') || a.has('data_template') || a.has('service_template')) deprecated++
        if (!ACTION_KEYS.some((k) => a.has(k))) noAction++
        const s = String(a.get('action') ?? a.get('service') ?? '')
        if (/^(sensor|binary_sensor)\./.test(s)) sensorActs.add(s)
        if (/^notify\.notify\./.test(s)) doubleNotify.add(s)
        if ((a.has('wait_template') || a.has('wait_for_trigger')) && !a.has('timeout')) { i('A wait has no timeout, so the run can wait forever. Add a timeout, and continue_on_timeout if the rest should still run.') }
      },
    })
  }
  if (deprecated) i('This uses the older syntax (trigger, condition and action lists, platform:, service:, data_template:). It still works; the upgraded version is below.')
  if (unknownT.size) w(`Unknown trigger type${unknownT.size > 1 ? 's' : ''}: ${[...unknownT].join(', ')}.`)
  if (unknownC.size) w(`Unknown condition type${unknownC.size > 1 ? 's' : ''}: ${[...unknownC].join(', ')}.`)
  if (noAction) w(`${noAction} action${noAction === 1 ? ' has' : 's have'} no action: key (or choose, if, delay…), so Home Assistant can’t tell what to do.`)
  if (sensorActs.size) w(`Sensors can’t be controlled: ${[...sensorActs].join(', ')}.`)
  if (doubleNotify.size) w(`“notify.” is written twice: ${[...doubleNotify].join(', ')}. Use notify.mobile_app_… or notify.<group>.`)
  if (badAt.size) w(`Time triggers take HH:MM or HH:MM:SS (or an input_datetime): ${[...badAt].join(', ')}.`)
  // Templates, anywhere in the paste.
  const strs = allStrings(root).filter((s) => /\{\{|\{%/.test(s)).join('\n')
  if (/states\(\s*'[^']+'\s*\)\s*\|\s*(float|int)(?!\s*\()/.test(strs)) w('A state is turned into a number without a default. Use | float(0) or | int(0), or an availability template.')
  if (/states\.[a-z_]+\.[a-z0-9_]+\.state\b/.test(strs)) w('Use states(\'sensor.x\') rather than states.sensor.x.state: the second errors if the entity doesn’t exist yet.')
  if (/[-+*/]\s*\d+(\.\d+)?\s*\|\s*(round|int|float)/.test(strs)) w('A filter is applied to a number in a sum, such as / 2 | round(1). Filters bind tighter than maths: wrap the sum in brackets first.')
  // YAML 1.1: Home Assistant reads an unquoted on/off/yes/no as true or false.
  const bare = new Set<string>()
  const walkBare = (n: unknown, key = '') => {
    if (isScalar(n)) { if (n.type === 'PLAIN' && typeof n.value === 'string' && /^(on|off|yes|no)$/i.test(n.value)) bare.add(`${key}: ${n.value}`) }
    else if (isMap(n)) for (const p of n.items) walkBare((p as Pair).value, keyOf(p as Pair))
    else if (isSeq(n)) for (const x of n.items) walkBare(x, key)
  }
  walkBare(root)
  if (bare.size) w(`Home Assistant reads an unquoted ${[...bare].slice(0, 3).join(', ')} as true or false, not the text. Put it in quotes: "on".`)
  // Legacy template platform.
  if (isMap(root)) for (const d of ['sensor', 'binary_sensor', 'switch', 'light', 'cover', 'fan', 'lock', 'vacuum', 'weather', 'alarm_control_panel']) {
    const l = root.get(d)
    if (isSeq(l) && l.items.some((x) => isMap(x) && x.get('platform') === 'template')) w(`${d}: uses the legacy platform: template format, which Home Assistant no longer supports. ${['sensor', 'binary_sensor'].includes(d) ? 'The upgraded version moves it to template:.' : 'Move it to template: by hand (the Template tab builds the new format).'}`)
  }
  // Entities.
  const ents = [...new Set(entityValues(root))].filter((e) => !/\{\{|!input|^all$|^none$/.test(e))
  const bad = ents.filter((e) => !ENTITY.test(e))
  if (bad.length) w(`Not entity IDs (domain.object_id): ${bad.slice(0, 8).join(', ')}${bad.length > 8 ? '…' : ''}.`)
  if (known.size) {
    const missing = ents.filter((e) => ENTITY.test(e) && !known.has(e))
    if (missing.length) w(`Not in your entity list: ${missing.slice(0, 10).join(', ')}${missing.length > 10 ? ` and ${missing.length - 10} more` : ''}. A typo, or an entity that was renamed?`)
  }
  return out
}

export function checkPaste(src: string, knownList: string[] = []): PasteResult {
  const empty: PasteResult = { ok: false, kind: 'unknown', errors: [], changes: [], upgraded: '', checks: [], entities: [] }
  if (!src.trim()) return empty
  const errors: PasteResult['errors'] = []
  const doc = parseHa(src)
  for (const e of doc.errors) {
    const msg = e.message.split('\n')[0]!.replace(/ at line \d+, column \d+:?$/, '')
    errors.push({ text: e.code === 'DUPLICATE_KEY' ? 'The same key appears twice in one block; Home Assistant would only keep the last one.' : /Tabs/.test(msg) ? 'Tabs are used for indentation; YAML needs spaces.' : msg, line: e.linePos?.[0]?.line })
  }
  if (doc.errors.length) return { ...empty, errors, kind: 'unknown' }
  const kind = kindOf(doc.contents)
  const known = new Set(knownList)
  const checks = lint(doc, kind, known)
  // Upgrade on a copy so the checks above describe what was pasted.
  const up = parseHa(src)
  const changes: Change[] = []
  const root = up.contents
  if (kind === 'automation' || kind === 'blueprint') { if (isMap(root)) upgradeAutomationLike(root, kind, changes) }
  else if (kind === 'automations' && isSeq(root)) root.items.forEach((x, k) => { if (isMap(x)) upgradeAutomationLike(x, `[${k}]`, changes) })
  else if (kind === 'script' && isMap(root)) upgradeActions(root.get('sequence'), 'sequence', changes)
  else if (kind === 'scripts' && isMap(root)) for (const p of root.items) { const v = (p as Pair).value; if (isMap(v)) upgradeActions(v.get('sequence'), `${keyOf(p as Pair)}.sequence`, changes) }
  else if (kind === 'configuration' && isMap(root)) {
    for (const [k, v] of [['automation', root.get('automation')]] as const) if (isSeq(v)) v.items.forEach((x, j) => { if (isMap(x)) upgradeAutomationLike(x, `${k}[${j}]`, changes) })
    const sc = root.get('script')
    if (isMap(sc)) for (const p of sc.items) { const v = (p as Pair).value; if (isMap(v)) upgradeActions(v.get('sequence'), `script.${keyOf(p as Pair)}.sequence`, changes) }
    const tp = root.get('template')
    if (isSeq(tp)) tp.items.forEach((x, j) => { if (isMap(x)) upgradeAutomationLike(x, `template[${j}]`, changes) })
    convertLegacyTemplates(up, changes)
  }
  if (changes.some((c) => c.from === 'platform: template')) checks.push({ level: 'info', text: 'Moved template sensors get their entity IDs from their names. If an ID changes, rename it back in Settings → Entities, which keeps history.' })
  if (!checks.some((c) => c.level === 'warn')) checks.push({ level: 'ok', text: `Parsed as ${KIND_LABEL[kind] ?? kind}${changes.length ? `; ${changes.length} change${changes.length === 1 ? '' : 's'} in the upgraded version` : ''}. No problems found.` })
  const entities = [...new Set(entityValues(doc.contents))].filter((e) => ENTITY.test(e))
  return { ok: true, kind, errors, changes, upgraded: changes.length ? up.toString({ lineWidth: 0 }) : '', checks, entities }
}

export const KIND_LABEL: Record<string, string> = {
  automation: 'one automation', automations: 'a list of automations (automations.yaml)', script: 'one script', scripts: 'scripts (scripts.yaml)', blueprint: 'a blueprint',
  dashboard: 'a dashboard', card: 'a dashboard card', cards: 'a list of cards', configuration: 'configuration.yaml or a package', list: 'a list', unknown: 'YAML Home Assistant may not recognise',
}

/** Entity IDs from anything pasted: the States table, a list, or YAML. */
export function parseEntityList(s: string): string[] {
  return [...new Set((s.match(/\b[a-z_]+\.[a-z0-9_]+\b/g) ?? []).filter((e) => !/^(www|http|https)\./.test(e) && !/\.(com|org|net|io|uk|yaml|json|py)$/.test(e)))].sort()
}

/** Entities a builder output uses that aren't in the pasted list. */
export function unknownIn(yaml: string, known: string[]): string[] {
  if (!known.length) return []
  const k = new Set(known)
  const doc = parseHa(yaml)
  return [...new Set(entityValues(doc.contents))].filter((e) => ENTITY.test(e) && !k.has(e))
}
