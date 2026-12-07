'use client'
import { useState } from 'react'
import { track } from '@/lib/track'

/** Copies an <iframe> snippet for the chrome-less player. */
export default function EmbedButton({ slug, title, origin }: { slug: string; title: string; origin: string }) {
  const [done, setDone] = useState(false)
  const code = `<iframe src="${origin}/embed/walkthroughs/${slug}" title="${title.replace(/"/g, '&quot;')}" width="960" height="760" style="max-width:100%;border:0" loading="lazy" allowfullscreen></iframe>`
  return (
    <button
      type="button"
      className="btn ghost sm"
      onClick={async () => {
        try { await navigator.clipboard.writeText(code); setDone(true); setTimeout(() => setDone(false), 1800) } catch { window.prompt('Copy this embed code', code) }
        track('app_use', { app: `walkthrough:${slug}`, action: 'copy' })
      }}
    >
      {done ? 'Copied ✓' : '</> Copy embed code'}
    </button>
  )
}
