'use client'
import { useState } from 'react'
import { track } from '@/lib/track'
import { DEFAULT_EMBED_HEIGHT, EMBED_HEIGHTS, embedSnippet } from './embeddable'

/** "Embed this tool": pick a height, see the <iframe> code, copy it. */
export default function EmbedToolButton({ slug, name, origin }: { slug: string; name: string; origin: string }) {
  const [open, setOpen] = useState(false)
  const [height, setHeight] = useState<number>(DEFAULT_EMBED_HEIGHT)
  const [done, setDone] = useState(false)
  const code = embedSnippet(origin, slug, name, height)
  return (
    <div className="embed-tool-share">
      <button type="button" className="btn ghost sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {'</>'} Embed this tool
      </button>
      {open && (
        <div className="embed-tool-panel">
          <p className="muted">Add this tool to your wiki, intranet or blog. It runs in the reader&rsquo;s browser, shows no ads, and links back here.</p>
          <label className="field-label" htmlFor={`embed-h-${slug}`}>Height</label>
          <select id={`embed-h-${slug}`} value={height} onChange={(e) => setHeight(Number(e.target.value))}>
            {EMBED_HEIGHTS.map((h) => (
              <option key={h} value={h}>{h}px</option>
            ))}
          </select>
          <textarea readOnly rows={3} value={code} aria-label="Embed code" onFocus={(e) => e.currentTarget.select()} />
          <button
            type="button"
            className="btn sm"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code)
                setDone(true)
                setTimeout(() => setDone(false), 1800)
              } catch {
                // The textarea is selectable as a fallback.
              }
              track('app_use', { app: slug, action: 'embed_copy' })
            }}
          >
            {done ? 'Copied ✓' : 'Copy embed code'}
          </button>
        </div>
      )}
    </div>
  )
}
