/// <reference lib="webworker" />
/* Runs Transformers.js pipelines off the main thread. One model per worker. */
type Msg =
  | { type: 'load'; task: string; repo: string; device: 'webgpu' | 'wasm'; dtype: unknown }
  | { type: 'generate'; id: number; messages: { role: string; content: string }[]; max_new_tokens: number; temperature: number; repetition_penalty?: number }
  | { type: 'asr'; id: number; audio: Float32Array; language?: string; timestamps: boolean }
  | { type: 'embed'; id: number; texts: string[] }
  | { type: 'ner'; id: number; text: string }
  | { type: 'interrupt' }

const ctx = self as unknown as DedicatedWorkerGlobalScope
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pipe: any = null
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let stopper: any = null
let lib: typeof import('@huggingface/transformers') | null = null

const post = (m: unknown) => ctx.postMessage(m)

ctx.onmessage = async (e: MessageEvent<Msg>) => {
  const m = e.data
  try {
    if (m.type === 'load') {
      lib = lib ?? (await import('@huggingface/transformers'))
      lib.env.allowLocalModels = false
      lib.env.useBrowserCache = true
      const opts = { device: m.device, dtype: m.dtype, progress_callback: (p: unknown) => post({ type: 'progress', data: p }) }
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        pipe = await (lib.pipeline as any)(m.task, m.repo, opts)
        post({ type: 'ready', device: m.device })
      } catch (err) {
        if (m.device !== 'webgpu') throw err
        post({ type: 'progress', data: { status: 'fallback', message: (err as Error).message } })
        return post({ type: 'error', id: -1, message: `WEBGPU_FAILED:${(err as Error).message}` })
      }
      return
    }
    if (m.type === 'interrupt') { stopper?.interrupt(); return }
    if (!pipe || !lib) throw new Error('Model not loaded')
    if (m.type === 'generate') {
      stopper = new lib.InterruptableStoppingCriteria()
      const streamer = new lib.TextStreamer(pipe.tokenizer, { skip_prompt: true, skip_special_tokens: true, callback_function: (t: string) => post({ type: 'token', id: m.id, text: t }) })
      const t0 = performance.now()
      const out = await pipe(m.messages, { max_new_tokens: m.max_new_tokens, do_sample: m.temperature > 0, temperature: m.temperature || undefined, repetition_penalty: m.repetition_penalty, streamer, stopping_criteria: stopper })
      const msgs = out[0].generated_text
      const text = Array.isArray(msgs) ? msgs[msgs.length - 1].content : String(msgs)
      post({ type: 'result', id: m.id, data: { text, ms: performance.now() - t0, interrupted: stopper.interrupted } })
      stopper = null
      return
    }
    if (m.type === 'asr') {
      const out = await pipe(m.audio, { return_timestamps: m.timestamps, chunk_length_s: 30, stride_length_s: 5, ...(m.language ? { language: m.language, task: 'transcribe' } : {}) })
      post({ type: 'result', id: m.id, data: out })
      return
    }
    if (m.type === 'embed') {
      const out = await pipe(m.texts, { pooling: 'mean', normalize: true })
      post({ type: 'result', id: m.id, data: out.tolist() })
      return
    }
    if (m.type === 'ner') {
      const out = await pipe(m.text, { ignore_labels: ['O'] })
      post({ type: 'result', id: m.id, data: out })
      return
    }
  } catch (err) {
    post({ type: 'error', id: 'id' in m ? m.id : -1, message: (err as Error).message || String(err) })
  }
}
