'use client'
import { useEffect, useRef, useState } from 'react'

/**
 * State that is kept in this browser only (localStorage), for tools whose input is too long
 * or too sensitive for a share link. Storage can be unavailable, so every access is guarded.
 */
export function useLocalDraft<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void, () => void] {
  const [value, setValue] = useState<T>(initial)
  const loaded = useRef(false)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`th:${key}`)
      if (raw) setValue({ ...initial, ...JSON.parse(raw) })
    } catch { /* storage unavailable */ }
    loaded.current = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  useEffect(() => {
    if (!loaded.current) return
    const id = setTimeout(() => {
      try { window.localStorage.setItem(`th:${key}`, JSON.stringify(value)) } catch { /* ignore */ }
    }, 400)
    return () => clearTimeout(id)
  }, [key, value])
  const clear = () => {
    try { window.localStorage.removeItem(`th:${key}`) } catch { /* ignore */ }
    setValue(initial)
  }
  return [value, setValue, clear]
}
