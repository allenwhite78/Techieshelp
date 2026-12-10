'use client'
import { useEffect, useState } from 'react'
import { itemPath } from '@/lib/engage'
import Shelf from './Shelf'
import { clearRecent, getRecent, getToolkit, onStorageChange, storageOk, type RecentItem, type SavedItem } from './storage'

/** Home page shelves that only exist in this browser: My toolkit and Recently used. Hidden when empty. */
export default function BrowserShelves() {
  const [saved, setSaved] = useState<SavedItem[]>([])
  const [recent, setRecent] = useState<RecentItem[]>([])
  useEffect(() => {
    if (!storageOk()) return
    const sync = () => {
      setSaved(getToolkit())
      setRecent(getRecent())
    }
    sync()
    return onStorageChange(sync)
  }, [])
  return (
    <>
      <Shelf id="shelf-toolkit" title="My toolkit" more={{ href: '/my-toolkit', label: 'Open My toolkit' }} items={saved.slice(0, 12).map((s) => ({ type: s.type, slug: s.slug, title: s.title, href: itemPath(s.type, s.slug) }))} />
      <Shelf id="shelf-recent" title="Recently used" items={recent.map((r) => ({ type: r.type, slug: r.slug, title: r.title, href: itemPath(r.type, r.slug) }))}>
        <button type="button" className="uv-skip" onClick={() => clearRecent()}>Clear</button>
      </Shelf>
    </>
  )
}
