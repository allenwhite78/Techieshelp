'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { MODELS, type ModelSpec } from './models'

export type Device = 'webgpu' | 'wasm'
export type Status = 'idle' | 'checking' | 'loading' | 'ready' | 'running' | 'error'
type Pending = { resolve: (v: unknown) => void; reject: (e: Error) => void; onToken?: (t: string) => void }

/** Is WebGPU usable here? Checks for an adapter, not just the API. */
export async function detectWebGPU(): Promise<boolean> {
  try {
    const gpu = (navigator as unknown as { gpu?: { requestAdapter(): Promise<unknown> } }).gpu
    if (!gpu) return false
    return !!(await gpu.requestAdapter())
  } catch { return false }
}

export function useLocalModel(modelId: string) {
  const spec: ModelSpec = MODELS[modelId]
  const [status, setStatus] = useState<Status>('idle')
  const [device, setDevice] = useState<Device | null>(null)
  const [gpu, setGpu] = useState<boolean | null>(null)
  const [progress, setProgress] = useState<{ loaded: number; total: number; file: string } | null>(null)
  const [error, setError] = useState('')
  const workerRef = useRef<Worker | null>(null)
  const pending = useRef(new Map<number, Pending>())
  const files = useRef(new Map<string, { loaded: number; total: number }>())
  const nextId = useRef(1)

  useEffect(() => { void detectWebGPU().then(setGpu) }, [])

  const stopWorker = useCallback(() => {
    workerRef.current?.terminate()
    workerRef.current = null
    for (const p of pending.current.values()) p.reject(new Error('Stopped'))
    pending.current.clear()
  }, [])

  useEffect(() => () => stopWorker(), [stopWorker])
  // Switching models means a fresh worker.
  useEffect(() => { stopWorker(); setStatus('idle'); setDevice(null); setProgress(null); setError('') }, [modelId, stopWorker])

  const start = useCallback((dev: Device) => new Promise<void>((resolve, reject) => {
    stopWorker()
    files.current.clear()
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    workerRef.current = w
    w.onmessage = (e: MessageEvent) => {
      const m = e.data
      if (m.type === 'progress') {
        const d = m.data
        if (d.status === 'progress_total') setProgress({ loaded: d.loaded, total: d.total, file: '' })
        else if (d.status === 'progress' && d.file) {
          files.current.set(d.file, { loaded: d.loaded, total: d.total })
          let loaded = 0, total = 0
          for (const f of files.current.values()) { loaded += f.loaded; total += f.total }
          setProgress({ loaded, total, file: d.file })
        }
      } else if (m.type === 'ready') { setDevice(m.device); setStatus('ready'); resolve() }
      else if (m.type === 'token') pending.current.get(m.id)?.onToken?.(m.text)
      else if (m.type === 'result') { pending.current.get(m.id)?.resolve(m.data); pending.current.delete(m.id); setStatus('ready') }
      else if (m.type === 'error') {
        if (m.id === -1) { reject(new Error(m.message)); return }
        pending.current.get(m.id)?.reject(new Error(m.message)); pending.current.delete(m.id); setStatus('ready')
      }
    }
    w.onerror = (e) => reject(new Error(e.message || 'The model worker failed to start'))
    w.postMessage({ type: 'load', task: spec.task, repo: spec.repo, device: dev, dtype: spec[dev].dtype })
  }), [spec, stopWorker])

  const load = useCallback(async (prefer?: Device) => {
    setError(''); setStatus('loading'); setProgress(null)
    const useGpu = prefer ? prefer === 'webgpu' : (gpu ?? (await detectWebGPU()))
    try {
      await start(useGpu ? 'webgpu' : 'wasm')
    } catch (e) {
      const msg = (e as Error).message
      if (useGpu && /^WEBGPU_FAILED/.test(msg)) {
        try { await start('wasm'); return } catch (e2) { setError((e2 as Error).message); setStatus('error'); return }
      }
      setError(/Failed to fetch|NetworkError|network/i.test(msg) ? 'The model couldn’t be downloaded. Check your connection, or whether a firewall blocks huggingface.co.' : msg)
      setStatus('error')
    }
  }, [gpu, start])

  const call = useCallback(<T,>(msg: Record<string, unknown>, onToken?: (t: string) => void, transfer: Transferable[] = []) => new Promise<T>((resolve, reject) => {
    const w = workerRef.current
    if (!w) { reject(new Error('Load the model first')); return }
    const id = nextId.current++
    pending.current.set(id, { resolve: resolve as (v: unknown) => void, reject, onToken })
    setStatus('running')
    w.postMessage({ ...msg, id }, transfer)
  }), [])

  const interrupt = useCallback(() => workerRef.current?.postMessage({ type: 'interrupt' }), [])
  const cancel = useCallback(() => { stopWorker(); setStatus('idle'); setProgress(null); setDevice(null) }, [stopWorker])

  return { spec, status, device, gpu, progress, error, load, call, interrupt, cancel }
}
