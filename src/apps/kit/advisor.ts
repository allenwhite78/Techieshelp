/**
 * A small weighted-scoring engine for "answer a few questions, get ranked recommendations" tools.
 * Each answer adds points (or vetoes) to candidates and can attach a reason.
 */

export type Effect = { c: string; w: number; why?: string } // candidate id, weight (−∞ for a hard no), reason
export type Choice = { v: string; label: string; hint?: string; effects: Effect[] }
export type Question = { id: string; text: string; hint?: string; multi?: boolean; choices: Choice[] }
export type Candidate = { id: string; name: string; summary: string; examples?: Record<string, string>; strengths?: string[]; watch?: string[] }
export type Answers = Record<string, string[]>
export type Ranked = { candidate: Candidate; score: number; reasons: string[]; against: string[]; excluded: boolean }

export function rank(candidates: Candidate[], questions: Question[], answers: Answers): Ranked[] {
  const map = new Map(candidates.map((c) => [c.id, { candidate: c, score: 0, reasons: [] as string[], against: [] as string[], excluded: false }]))
  for (const q of questions) {
    for (const v of answers[q.id] ?? []) {
      const ch = q.choices.find((x) => x.v === v)
      for (const e of ch?.effects ?? []) {
        const r = map.get(e.c)
        if (!r) continue
        if (e.w === -Infinity) { r.excluded = true; if (e.why) r.against.push(e.why); continue }
        r.score += e.w
        if (e.why) (e.w > 0 ? r.reasons : r.against).push(e.why)
      }
    }
  }
  return [...map.values()].sort((a, b) => Number(a.excluded) - Number(b.excluded) || b.score - a.score)
}

export function answeredCount(questions: Question[], a: Answers) {
  return questions.filter((q) => (a[q.id] ?? []).length > 0).length
}
