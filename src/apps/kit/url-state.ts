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

/** Shared state lives in the URL fragment (#…): browsers never send it to the server, so it stays out of access logs and analytics. */
export function readHash(): Query {
  if (typeof window === 'undefined') return {}
  const h = window.location.hash.slice(1)
  if (!h || !h.includes('=')) return {} // a plain #anchor, not tool state
  try { return Object.fromEntries(new URLSearchParams(h)) } catch { return {} }
}

/** Whether a shared link set this key (new #hash links or old ?query links). Client-side only for the hash. */
export const urlHas = (query: Query | undefined, key: string) => query?.[key] !== undefined || readHash()[key] !== undefined

export type UrlMode = 'query' | 'hash'

/**
 * Tool state mirrored into the URL so a calculation can be shared as a link (principle 5.4).
 * ONLY for non-sensitive tools.
 * - 'query' (default) for generic calculators: ?v=1&… is server-rendered, so a shared link shows the result straight away.
 * - 'hash' for tools whose inputs describe someone's environment (address ranges, host, user and path names):
 *   #v=1&… never leaves the browser, so it stays out of server logs and analytics. Old ?query links still load
 *   and are rewritten to the fragment.
 */
export function useUrlState<S extends Shape>(defaults: S, query: Query = {}, version = '1', mode: UrlMode = 'query') {
  const [state, setState] = useState<S>(() => readQuery(defaults, query))
  const first = useRef(true)
  const defaultsRef = useRef(defaults)
  const write = useCallback((qs: string) => {
    const sep = mode === 'hash' ? '#' : '?'
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${qs ? `${sep}${qs}` : ''}`)
  }, [mode])

  // A #fragment link can only be read after hydration (the server never sees it). In hash mode, also move
  // values from an old ?query link into the fragment.
  useEffect(() => {
    const h = readHash()
    const keys = Object.keys(defaultsRef.current)
    if (keys.some((k) => h[k] !== undefined)) setState(readQuery(defaultsRef.current, { ...query, ...h }))
    else if (mode === 'hash' && window.location.search && keys.some((k) => query[k] !== undefined)) {
      write(toQueryString(readQuery(defaultsRef.current, query), defaultsRef.current, version))
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once on mount

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const id = setTimeout(() => write(toQueryString(state, defaultsRef.current, version)), 300)
    return () => clearTimeout(id)
  }, [state, version, write])

  const update = useCallback((patch: Partial<S>) => setState((s) => ({ ...s, ...patch })), [])
  const reset = useCallback((to?: Partial<S>) => setState({ ...defaultsRef.current, ...(to ?? {}) }), [])
  return [state, update, reset] as const
}
