/**
 * Redact plain text (the MCP tool `redact_text`, handoff §14): Redact's rules and lists over text, in the chosen
 * output style, then the same check as the studio. Text in, text out; no network, no storage.
 */
import { findSurvivors, valuesToVerify } from './verify'
import { detect, groupByType, replaceSpans, type FindQuery, type TextStyle } from './detect'
import { DEFAULT_RULES, RULE_BY_ID } from './rules'
import type { TextUnit } from './units'

export const REDACT_TEXT_MAX = 200_000

export type RedactTextOptions = { rules?: string[]; always?: string[]; never?: string[]; find?: FindQuery[]; style?: TextStyle; label?: string }

export function redactText(text: string, o: RedactTextOptions = {}) {
  const unit: TextUnit = { id: 'text', text: text.slice(0, REDACT_TEXT_MAX), location: { kind: 'text' } }
  const rules = (o.rules?.length ? o.rules : DEFAULT_RULES).filter((id) => RULE_BY_ID.has(id))
  const found = detect([unit], { rules, always: (o.always ?? []).map((t) => ({ text: t })), never: o.never ?? [], searches: o.find ?? [] })
  const output = replaceSpans(unit.text, found.map((m) => ({ ...m, label: o.label })), o.style ?? 'placeholder')
  const { check } = valuesToVerify(found)
  const survivors = findSurvivors([{ where: 'the output', text: output }], check)
  const counts = groupByType(found).map((g) => `${g.type}: ${g.items.length}`)
  return { output, counts, found: found.length, truncated: text.length > REDACT_TEXT_MAX, verified: !survivors.length }
}
