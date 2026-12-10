'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'

/** The announcement bar, dismissible per visitor (localStorage, keyed by the announcement's id). */
export default function AnnouncementBar({ id, text, link }: { id: string; text: string; link?: string | null }) {
  const key = `th:announce:${id}`
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    try {
      if (localStorage.getItem(key)) setHidden(true)
    } catch {}
  }, [key])
  if (hidden) return null
  return (
    <div className="announce" role="region" aria-label="Announcement">
      {link ? <Link prefetch={false} href={link}>{text}</Link> : <span>{text}</span>}
      <button
        type="button"
        className="announce-x"
        aria-label="Dismiss announcement"
        onClick={() => {
          setHidden(true)
          try {
            localStorage.setItem(key, '1')
          } catch {}
        }}
      >
        ×
      </button>
    </div>
  )
}
