'use client'
import { useEffect, useState } from 'react'
import type { ItemType } from '@/lib/engage'
import { track } from '@/lib/track'
import { isSaved, onStorageChange, storageOk, toggleSaved } from './storage'

/** ⭐ Save to My toolkit (browser only). Hidden when storage is unavailable. */
export default function SaveButton({ itemType, slug, title, className = 'btn ghost sm' }: { itemType: ItemType; slug: string; title: string; className?: string }) {
  const [ok, setOk] = useState(false)
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    if (!storageOk()) return
    setOk(true)
    const sync = () => setSaved(isSaved(itemType, slug))
    sync()
    return onStorageChange(sync)
  }, [itemType, slug])
  if (!ok) return null
  return (
    <button
      type="button"
      className={`${className} save-btn`}
      aria-pressed={saved}
      title={saved ? 'Remove from My toolkit' : 'Save to My toolkit (kept in this browser)'}
      onClick={() => {
        const now = toggleSaved({ type: itemType, slug, title })
        setSaved(now)
        if (now) track('save_item', { item_type: itemType })
      }}
    >
      <span aria-hidden="true">{saved ? '★' : '☆'}</span> {saved ? 'Saved' : 'Save'}
    </button>
  )
}
