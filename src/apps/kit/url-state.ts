'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

export type Query = Record<string, string | string[] | undefined>
type Primitive = string | number | boolean
type Shape = Record<string, Primitive>

/** Coerce a raw query value to the type of its default. */
function coerce<T extends Primitive>(raw: string | undefined, def: T): T {
  if (raw === undefined) return def
  if (typeof def === 'number') {
    const n = Number(raw)
    return (Number.isFinite(n) ? n : def) as T
  }
  if (typeof def === 'boolean') return (raw === '1' || raw === 'true') as T
  return raw.slice(0, 2000) as T
}

export function readQuery<S extends Shape>(defaults: S, query: Query = {}): S {
  const out = { ...defaults }
  for (const k of Object.keys(defaults) as (keyof S)[]) {
    const v = query[k as string]
    out[k] = coerce(Array.isArray(v) ? v[0] : v, defaults[k]) as S[keyof S]
  }
  return out
}

export function toQueryString<S extends Shape>(state: S, defaults: S, version = '1'): string {
  const q = new URLSearchParams()
  for (const k of Object.keys(state)) {
    const v = state[k]
    if (v === defaults[k]) continue
    q.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v))
  }
  if ([...q.keys()].length) q.set('v', version)
  return q.toString()
}

/**
 * Tool state mirrored into the URL so a calculation can be shared as a link (principle 5.4).
 * ONLY for non-sensitive tools. Server-renders the shared state because the page passes `query` in.
 */
export function useUrlState<S extends Shape>(defaults: S, query: Query = {}, version = '1') {
  const [state, setState] = useState<S>(() => readQuery(defaults, query))
  const first = useRef(true)
  const defaultsRef = useRef(defaults)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const id = setTimeout(() => {
      const qs = toQueryString(state, defaultsRef.current, version)
      const url = `${window.location.pathname}${qs ? `?${qs}` : ''}`
      window.history.replaceState(window.history.state, '', url)
    }, 300)
    return () => clearTimeout(id)
  }, [state, version])

  const update = useCallback((patch: Partial<S>) => setState((s) => ({ ...s, ...patch })), [])
  const reset = useCallback((to?: Partial<S>) => setState({ ...defaultsRef.current, ...(to ?? {}) }), [])
  return [state, update, reset] as const
}
