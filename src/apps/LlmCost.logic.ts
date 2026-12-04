/**
 * LLM API cost estimator. Prices are USD per million tokens, standard (pay-as-you-go) tier.
 * Long-context tiers apply when a single request's input is over the threshold.
 */

export const LAST_CHECKED = 'December 2026'

export const SOURCES = [
  { label: 'Anthropic: Claude pricing', url: 'https://platform.claude.com/docs/en/about-claude/pricing' },
  { label: 'OpenAI: API pricing', url: 'https://developers.openai.com/api/docs/pricing' },
  { label: 'Google: Gemini API pricing', url: 'https://ai.google.dev/gemini-api/docs/pricing' },
]

export type Rates = { input: number; cached: number; output: number }
export type Model = Rates & {
  key: string
  provider: 'Anthropic' | 'OpenAI' | 'Google' | 'Custom'
  name: string
  long?: Rates & { over: number }
  batch: number // multiplier when using the batch API (0.5 = half price)
  note?: string
}

export const MODELS: Model[] = [
  { key: 'claude-fable-5-2', provider: 'Anthropic', name: 'Claude Fable 5.2', input: 8, cached: 0.2, output: 40, batch: 0.5 },
  { key: 'claude-opus-5-5', provider: 'Anthropic', name: 'Claude Opus 5.5', input: 4, cached: 0.2, output: 20, batch: 0.5 },
  { key: 'claude-sonnet-5-5', provider: 'Anthropic', name: 'Claude Sonnet 5.5', input: 2, cached: 0.1, output: 10, batch: 0.5 },
  { key: 'claude-haiku-5-5', provider: 'Anthropic', name: 'Claude Haiku 5.5', input: 0.1, cached: 0.01, output: 0.5, long: { over: 100_000, input: 0.5, cached: 0.05, output: 2.5 }, batch: 0.5 },
  { key: 'gpt-6.2-astra', provider: 'OpenAI', name: 'GPT-6.2 Astra', input: 8, cached: 0.4, output: 40, long: { over: 272_000, input: 16, cached: 0.8, output: 60 }, batch: 0.5 },
  { key: 'gpt-6.2-sol', provider: 'OpenAI', name: 'GPT-6.2 Sol', input: 2, cached: 0.1, output: 10, long: { over: 272_000, input: 4, cached: 0.2, output: 15 }, batch: 0.5 },
  { key: 'gpt-6.1-terra', provider: 'OpenAI', name: 'GPT-6.1 Terra', input: 1, cached: 0.05, output: 5, long: { over: 272_000, input: 2, cached: 0.1, output: 7.5 }, batch: 0.5 },
  { key: 'gpt-6-luna', provider: 'OpenAI', name: 'GPT-6 Luna', input: 0.1, cached: 0.01, output: 0.5, long: { over: 272_000, input: 0.2, cached: 0.02, output: 0.75 }, batch: 0.5 },
  { key: 'gpt-5.4-mini', provider: 'OpenAI', name: 'GPT-5.4 mini', input: 0.75, cached: 0.075, output: 4.5, batch: 0.5 },
  { key: 'gemini-3.1-pro', provider: 'Google', name: 'Gemini 3.1 Pro (preview)', input: 2, cached: 0.2, output: 12, long: { over: 200_000, input: 4, cached: 0.4, output: 18 }, batch: 0.5, note: 'Cache storage billed per hour' },
  { key: 'gemini-3.5-flash', provider: 'Google', name: 'Gemini 3.5 Flash', input: 1.5, cached: 0.15, output: 9, batch: 0.5, note: 'Cache storage billed per hour' },
  { key: 'gemini-3.1-flash-lite', provider: 'Google', name: 'Gemini 3.1 Flash-Lite', input: 0.25, cached: 0.025, output: 1.5, batch: 0.5, note: 'Cache storage billed per hour' },
  { key: 'gemini-2.5-flash', provider: 'Google', name: 'Gemini 2.5 Flash', input: 0.3, cached: 0.03, output: 2.5, batch: 0.5, note: 'Cache storage billed per hour' },
]

export type Usage = {
  inputTokens: number // per request, including system prompt and context
  outputTokens: number // per request, including reasoning/thinking tokens
  cachedPct: number // share of input tokens served from cache (0–100)
  requestsPerDay: number
  daysPerMonth: number
  batch: boolean
}

export type Estimate = {
  model: Model
  rates: Rates
  longContext: boolean
  perRequest: number
  daily: number
  monthly: number
  annual: number
  monthlyTokens: { input: number; output: number }
  split: { input: number; cached: number; output: number } // monthly cost split
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : lo))

export function estimate(model: Model, u: Usage): Estimate {
  const inTok = clamp(u.inputTokens, 0, 10_000_000)
  const outTok = clamp(u.outputTokens, 0, 10_000_000)
  const cachedShare = clamp(u.cachedPct, 0, 100) / 100
  const reqs = clamp(u.requestsPerDay, 0, 1e9)
  const days = clamp(u.daysPerMonth, 0, 31)
  const longContext = !!model.long && inTok > model.long.over
  const base: Rates = longContext && model.long ? model.long : model
  const mult = u.batch ? model.batch : 1
  const rates: Rates = { input: base.input * mult, cached: base.cached * mult, output: base.output * mult }
  const cIn = (inTok * (1 - cachedShare) * rates.input) / 1e6
  const cCached = (inTok * cachedShare * rates.cached) / 1e6
  const cOut = (outTok * rates.output) / 1e6
  const perRequest = cIn + cCached + cOut
  const perMonth = reqs * days
  return {
    model, rates, longContext, perRequest,
    daily: perRequest * reqs,
    monthly: perRequest * perMonth,
    annual: perRequest * perMonth * 12,
    monthlyTokens: { input: inTok * perMonth, output: outTok * perMonth },
    split: { input: cIn * perMonth, cached: cCached * perMonth, output: cOut * perMonth },
  }
}

export function compareAll(models: Model[], u: Usage): Estimate[] {
  return models.map((m) => estimate(m, u)).sort((a, b) => a.monthly - b.monthly)
}

/** Rough token count: about 4 characters per token for English text and code. */
export function estimateTokens(text: string): number {
  if (!text) return 0
  return Math.ceil(text.length / 4)
}

export function formatUsd(n: number): string {
  if (n === 0) return '$0.00'
  if (n < 0.01) return `$${n.toPrecision(2)}`
  if (n < 100) return `$${n.toFixed(2)}`
  return `$${Math.round(n).toLocaleString('en-US')}`
}

export function formatTokens(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(n >= 1e10 ? 0 : 1)}B`
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M`
  if (n >= 1e3) return `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}K`
  return String(Math.round(n))
}
