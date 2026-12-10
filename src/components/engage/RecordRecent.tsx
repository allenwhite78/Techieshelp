'use client'
import { useEffect } from 'react'
import type { ItemType } from '@/lib/engage'
import { addRecent, storageOk } from './storage'

/** Remembers this item in "Recently used" (browser only). Renders nothing. */
export default function RecordRecent({ itemType, slug, title }: { itemType: ItemType; slug: string; title: string }) {
  useEffect(() => {
    if (storageOk()) addRecent({ type: itemType, slug, title })
  }, [itemType, slug, title])
  return null
}
