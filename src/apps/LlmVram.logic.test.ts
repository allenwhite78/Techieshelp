import { describe, expect, it } from 'vitest'
import { DEFAULTS, GPUS, MODELS, fit, gpusNeeded, maxContext, memory, quantTable, speedLabel, tokensPerSecond, usable, warnings } from './LlmVram.logic'

const g = (k: string) => GPUS.find((x) => x.key === k)!
const m = (k: string) => MODELS.find((x) => x.key === k)!
const cfg = (k: string, extra = {}) => { const x = m(k); return { ...DEFAULTS, model: k, params: x.params, layers: x.layers, kvHeads: x.kvHeads, headDim: x.headDim, ...extra } }

describe('LLM memory', () => {
  it('matches known sizes for Llama 3.1 8B', () => {
    const e = memory(cfg('llama-3.1-8b', { quant: 'q4_k_m', ctx: 8192 }))
    expect(e.weights).toBeCloseTo(4.87, 1)
    expect(e.kvPerToken).toBe(131072) // 128 KB per token at FP16
    expect(e.kv).toBeCloseTo(1.07, 2)
    expect(e.total).toBeGreaterThan(5.8) ; expect(e.total).toBeLessThan(7.5)
    expect(memory(cfg('llama-3.1-8b', { quant: 'fp16', ctx: 8192 })).weights).toBeCloseTo(16.06, 1)
  })
  it('scales the KV cache with context, batch and precision', () => {
    const a = memory(cfg('llama-3.1-8b', { ctx: 8192 }))
    expect(memory(cfg('llama-3.1-8b', { ctx: 16384 })).kv).toBeCloseTo(a.kv * 2, 5)
    expect(memory(cfg('llama-3.1-8b', { ctx: 8192, batch: 4 })).kv).toBeCloseTo(a.kv * 4, 5)
    expect(memory(cfg('llama-3.1-8b', { ctx: 8192, kv: 'q8' })).kv).toBeCloseTo(a.kv / 2, 5)
  })
  it('knows grouped-query attention makes a big difference', () => {
    // Phi-3 mini has no GQA (32 KV heads), so its cache per token is bigger than Llama 8B's.
    expect(memory(cfg('phi-3-mini')).kvPerToken).toBeGreaterThan(memory(cfg('llama-3.1-8b')).kvPerToken)
  })
})

describe('hardware fit', () => {
  it('reserves memory on GPUs and limits Macs to ~75%', () => {
    expect(usable(g('rtx4090'))).toBeCloseTo(23.4, 1)
    expect(usable(g('m3max128'))).toBe(96)
  })
  it('works out how many GPUs a 70B model needs', () => {
    const e = memory(cfg('llama-3.1-70b', { quant: 'q4_k_m', ctx: 4096 }))
    expect(fit(e, cfg('llama-3.1-70b'), undefined, g('rtx4090')).fits).toBe(false)
    expect(gpusNeeded(e, g('rtx4090'))).toBe(2)
    expect(gpusNeeded(e, g('h100'))).toBe(1)
    expect(gpusNeeded(memory(cfg('llama-3.1-405b', { quant: 'fp16' })), g('rtx3060'))).toBeNull()
  })
  it('estimates bandwidth-bound speed, faster for MoE', () => {
    const i = cfg('llama-3.1-8b', { quant: 'q4_k_m' })
    const tps = tokensPerSecond(memory(i), i, undefined, g('rtx4090'))
    expect(tps).toBeGreaterThan(80); expect(tps).toBeLessThan(160)
    const mx = cfg('mixtral-8x7b', { quant: 'q4_k_m' })
    const e = memory(mx)
    expect(tokensPerSecond(e, mx, 12.9, g('h100'))).toBeGreaterThan(tokensPerSecond(e, mx, undefined, g('h100')) * 3)
    expect(speedLabel(100)).toMatch(/Fast/); expect(speedLabel(5)).toMatch(/Slow/)
  })
  it('finds the longest context that fits', () => {
    const i = cfg('llama-3.1-8b', { quant: 'q4_k_m' })
    const c = maxContext(i, g('rtx3060'), 1)
    expect(c).toBeGreaterThan(32768)
    expect(memory({ ...i, ctx: c }).total).toBeLessThanOrEqual(usable(g('rtx3060')))
    expect(maxContext(cfg('llama-3.1-70b', { quant: 'fp16' }), g('rtx3060'), 1)).toBe(0)
  })
  it('compares quantisations, smaller is lighter', () => {
    const t = quantTable(cfg('qwen2.5-14b'), undefined, g('rtx4070tis'))
    const tot = (k: string) => t.find((r) => r.q.key === k)!.e.total
    expect(tot('fp16')).toBeGreaterThan(tot('q8_0')); expect(tot('q8_0')).toBeGreaterThan(tot('q4_k_m')); expect(tot('q4_k_m')).toBeGreaterThan(tot('q2_k'))
    expect(t.find((r) => r.q.key === 'fp16')!.f.fits).toBe(false)
    expect(t.find((r) => r.q.key === 'q4_k_m')!.f.fits).toBe(true)
  })
  it('warns about context, low bits, FP8 on Ampere and a huge KV cache', () => {
    const i = cfg('gemma-2-9b', { ctx: 32768, quant: 'q2_k' })
    const w = warnings(i, m('gemma-2-9b'), memory(i), g('rtx3090')).join(' ')
    expect(w).toMatch(/supports up to 8,192/)
    expect(w).toMatch(/Below 4 bits/)
    expect(warnings(cfg('llama-3.1-8b', { quant: 'fp8' }), m('llama-3.1-8b'), memory(cfg('llama-3.1-8b')), g('rtx3090')).join(' ')).toMatch(/FP8/)
    const big = cfg('llama-3.2-1b', { ctx: 131072, batch: 4 })
    expect(warnings(big, m('llama-3.2-1b'), memory(big), g('h100')).join(' ')).toMatch(/KV cache is bigger/)
  })
})

describe('model list (tool audit, 11 Dec 2026)', () => {
  it('includes current open models with their published architecture', async () => {
    const { MODELS } = await import('./LlmVram.logic')
    const by = Object.fromEntries(MODELS.map((m) => [m.key, m]))
    expect(by['qwen3-8b']).toMatchObject({ layers: 36, kvHeads: 8, headDim: 128 })
    expect(by['qwen3-30b-a3b']).toMatchObject({ layers: 48, kvHeads: 4, active: 3.3 })
    expect(by['gpt-oss-120b']).toMatchObject({ layers: 36, kvLayers: 18, kvHeads: 8, headDim: 64, active: 5.1 })
    for (const m of MODELS) {
      expect(m.active ?? m.params, m.key).toBeLessThanOrEqual(m.params)
      expect(m.kvLayers ?? m.layers, m.key).toBeLessThanOrEqual(m.layers)
    }
  })
})
