import type { Source } from './kit/sources'
// Approximate token counting without shipping a tokenizer. Text is split the way modern BPE
// tokenizers pre-split it (words with their leading space, 1–3 digit runs, punctuation runs,
// whitespace), then each piece is costed with rules calibrated against o200k-style vocabularies.
// Good to roughly ±15% for English prose and code; use the provider's own count endpoint for exact figures.

export const LAST_CHECKED = 'December 2026'

/** Official sources for the figures (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Token counting (Claude Platform Docs)', url: 'https://platform.claude.com/docs/en/build-with-claude/token-counting' },
  { label: 'Understand and count tokens (Gemini API)', url: 'https://ai.google.dev/gemini-api/docs/tokens' },
  { label: 'tiktoken (OpenAI, GitHub)', url: 'https://github.com/openai/tiktoken' },
]

export type PieceKind = 'word' | 'number' | 'punct' | 'space' | 'cjk' | 'emoji' | 'other'
export type Piece = { text: string; kind: PieceKind; tokens: number }

const PRE = /'(?:[sdmt]|ll|ve|re)|[^\S\n]?[\p{Lu}\p{Lt}]*[\p{Ll}\p{Lm}\p{Lo}\p{M}]+|[^\S\n]?[\p{Lu}\p{Lt}\p{Lm}\p{Lo}\p{M}]+|\p{N}{1,3}|[^\S\n]?\p{Extended_Pictographic}(?:‍\p{Extended_Pictographic}|️)*|[^\S\n]?[^\s\p{L}\p{N}]+|\n+|[^\S\n]+/gu
const CJK = /[぀-ヿ㐀-鿿가-힯豈-﫿]/u
const NONLATIN = /[Ͱ-ϿЀ-ӿ֐-ۿऀ-෿฀-໿]/u
const EMOJI = /\p{Extended_Pictographic}/u

function cost(p: string): { kind: PieceKind; tokens: number } {
  const t = p.replace(/^[^\S\n]/, '')
  if (!t) return { kind: 'space', tokens: 1 }
  if (/^\s+$/.test(p)) return { kind: 'space', tokens: p.includes('\n') ? Math.ceil(p.length / 4) : Math.ceil(p.length / 16) }
  if (/^\p{N}+$/u.test(t)) return { kind: 'number', tokens: 1 }
  if (EMOJI.test(t)) return { kind: 'emoji', tokens: 2 * [...t].filter((c) => EMOJI.test(c)).length }
  if (CJK.test(t)) return { kind: 'cjk', tokens: Math.max(1, Math.round([...t].length * 0.8)) }
  if (/^[\p{L}\p{M}']+$/u.test(t)) {
    if (NONLATIN.test(t)) return { kind: 'other', tokens: Math.max(1, Math.ceil(t.length / 3)) }
    if (t.length > 3 && t === t.toUpperCase()) return { kind: 'word', tokens: Math.max(1, Math.ceil(t.length / 3)) }
    // Common words up to ~8 letters are single tokens; longer and rarer words split into ~6-letter chunks.
    return { kind: 'word', tokens: t.length <= 8 ? 1 : 1 + Math.ceil((t.length - 8) / 6) }
  }
  return { kind: 'punct', tokens: Math.max(1, Math.ceil(t.length / 2)) }
}

export function pieces(text: string): Piece[] {
  const out: Piece[] = []
  for (const m of text.matchAll(PRE)) {
    const c = cost(m[0])
    out.push({ text: m[0], ...c })
  }
  return out
}

export function estimate(text: string): number {
  if (!text) return 0
  let n = 0
  for (const m of text.matchAll(PRE)) n += cost(m[0]).tokens
  return n
}

export type Stats = { chars: number; words: number; lines: number; tokens: number; charsPerToken: number }
export function stats(text: string): Stats {
  const tokens = estimate(text)
  return {
    chars: text.length,
    words: (text.match(/\S+/g) || []).length,
    lines: text ? text.split('\n').length : 0,
    tokens,
    charsPerToken: tokens ? text.length / tokens : 0,
  }
}

/** Typical counts relative to this estimate. Tokenizers differ: same text, different numbers. */
export const FAMILIES = [
  { key: 'openai', label: 'OpenAI GPT (o200k tokenizer)', factor: 1.0, exact: 'tiktoken library or the OpenAI tokenizer page' },
  { key: 'claude', label: 'Anthropic Claude', factor: 1.15, exact: 'the Messages API count_tokens endpoint' },
  { key: 'gemini', label: 'Google Gemini', factor: 1.0, exact: 'the Gemini API countTokens method' },
  { key: 'llama', label: 'Meta Llama 3 and later', factor: 1.05, exact: 'the model’s tokenizer from Hugging Face' },
  { key: 'mistral', label: 'Mistral', factor: 1.1, exact: 'the mistral-common tokenizer' },
  { key: 'older', label: 'Older models (GPT-3.5/4, cl100k)', factor: 1.08, exact: 'tiktoken with cl100k_base' },
] as const
export type Family = (typeof FAMILIES)[number]['key']

export const WINDOWS = [
  { k: 8_000, label: '8K', eg: 'small local models' },
  { k: 32_000, label: '32K', eg: 'many local and older hosted models' },
  { k: 128_000, label: '128K', eg: 'most open-weight models (Llama, Mistral, Qwen at default settings)' },
  { k: 200_000, label: '200K', eg: 'smaller and older hosted models' },
  { k: 400_000, label: '400K', eg: 'some OpenAI models' },
  { k: 1_000_000, label: '1M', eg: 'most frontier hosted models in late 2026' },
  { k: 2_000_000, label: '2M', eg: 'a few long-context previews' },
]

export type Segment = { name: string; text: string }
export type Inputs = { family: Family; window: number; output: number; overhead: number; inPrice: number; outPrice: number; calls: number }
export const DEFAULTS: Inputs = { family: 'openai', window: 200_000, output: 4_000, overhead: 0, inPrice: 3, outPrice: 15, calls: 1000 }

export function budget(segs: Segment[], s: Inputs) {
  const f = FAMILIES.find((x) => x.key === s.family)?.factor ?? 1
  const parts = segs.map((g) => ({ name: g.name, tokens: Math.round(estimate(g.text) * f) }))
  const input = parts.reduce((a, b) => a + b.tokens, 0) + Math.max(0, s.overhead)
  const used = input + Math.max(0, s.output)
  const low = Math.round(input * 0.85)
  const high = Math.round(input * 1.15)
  const pct = s.window ? used / s.window : 0
  const perCall = (input * s.inPrice + Math.max(0, s.output) * s.outPrice) / 1e6
  return { parts, input, low, high, used, pct, free: s.window - used, perCall, perBatch: perCall * Math.max(0, s.calls), words: Math.round(input * 0.75), pages: input * 0.75 / 500 }
}

export function fits(used: number) {
  return WINDOWS.map((w) => ({ ...w, pct: used / w.k, ok: used <= w.k }))
}

export function advice(b: ReturnType<typeof budget>, s: Inputs): string[] {
  const out: string[] = []
  if (b.used > s.window) out.push(`This doesn’t fit: it needs about ${fmt(b.used)} tokens including the output reserve, and the window is ${fmt(s.window)}. Trim documents, summarise them first, or retrieve only the relevant parts (RAG).`)
  else if (b.pct > 0.75) out.push('Over three quarters of the window is used. Models are less reliable at finding details in very long prompts; put key instructions at the start and end, or retrieve only the relevant chunks.')
  if (b.high > s.window - s.output && b.input <= s.window - s.output) out.push('The upper estimate doesn’t fit. Count exactly with the provider’s tool before relying on it.')
  if (s.output < 1000 && b.input > 0) out.push('The output reserve is small. Long answers or reasoning (“thinking”) tokens count against the same window on most models.')
  const big = [...b.parts].sort((x, y) => y.tokens - x.tokens)[0]
  if (big && b.input > 0 && big.tokens / b.input > 0.7 && b.parts.length > 1) out.push(`“${big.name}” is ${Math.round(big.tokens / b.input * 100)}% of the input. If only part of it matters, send that part.`)
  return out
}

export const fmt = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : n >= 10_000 ? `${Math.round(n / 1000)}K` : n.toLocaleString('en-GB'))
export const money = (n: number) => (n === 0 ? '$0' : n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)

export const SAMPLE: Segment[] = [
  { name: 'System prompt', text: 'You are the Contoso IT service desk assistant. Answer using only the knowledge base articles provided. If the answer is not in the articles, say so and suggest raising a ticket. Keep answers under 150 words and use UK English.' },
  { name: 'KB article: VPN', text: `# Connecting to the Contoso VPN\n\nThe Contoso VPN uses Always On VPN with device tunnels. If you can't connect:\n\n1. Check you are on the internet (open https://www.example.com).\n2. Restart the "RasMan" service: \`Restart-Service RasMan\`.\n3. Run \`Get-VpnConnection -AllUserConnection\` and confirm the profile "Contoso AOVPN" exists.\n4. If error 809 appears, your home router may block IKEv2; switch to the SSTP profile.\n\nStill stuck? Raise a ticket with the output of \`ipconfig /all\` and the time of the failure.` },
  { name: 'User question', text: "Hi, my VPN won't connect from home since Tuesday. It says error 809. What should I do?" },
]
