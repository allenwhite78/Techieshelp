/**
 * Scripts and blueprints for the Home Assistant YAML Generator.
 * Keys checked against home-assistant.io (scripts integration, blueprint schema and selectors), release 2026.12.
 */
import {
  Raw, Tag, ac, actionsY, allActions, automationYaml, checks, conditionY, normalise, num, slug, toYaml, triggerY,
  type Action, type Automation, type Check, type M, type Y,
} from './HomeAssistant.logic'

// ---------- Selectors ----------

export type SelectorKind = 'entity' | 'target' | 'number' | 'text' | 'boolean' | 'select' | 'time' | 'duration' | 'action'
export type Selector = {
  kind: SelectorKind
  domain: string; deviceClass: string; multiple: boolean
  min: string; max: string; step: string; unit: string; slider: boolean
  options: string; multiline: boolean
}
export const SELECTOR_LABEL: Record<SelectorKind, string> = {
  entity: 'Entity', target: 'Target (entities, devices or areas)', number: 'Number', text: 'Text', boolean: 'On/off', select: 'Dropdown', time: 'Time', duration: 'Duration', action: 'Actions',
}
export const sel = (p: Partial<Selector>): Selector => ({
  kind: 'entity', domain: '', deviceClass: '', multiple: false, min: '0', max: '100', step: '1', unit: '', slider: true, options: '', multiline: false, ...p,
})
const lines = (s: string) => s.split(/\n|,/).map((x) => x.trim()).filter(Boolean)

export function selectorY(s0: Selector): M {
  const s = sel(s0)
  switch (s.kind) {
    case 'entity': {
      const f: M = { ...(s.domain.trim() ? { domain: s.domain.trim() } : {}), ...(s.deviceClass.trim() ? { device_class: s.deviceClass.trim() } : {}) }
      return { entity: { ...(Object.keys(f).length ? { filter: [f] } : {}), ...(s.multiple ? { multiple: true } : {}) } }
    }
    case 'target': return { target: s.domain.trim() ? { entity: [{ domain: s.domain.trim() }] } : {} }
    case 'number': return { number: { min: num(s.min || '0'), max: num(s.max || '100'), ...(s.step.trim() ? { step: num(s.step) } : {}), ...(s.unit.trim() ? { unit_of_measurement: s.unit.trim() } : {}), mode: s.slider ? 'slider' : 'box' } }
    case 'text': return { text: s.multiline ? { multiline: true } : {} }
    case 'select': return { select: { options: lines(s.options), ...(s.multiple ? { multiple: true } : {}) } }
    default: return { [s.kind]: {} }
  }
}
/** The default as YAML wants it: numbers as numbers, on/off as booleans, several entities as a list. */
export function defaultY(s: Selector, v: string): Y | undefined {
  const t = v.trim()
  if (!t) return undefined
  if (s.kind === 'number') return num(t)
  if (s.kind === 'boolean') return /^(true|on|yes)$/i.test(t)
  if (s.kind === 'entity' && s.multiple) return lines(t)
  if (s.kind === 'target') return { entity_id: lines(t).length > 1 ? lines(t) : t }
  if (s.kind === 'select' && s.multiple) return lines(t)
  return t
}

// ---------- Scripts ----------

export type ScriptField = { key: string; name: string; description: string; required: boolean; dflt: string; example: string; selector: Selector }
export type Script = { id: string; alias: string; description: string; icon: string; mode: Automation['mode']; max: string; fields: ScriptField[]; actions: Action[] }
export const fld = (p: Partial<ScriptField>): ScriptField => ({ key: '', name: '', description: '', required: false, dflt: '', example: '', ...p, selector: sel(p.selector ?? { kind: 'text' }) })

export function normaliseScript(s: Partial<Script>): Script {
  return {
    id: s.id ?? '', alias: s.alias ?? '', description: s.description ?? '', icon: s.icon ?? '', mode: s.mode ?? 'single', max: s.max ?? '',
    fields: (s.fields ?? []).map(fld), actions: normalise({ actions: s.actions ?? [] }).actions,
  }
}
export const scriptId = (s: Script) => s.id.trim() || slug(s.alias || 'new_script')

export function scriptYaml(s0: Script): string {
  const s = normaliseScript(s0)
  const body: M = { alias: s.alias || 'New script' }
  if (s.description) body.description = s.description
  if (s.icon.trim()) body.icon = s.icon.trim()
  body.mode = s.mode
  if ((s.mode === 'queued' || s.mode === 'parallel') && s.max.trim()) body.max = num(s.max)
  if (s.fields.length) {
    const f: M = {}
    for (const x of s.fields) {
      f[x.key.trim() || 'field'] = {
        ...(x.name ? { name: x.name } : {}), ...(x.description ? { description: x.description } : {}),
        ...(x.required ? { required: true } : {}), ...(x.example.trim() ? { example: x.example.trim() } : {}),
        default: defaultY(x.selector, x.dflt), selector: selectorY(x.selector),
      }
    }
    body.fields = f
  }
  body.sequence = actionsY(s.actions)
  return toYaml({ [scriptId(s)]: body })
}

/** Every string in the generated steps, for finding where a field or input is used. */
function strings(v: Y | undefined): string[] {
  if (v === undefined || v === null) return []
  if (typeof v === 'string') return [v]
  if (Array.isArray(v)) return v.flatMap(strings)
  if (v instanceof Raw) return v.lines
  if (v instanceof Tag) return []
  if (typeof v === 'object') return Object.values(v).flatMap(strings)
  return []
}
const KEY = /^[a-z][a-z0-9_]*$/

export function scriptChecks(s0: Script): Check[] {
  const s = normaliseScript(s0)
  const out: Check[] = []
  const id = scriptId(s)
  if (s.id.trim() && !/^[a-z0-9_]+$/.test(s.id.trim())) out.push({ level: 'warn', text: 'A script ID may use only lower-case letters, numbers and underscores.' })
  if (/^\d/.test(id)) out.push({ level: 'info', text: `The script will be script.${id}. IDs that start with a number are awkward to use in templates; start with a letter.` })
  const keys = s.fields.map((f) => f.key.trim())
  if (keys.some((k) => !k)) out.push({ level: 'warn', text: 'A field has no key. The key is the variable name you use in the actions, such as message.' })
  const badKeys = keys.filter((k) => k && !KEY.test(k))
  if (badKeys.length) out.push({ level: 'warn', text: `Field keys should be lower case with underscores, starting with a letter: ${badKeys.join(', ')}.` })
  const dup = keys.filter((k, i) => k && keys.indexOf(k) !== i)
  if (dup.length) out.push({ level: 'warn', text: `Two fields share the key ${[...new Set(dup)].join(', ')}.` })
  const text = actionsY(s.actions).flatMap(strings).join('\n')
  const unused = keys.filter((k) => k && !new RegExp(`\\b${k}\\b`).test(text.match(/\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}/g)?.join(' ') ?? ''))
  if (unused.length) out.push({ level: 'warn', text: `${unused.join(', ')} ${unused.length > 1 ? 'aren’t' : 'isn’t'} used in the actions. Use a field as a template, such as {{ ${unused[0]} }}.` })
  if (s.fields.some((f) => !f.required && f.key.trim() && new RegExp(`\\{\\{[^}]*\\b${f.key.trim()}\\b(?![^}]*default)[^}]*\\}\\}`).test(text))) out.push({ level: 'info', text: 'An optional field is used without a fallback. A field’s default only fills in the form in the UI, so a call that leaves the field out gets nothing: add | default(…) in the template, or make the field required.' })
  if (s.fields.some((f) => f.selector.kind === 'select' && !lines(f.selector.options).length)) out.push({ level: 'warn', text: 'A dropdown field has no options. Add them one per line.' })
  if (s.fields.some((f) => f.selector.kind === 'number' && Number(f.selector.min) >= Number(f.selector.max))) out.push({ level: 'warn', text: 'A number field’s minimum must be lower than its maximum.' })
  if (s.icon.trim() && !/^mdi:[a-z0-9-]+$/.test(s.icon.trim())) out.push({ level: 'warn', text: 'Icons are written as mdi:name, such as mdi:bullhorn.' })
  // The action checks from the automation builder, minus the ones about triggers and the name.
  const skip = /^(A trigger has|Give the automation|A time pattern|“Triggered by”|A “Triggered by”)|is both a trigger/
  const inner = checks({ alias: s.alias || 'x', description: '', mode: s.mode, max: s.max, triggers: [], conditions: [], actions: s.actions })
    .filter((c) => c.level !== 'ok' && !skip.test(c.text))
    .map((c) => ({ ...c, text: c.text.replace(/new triggers are ignored/, 'new calls are ignored').replace(/the automation/g, 'the script').replace(/every new trigger/g, 'every new call') }))
  out.push(...inner)
  if (!s.alias) out.push({ level: 'info', text: 'Give the script a name you’ll recognise in the logbook and the UI.' })
  if (!out.some((o) => o.level === 'warn')) out.push({ level: 'ok', text: `Valid structure. Paste it into scripts.yaml (or the script editor’s YAML mode) and run it as script.${id}, passing the fields as data.` })
  return out
}

export function scriptSummary(s0: Script): string {
  const s = normaliseScript(s0)
  const f = s.fields.map((x) => x.key.trim()).filter(Boolean)
  return `script.${scriptId(s)} runs ${s.actions.length} step${s.actions.length === 1 ? '' : 's'}${f.length ? `, taking ${f.join(', ')}` : ''}.`
}

export type ScriptExample = { key: string; label: string; s: Script }
export const SCRIPT_EXAMPLES: ScriptExample[] = [
  {
    key: 'announce', label: 'Announce on all speakers', s: {
      id: 'announce', alias: 'Announce on all speakers', description: 'Says a message on the chosen speakers at a set volume.', icon: 'mdi:bullhorn', mode: 'queued', max: '5',
      fields: [
        fld({ key: 'message', name: 'Message', description: 'What to say', required: true, example: 'Dinner is ready', selector: sel({ kind: 'text' }) }),
        fld({ key: 'speakers', name: 'Speakers', description: 'Where to say it', required: true, dflt: 'media_player.kitchen, media_player.lounge', selector: sel({ kind: 'entity', domain: 'media_player', multiple: true }) }),
        fld({ key: 'volume', name: 'Volume', description: 'From 0 to 1', dflt: '0.4', selector: sel({ kind: 'number', min: '0', max: '1', step: '0.05' }) }),
      ],
      actions: [
        ac({ kind: 'volume', entity: '{{ speakers }}', value: '{{ volume | default(0.4) }}' }),
        ac({ kind: 'tts', entity: '{{ speakers }}', engine: 'tts.home_assistant_cloud', message: '{{ message }}' }),
      ],
    },
  },
  {
    key: 'bedtime', label: 'Bedtime: lights off, doors locked', s: {
      id: 'bedtime', alias: 'Bedtime', description: 'Turns off the downstairs lights and locks the doors.', icon: 'mdi:weather-night', mode: 'single', max: '',
      fields: [],
      actions: [
        ac({ kind: 'off', entity: 'light.lounge, light.kitchen, light.hallway' }),
        ac({ kind: 'lock', entity: 'lock.front_door, lock.back_door' }),
        ac({ kind: 'climate', entity: 'climate.living_room', temp: '17' }),
      ],
    },
  },
  {
    key: 'notify', label: 'Send a phone notification', s: {
      id: 'notify_phone', alias: 'Notify my phone', description: 'One place to change how alerts reach you; other automations call it with a message.', icon: 'mdi:cellphone-message', mode: 'queued', max: '10',
      fields: [
        fld({ key: 'message', name: 'Message', required: true, example: 'The back door is open', selector: sel({ kind: 'text' }) }),
        fld({ key: 'title', name: 'Title', dflt: 'Home', selector: sel({ kind: 'text' }) }),
      ],
      actions: [ac({ kind: 'notify', target: 'mobile_app_alex_phone', title: "{{ title | default('Home') }}", message: '{{ message }}' })],
    },
  },
]
export const EMPTY_SCRIPT: Script = { id: '', alias: '', description: '', icon: '', mode: 'single', max: '', fields: [], actions: [ac({})] }

// ---------- Blueprints ----------

/** An input replaces every place the automation uses one exact value (an entity, a number, a time). */
export type BpInput = { key: string; name: string; description: string; value: string; dflt: boolean; selector: Selector }
export type BpMeta = { name: string; description: string; author: string; minVersion: string; sourceUrl: string }
export const inp = (p: Partial<BpInput>): BpInput => ({ key: '', name: '', description: '', value: '', dflt: true, ...p, selector: sel(p.selector ?? {}) })
export const EMPTY_META: BpMeta = { name: '', description: '', author: '', minVersion: '', sourceUrl: '' }

/** Swap matching values for !input tags. Lists keep their other items; a list that becomes just the input collapses to it. */
function substitute(v: Y | undefined, map: Map<string, string>, used: Set<string>): Y | undefined {
  if (v === undefined) return undefined
  if (typeof v === 'string' || typeof v === 'number') {
    const k = map.get(String(v))
    if (k) { used.add(k); return new Tag(`!input ${k}`) }
    return v
  }
  if (Array.isArray(v)) return v.map((x) => substitute(x, map, used) as Y)
  if (v && typeof v === 'object' && !(v instanceof Tag) && !(v instanceof Raw)) {
    const o: M = {}
    for (const [k, x] of Object.entries(v as M)) o[k] = substitute(x, map, used)
    return o
  }
  return v
}

/** The automation's steps, as written, before any inputs are swapped in. */
function body(a: Automation): M {
  return { triggers: a.triggers.map(triggerY), conditions: a.conditions.map(conditionY), actions: actionsY(a.actions) }
}

export function blueprintParts(a0: Automation, inputs: BpInput[]) {
  const a = normalise(a0)
  const map = new Map(inputs.filter((i) => i.key.trim() && i.value.trim()).map((i) => [i.value.trim(), i.key.trim()]))
  const used = new Set<string>()
  const b = substitute(body(a), map, used) as M
  // Values inside templates can't take !input; they need a variable first.
  const tplText = strings(body(a)).filter((s) => /\{\{|\{%/.test(s)).join('\n')
  const inTemplates = inputs.filter((i) => i.value.trim() && tplText.includes(i.value.trim()))
  return { a, b, used, inTemplates }
}

export function blueprintYaml(a0: Automation, inputs: BpInput[], meta: BpMeta): string {
  const { a, b } = blueprintParts(a0, inputs)
  const inp: M = {}
  for (const i of inputs) {
    const k = i.key.trim() || 'input'
    inp[k] = {
      name: i.name || k, ...(i.description ? { description: i.description } : {}),
      ...(i.dflt && i.value.trim() ? { default: defaultY(i.selector, i.value) } : {}), selector: selectorY(i.selector),
    }
  }
  const bp: M = {
    name: meta.name || a.alias || 'New blueprint', ...(meta.description || a.description ? { description: meta.description || a.description } : {}), domain: 'automation',
    ...(meta.author.trim() ? { author: meta.author.trim() } : {}),
    ...(meta.minVersion.trim() ? { homeassistant: { min_version: meta.minVersion.trim() } } : {}),
    ...(meta.sourceUrl.trim() ? { source_url: meta.sourceUrl.trim() } : {}),
    input: inp,
  }
  const doc: M = { blueprint: bp, ...b, mode: a.mode }
  if ((a.mode === 'queued' || a.mode === 'parallel') && a.max.trim()) doc.max = num(a.max)
  return toYaml(doc)
}

/** Suggest inputs from the entities the automation uses, so the user starts with something sensible. */
export function suggestInputs(a0: Automation): BpInput[] {
  const a = normalise(a0)
  const ents = [...new Set([
    ...a.triggers.filter((t) => ['state', 'numeric', 'zone', 'calendar'].includes(t.kind)).map((t) => t.entity.trim()),
    ...allActions(a.actions).filter((x) => x.entity.trim() && !x.entity.includes('{{')).map((x) => x.entity.trim()),
  ])].filter((e) => /^[a-z_]+\.[a-z0-9_]+$/.test(e))
  return ents.slice(0, 6).map((e) => {
    const d = e.split('.')[0]!
    const obj = e.split('.')[1]!.replace(/_/g, ' ')
    return inp({ key: slug(`${d === 'binary_sensor' ? 'sensor' : d}_${obj}`).slice(0, 40), name: obj.charAt(0).toUpperCase() + obj.slice(1), value: e, dflt: false, selector: sel({ kind: 'entity', domain: d }) })
  })
}

export function blueprintChecks(a0: Automation, inputs: BpInput[], meta: BpMeta): Check[] {
  const out: Check[] = []
  const { used, inTemplates } = blueprintParts(a0, inputs)
  const keys = inputs.map((i) => i.key.trim())
  if (!inputs.length) out.push({ level: 'warn', text: 'A blueprint needs at least one input, or it’s just an automation. Add one, or use “Suggest inputs”.' })
  if (keys.some((k) => !k)) out.push({ level: 'warn', text: 'An input has no key. The key is what !input refers to.' })
  const bad = keys.filter((k) => k && !KEY.test(k))
  if (bad.length) out.push({ level: 'warn', text: `Input keys should be lower case with underscores, starting with a letter: ${bad.join(', ')}.` })
  const dup = keys.filter((k, i) => k && keys.indexOf(k) !== i)
  if (dup.length) out.push({ level: 'warn', text: `Two inputs share the key ${[...new Set(dup)].join(', ')}.` })
  const vals = inputs.map((i) => i.value.trim()).filter(Boolean)
  if (vals.some((v, i) => vals.indexOf(v) !== i)) out.push({ level: 'warn', text: 'Two inputs replace the same value, so only the first is used.' })
  const notUsed = inputs.filter((i) => i.key.trim() && !used.has(i.key.trim()))
  if (notUsed.length) out.push({ level: 'warn', text: `${notUsed.map((i) => i.key || i.name).join(', ')} ${notUsed.length > 1 ? 'aren’t' : 'isn’t'} used: no trigger, condition or action has exactly “${notUsed[0]!.value || '(empty)'}”. Copy the value from the automation.` })
  if (inTemplates.length) out.push({ level: 'info', text: `${inTemplates.map((i) => i.key).join(', ')} also appears inside a template, where !input doesn’t work. Add a variable (${inTemplates[0]!.key}: !input ${inTemplates[0]!.key}) under variables and use {{ ${inTemplates[0]!.key} }} in the template.` })
  if (inputs.some((i) => i.selector.kind === 'entity' && i.selector.multiple && i.value.trim() && !i.value.includes(','))) out.push({ level: 'info', text: 'A multiple-entity input gives a list. Check that every place it replaces accepts a list of entities.' })
  if (inputs.some((i) => i.selector.kind === 'select' && !lines(i.selector.options).length)) out.push({ level: 'warn', text: 'A dropdown input has no options.' })
  if (meta.sourceUrl.trim() && !/^https:\/\//.test(meta.sourceUrl.trim())) out.push({ level: 'warn', text: 'The source URL should be an https:// link to the raw YAML (a GitHub file or gist) so others can import and update it.' })
  if (meta.minVersion.trim() && !/^\d{4}\.\d{1,2}\.\d+$/.test(meta.minVersion.trim())) out.push({ level: 'warn', text: 'The minimum version is written as YYYY.M.patch, such as 2024.10.0.' })
  if (!meta.name.trim()) out.push({ level: 'info', text: 'Give the blueprint a name: it’s what people see when they pick it.' })
  if (!out.some((o) => o.level === 'warn')) out.push({ level: 'ok', text: 'Every input is defined and used.' })
  return out
}

export const blueprintPath = (meta: BpMeta, a: Automation) =>
  `config/blueprints/automation/${slug(meta.author || 'my_blueprints')}/${slug(meta.name || a.alias || 'blueprint')}.yaml`

export { automationYaml }

const VALUE_KEYS = new Set(['entity_id', 'to', 'from', 'above', 'below', 'at', 'brightness_pct', 'temperature', 'minutes', 'seconds', 'hours', 'zone', 'offset', 'message', 'title', 'position', 'volume_level', 'option', 'value', 'media_player_entity_id'])
/** Values in the automation that could become inputs, for the picker. */
export function candidateValues(a0: Automation): string[] {
  const out = new Set<string>()
  const walk = (v: Y | undefined, key = '') => {
    if (v === undefined || v === null || v instanceof Tag || v instanceof Raw) return
    if (typeof v === 'string' || typeof v === 'number') { if (VALUE_KEYS.has(key) && !String(v).includes('{{')) out.add(String(v)); return }
    if (Array.isArray(v)) { v.forEach((x) => walk(x, key)); return }
    if (typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k)
  }
  walk(body(normalise(a0)))
  return [...out]
}
