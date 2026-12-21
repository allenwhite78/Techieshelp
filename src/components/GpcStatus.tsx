'use client'
import { useSyncExternalStore } from 'react'

/**
 * Says whether this browser is sending Global Privacy Control, the signal Site stats treats as an objection.
 * It only reads `navigator.globalPrivacyControl`; nothing is stored.
 */
const read = () => ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl ? 'on' : 'off')
const noop = () => () => {}

export default function GpcStatus() {
  const s = useSyncExternalStore(noop, read, () => 'unknown')
  if (s === 'unknown') return null
  return (
    <p className="legal-gpc" role="status">
      {s === 'on'
        ? <><b>Your browser is sending Global Privacy Control,</b> so Site stats doesn’t count your visits.</>
        : <><b>Your browser isn’t sending Global Privacy Control,</b> so your visits are counted in Site stats (as daily totals only).</>}
    </p>
  )
}
