import { ACTION_LABEL, CONDITION_OPTIONS, TRIGGER_OPTIONS, ac, actionY, co, conditionY, tr, triggerY, type ActionKind } from './HomeAssistant.logic'

/**
 * The tool page's reference list (smart home handoff §1.10): every trigger, condition and action the form builds,
 * with the YAML it writes. The keys come from the generator itself, so the list can't drift from the tool.
 */
export type RefRow = { label: string; key: string; note?: string }

/** Kinds whose YAML depends on a choice in the form: every form they can take. */
const TRIGGER_KEYS: Partial<Record<string, string>> = {
  sun: 'trigger: sun.sunrise / trigger: sun.sunset',
  zone: 'trigger: zone.entered / trigger: zone.left',
}
const TRIGGER_NOTES: Partial<Record<string, string>> = { elevation: 'on sun.sun, attribute: elevation' }
const CONDITION_KEYS: Partial<Record<string, string>> = { sun: 'condition: sun.is_up / condition: sun.is_set / condition: sun' }
const CONDITION_NOTES: Partial<Record<string, string>> = { sun: 'the last with before: sunrise or after: sunset' }
const ACTION_KEYS: Partial<Record<string, string>> = {
  on: 'action: <domain>.turn_on', off: 'action: <domain>.turn_off', toggle: 'action: <domain>.toggle',
  notify: 'action: notify.<target>', actionable: 'action: notify.<target>', script: 'action: script.<script_id>',
}
const ACTION_NOTES: Partial<Record<string, string>> = {
  on: 'light, switch, fan and other entities', actionable: 'then wait_for_trigger: for the tap on the phone',
}

/** The YAML a kind writes: `trigger: state`, `condition: time`, `action: light.turn_on`, or a block key such as `delay:`. */
function keyOf(m: Record<string, unknown>, field: 'trigger' | 'condition' | 'action'): string {
  if (typeof m[field] === 'string') return `${field}: ${m[field] as string}`
  const k = Object.keys(m).find((x) => x !== 'alias' && x !== 'enabled' && x !== 'continue_on_error')
  return k ? `${k}:` : ''
}

export function triggerRows(): RefRow[] {
  return TRIGGER_OPTIONS.map(([kind, label]) => ({ label, key: TRIGGER_KEYS[kind] ?? keyOf(triggerY(tr({ kind })) as Record<string, unknown>, 'trigger'), note: TRIGGER_NOTES[kind] }))
}

export function conditionRows(): RefRow[] {
  return CONDITION_OPTIONS.map(([kind, label]) => ({ label, key: CONDITION_KEYS[kind] ?? keyOf(conditionY(co({ kind })) as Record<string, unknown>, 'condition'), note: CONDITION_NOTES[kind] }))
}

/** "Other action" writes whatever action you type, so it's described rather than given a key. */
export function actionRows(): RefRow[] {
  return (Object.entries(ACTION_LABEL) as [ActionKind, string][])
    .filter(([kind]) => kind !== 'custom')
    .map(([kind, label]) => {
      const steps = actionY(ac({ kind })) as Record<string, unknown>[]
      const step = steps.find((m) => typeof m.action === 'string') ?? steps[0]!
      return { label, key: ACTION_KEYS[kind] ?? keyOf(step, 'action'), note: ACTION_NOTES[kind] }
    })
}

/** Markdown for the page's Markdown twin. */
export function referenceMarkdown(): string {
  const table = (title: string, rows: RefRow[]) => [`### ${title}`, '', '| What | YAML |', '| --- | --- |', ...rows.map((r) => `| ${r.label} | ${r.key.split(' / ').map((k) => `\`${k}\``).join(' or ')}${r.note ? ` (${r.note})` : ''} |`)].join('\n')
  return [
    '## Everything the generator builds',
    'Every trigger, condition and action the form offers, with the YAML key it writes (Home Assistant 2024.10 syntax and later). Anything else can go in an “Other action” step or be typed on the Check or upgrade tab.',
    table('Triggers', triggerRows()),
    table('Conditions', conditionRows()),
    table('Actions', actionRows()),
  ].join('\n\n')
}
