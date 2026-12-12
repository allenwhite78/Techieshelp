/**
 * LLM memory and speed estimates. Weights + KV cache + runtime overhead; decode speed is
 * memory-bandwidth bound. Architecture figures are from each model's published config.
 */
import type { Source } from './kit/sources'
export const LAST_CHECKED = 'December 2026'

/** Official sources for the figures (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Qwen3 32B config (Hugging Face)', url: 'https://huggingface.co/Qwen/Qwen3-32B' },
  { label: 'gpt-oss-120b config (Hugging Face)', url: 'https://huggingface.co/openai/gpt-oss-120b' },
  { label: 'other models: each model’s page on Hugging Face', url: 'https://huggingface.co/models' },
]

export type Model = { key: string; name: string; params: number; active?: number; layers: number; kvLayers?: number; kvHeads: number; headDim: number; ctx: number; licence: string }
/**
 * Parameters in billions. active = parameters used per token for mixture-of-experts models. kvLayers = layers that
 * keep the whole context in the KV cache, where the others use a short sliding window (gpt-oss: 128 tokens).
 */
export const MODELS: Model[] = [
  { key: 'llama-3.2-1b', name: 'Llama 3.2 1B', params: 1.24, layers: 16, kvHeads: 8, headDim: 64, ctx: 131072, licence: 'Llama 3.2 Community' },
  { key: 'llama-3.2-3b', name: 'Llama 3.2 3B', params: 3.21, layers: 28, kvHeads: 8, headDim: 128, ctx: 131072, licence: 'Llama 3.2 Community' },
  { key: 'phi-3-mini', name: 'Phi-3 Mini 3.8B', params: 3.82, layers: 32, kvHeads: 32, headDim: 96, ctx: 131072, licence: 'MIT' },
  { key: 'mistral-7b', name: 'Mistral 7B', params: 7.25, layers: 32, kvHeads: 8, headDim: 128, ctx: 32768, licence: 'Apache-2.0' },
  { key: 'qwen2.5-7b', name: 'Qwen2.5 7B', params: 7.62, layers: 28, kvHeads: 4, headDim: 128, ctx: 131072, licence: 'Apache-2.0' },
  { key: 'llama-3.1-8b', name: 'Llama 3.1 8B', params: 8.03, layers: 32, kvHeads: 8, headDim: 128, ctx: 131072, licence: 'Llama 3.1 Community' },
  { key: 'gemma-2-9b', name: 'Gemma 2 9B', params: 9.24, layers: 42, kvHeads: 8, headDim: 256, ctx: 8192, licence: 'Gemma terms' },
  { key: 'qwen2.5-14b', name: 'Qwen2.5 14B', params: 14.8, layers: 48, kvHeads: 8, headDim: 128, ctx: 131072, licence: 'Apache-2.0' },
  { key: 'gemma-2-27b', name: 'Gemma 2 27B', params: 27.2, layers: 46, kvHeads: 16, headDim: 128, ctx: 8192, licence: 'Gemma terms' },
  { key: 'qwen2.5-32b', name: 'Qwen2.5 32B', params: 32.8, layers: 64, kvHeads: 8, headDim: 128, ctx: 131072, licence: 'Apache-2.0' },
  // Added 12 Dec 2026 from each model's config.json on Hugging Face (tool audit C.2.2). Qwen3's native context is 32,768.
  { key: 'qwen3-8b', name: 'Qwen3 8B', params: 8.19, layers: 36, kvHeads: 8, headDim: 128, ctx: 32768, licence: 'Apache-2.0' },
  { key: 'qwen3-32b', name: 'Qwen3 32B', params: 32.8, layers: 64, kvHeads: 8, headDim: 128, ctx: 32768, licence: 'Apache-2.0' },
  { key: 'qwen3-30b-a3b', name: 'Qwen3 30B-A3B (MoE)', params: 30.5, active: 3.3, layers: 48, kvHeads: 4, headDim: 128, ctx: 32768, licence: 'Apache-2.0' },
  { key: 'gpt-oss-20b', name: 'gpt-oss-20b (MoE)', params: 20.9, active: 3.6, layers: 24, kvLayers: 12, kvHeads: 8, headDim: 64, ctx: 131072, licence: 'Apache-2.0' },
  { key: 'gpt-oss-120b', name: 'gpt-oss-120b (MoE)', params: 116.8, active: 5.1, layers: 36, kvLayers: 18, kvHeads: 8, headDim: 64, ctx: 131072, licence: 'Apache-2.0' },
  { key: 'mixtral-8x7b', name: 'Mixtral 8x7B (MoE)', params: 46.7, active: 12.9, layers: 32, kvHeads: 8, headDim: 128, ctx: 32768, licence: 'Apache-2.0' },
  { key: 'llama-3.1-70b', name: 'Llama 3.1 70B', params: 70.6, layers: 80, kvHeads: 8, headDim: 128, ctx: 131072, licence: 'Llama 3.1 Community' },
  { key: 'qwen2.5-72b', name: 'Qwen2.5 72B', params: 72.7, layers: 80, kvHeads: 8, headDim: 128, ctx: 131072, licence: 'Qwen licence' },
  { key: 'llama-3.1-405b', name: 'Llama 3.1 405B', params: 405.9, layers: 126, kvHeads: 8, headDim: 128, ctx: 131072, licence: 'Llama 3.1 Community' },
]

/** Effective bits per weight, including scales and the layers usually kept at higher precision. */
export const QUANTS: { key: string; label: string; bits: number; note: string }[] = [
  { key: 'fp32', label: 'FP32', bits: 32, note: 'Training precision; never needed for inference' },
  { key: 'fp16', label: 'FP16 / BF16', bits: 16, note: 'Full quality, the size models are published at' },
  { key: 'fp8', label: 'FP8 / INT8', bits: 8, note: 'Near-lossless; FP8 needs Ada, Hopper or newer for speed' },
  { key: 'q8_0', label: 'GGUF Q8_0', bits: 8.5, note: 'Near-lossless (llama.cpp, Ollama, LM Studio)' },
  { key: 'q6_k', label: 'GGUF Q6_K', bits: 6.56, note: 'Very close to FP16' },
  { key: 'q5_k_m', label: 'GGUF Q5_K_M', bits: 5.69, note: 'Small quality loss' },
  { key: 'q4_k_m', label: 'GGUF Q4_K_M', bits: 4.85, note: 'The usual sweet spot for local use' },
  { key: 'awq4', label: 'AWQ / GPTQ 4-bit', bits: 4.25, note: 'GPU 4-bit formats for vLLM and similar' },
  { key: 'q3_k_m', label: 'GGUF Q3_K_M', bits: 3.91, note: 'Noticeable quality loss' },
  { key: 'q2_k', label: 'GGUF Q2_K', bits: 3.35, note: 'Large quality loss; last resort' },
]
export const KV_BYTES: Record<string, number> = { fp16: 2, q8: 1, q4: 0.5 }

export type Gpu = { key: string; name: string; vram: number; bw: number; kind: 'nvidia' | 'amd' | 'apple' | 'datacentre' }
/** Memory in GB and bandwidth in GB/s from the vendors' specifications. Apple figures are unified memory. */
export const GPUS: Gpu[] = [
  { key: 'rtx3060', name: 'RTX 3060 12 GB', vram: 12, bw: 360, kind: 'nvidia' },
  { key: 'rtx4060ti16', name: 'RTX 4060 Ti 16 GB', vram: 16, bw: 288, kind: 'nvidia' },
  { key: 'rtx4070tis', name: 'RTX 4070 Ti Super 16 GB', vram: 16, bw: 672, kind: 'nvidia' },
  { key: 'rtx3090', name: 'RTX 3090 24 GB', vram: 24, bw: 936, kind: 'nvidia' },
  { key: 'rtx4090', name: 'RTX 4090 24 GB', vram: 24, bw: 1008, kind: 'nvidia' },
  { key: 'rtx5090', name: 'RTX 5090 32 GB', vram: 32, bw: 1792, kind: 'nvidia' },
  { key: 'rx7900xtx', name: 'Radeon RX 7900 XTX 24 GB', vram: 24, bw: 960, kind: 'amd' },
  { key: 'l4', name: 'NVIDIA L4 24 GB', vram: 24, bw: 300, kind: 'datacentre' },
  { key: 'a6000', name: 'RTX A6000 48 GB', vram: 48, bw: 768, kind: 'datacentre' },
  { key: 'l40s', name: 'NVIDIA L40S 48 GB', vram: 48, bw: 864, kind: 'datacentre' },
  { key: 'a100-40', name: 'A100 40 GB', vram: 40, bw: 1555, kind: 'datacentre' },
  { key: 'a100-80', name: 'A100 80 GB', vram: 80, bw: 2039, kind: 'datacentre' },
  { key: 'h100', name: 'H100 80 GB (SXM)', vram: 80, bw: 3350, kind: 'datacentre' },
  { key: 'h200', name: 'H200 141 GB', vram: 141, bw: 4800, kind: 'datacentre' },
  { key: 'm4pro48', name: 'Mac M4 Pro 48 GB', vram: 48, bw: 273, kind: 'apple' },
  { key: 'm3max128', name: 'Mac M3 Max 128 GB', vram: 128, bw: 400, kind: 'apple' },
  { key: 'm2ultra192', name: 'Mac M2 Ultra 192 GB', vram: 192, bw: 800, kind: 'apple' },
]
/** macOS lets the GPU use about three quarters of unified memory by default. */
export const APPLE_USABLE = 0.75
/** Memory a discrete GPU loses to the driver, CUDA context and display. */
export const GPU_RESERVED_GB = 0.6

export type Inputs = { model: string; params: number; layers: number; kvHeads: number; headDim: number; quant: string; kv: string; ctx: number; batch: number; gpu: string; gpus: number; eff: number }
export const DEFAULTS: Inputs = { model: 'llama-3.1-8b', params: 8.03, layers: 32, kvHeads: 8, headDim: 128, quant: 'q4_k_m', kv: 'fp16', ctx: 8192, batch: 1, gpu: 'rtx4070tis', gpus: 1, eff: 60 }

const GB = 1e9
export type Estimate = { weights: number; kv: number; overhead: number; total: number; kvPerToken: number }

/** Memory in GB for one configuration. */
export function memory(i: Pick<Inputs, 'params' | 'layers' | 'kvHeads' | 'headDim' | 'quant' | 'kv' | 'ctx' | 'batch'>): Estimate {
  const bits = QUANTS.find((q) => q.key === i.quant)?.bits ?? 16
  const weights = (i.params * 1e9 * bits) / 8 / GB
  // K and V for every layer, KV head and head dimension, per token in the context, per sequence.
  const kvPerToken = 2 * i.layers * i.kvHeads * i.headDim * (KV_BYTES[i.kv] ?? 2)
  const kv = (kvPerToken * i.ctx * i.batch) / GB
  // Activations and runtime buffers (rule of thumb): a fixed floor, ~2% of the weights, and a
  // prefill buffer that grows with batch, context (up to one 8K chunk) and model width.
  const overhead = 0.3 + weights * 0.02 + 0.1 * i.batch * (Math.min(i.ctx, 8192) / 8192) * Math.sqrt(Math.max(i.params, 0.1) / 8)
  const total = weights + kv + overhead
  return { weights, kv, overhead, total, kvPerToken }
}

export function usable(g: Gpu): number {
  return g.kind === 'apple' ? g.vram * APPLE_USABLE : g.vram - GPU_RESERVED_GB
}

export type Fit = { gpu: Gpu; count: number; fits: boolean; headroom: number; tps: number | null; note?: string }

/** Decode speed is limited by reading every active weight (plus the KV cache) once per token. */
export function tokensPerSecond(e: Estimate, i: Pick<Inputs, 'params' | 'quant' | 'ctx' | 'batch' | 'eff'>, active: number | undefined, g: Gpu, count = 1): number {
  const bits = QUANTS.find((q) => q.key === i.quant)?.bits ?? 16
  const activeBytes = ((active ?? i.params) * 1e9 * bits) / 8
  const perToken = activeBytes + (e.kv * GB) / Math.max(1, i.batch) / 2
  // Splitting a model across GPUs (pipeline) doesn't add bandwidth per token; tensor parallel does, imperfectly.
  const bw = g.bw * 1e9 * (count > 1 ? 1 + (count - 1) * 0.6 : 1)
  return (bw * (i.eff / 100)) / perToken
}

export function fit(e: Estimate, i: Inputs, active: number | undefined, g: Gpu, count = 1): Fit {
  const cap = usable(g) * count
  const fits = e.total <= cap
  return { gpu: g, count, fits, headroom: cap - e.total, tps: fits ? tokensPerSecond(e, i, active, g, count) : null, note: g.kind === 'apple' ? `About ${Math.round(APPLE_USABLE * 100)}% of unified memory is available to the GPU by default` : undefined }
}

/** Fewest GPUs of this type that hold the model (up to 8). */
export function gpusNeeded(e: Estimate, g: Gpu): number | null {
  for (let n = 1; n <= 8; n++) if (e.total <= usable(g) * n) return n
  return null
}

/** Longest context that fits on the chosen hardware. */
export function maxContext(i: Inputs, g: Gpu, count: number): number {
  // Overhead at its largest (prefill buffer for a full 8K chunk), weights, and no KV cache yet.
  const full = memory({ ...i, ctx: 8192 })
  const fixed = full.weights + full.overhead
  const left = usable(g) * count - fixed
  if (left <= 0) return 0
  const per = (full.kvPerToken * i.batch) / GB
  return Math.max(0, Math.floor(left / per / 256) * 256)
}

export function quantTable(i: Inputs, active: number | undefined, g: Gpu) {
  return QUANTS.filter((q) => q.key !== 'fp32').map((q) => {
    const e = memory({ ...i, quant: q.key })
    const f = fit(e, { ...i, quant: q.key }, active, g, i.gpus)
    return { q, e, f }
  })
}

export function speedLabel(tps: number): string {
  if (tps >= 60) return 'Fast: faster than you can read'
  if (tps >= 20) return 'Comfortable for chat'
  if (tps >= 8) return 'Usable, a little slow'
  return 'Slow: fine for batch jobs only'
}

export function warnings(i: Inputs, m: Model | undefined, e: Estimate, g: Gpu): string[] {
  const w: string[] = []
  if (m && i.ctx > m.ctx) w.push(`${m.name} supports up to ${m.ctx.toLocaleString('en-GB')} tokens of context; ${i.ctx.toLocaleString('en-GB')} is beyond what it was trained for.`)
  if (i.quant === 'q2_k' || i.quant === 'q3_k_m') w.push('Below 4 bits, answers get noticeably worse, especially for small models. A smaller model at Q4–Q6 is often better than a bigger one at Q2–Q3.')
  if (i.quant === 'fp8' && g.kind === 'nvidia' && /3060|3090/.test(g.name)) w.push('Ampere cards (RTX 30-series, A100) have no FP8 hardware, so FP8 runs slowly or is converted. Use INT8 or a 4-bit format.')
  if (e.kv > e.weights) w.push('The KV cache is bigger than the weights. Reduce context or batch size, or use a quantised (Q8) KV cache.')
  if (i.gpus > 1) w.push('Across several GPUs, memory adds up but speed doesn’t scale linearly, and consumer cards without NVLink lose more to PCIe traffic.')
  if (m?.active) w.push('Mixture-of-experts: every expert must be in memory, but only the active ones are read per token, so it runs faster than its size suggests.')
  return w
}

export const fmtGb = (v: number) => (v >= 100 ? `${v.toFixed(0)} GB` : v >= 10 ? `${v.toFixed(1)} GB` : `${v.toFixed(2)} GB`)
