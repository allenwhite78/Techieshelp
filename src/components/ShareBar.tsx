'use client'
import { useEffect, useState } from 'react'
import { track } from '@/lib/track'

type Props = {
  title: string
  /** Canonical URL. On tool pages the live URL (with the current result) is shared instead. */
  url: string
  /** Share the URL in the address bar (tool state) rather than the canonical one. */
  useCurrentUrl?: boolean
  compact?: boolean
  label?: string
}

const NETWORKS = [
  { key: 'linkedin', label: 'LinkedIn', href: (u: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
  { key: 'x', label: 'X', href: (u: string, t: string) => `https://x.com/intent/post?url=${u}&text=${t}` },
  { key: 'reddit', label: 'Reddit', href: (u: string, t: string) => `https://www.reddit.com/submit?url=${u}&title=${t}` },
  { key: 'teams', label: 'Teams', href: (u: string, t: string) => `https://teams.microsoft.com/share?href=${u}&msgText=${t}` },
  { key: 'email', label: 'Email', href: (u: string, t: string) => `mailto:?subject=${t}&body=${u}` },
]

/**
 * Lightweight, privacy-friendly share bar: plain links only (no third-party scripts or tracking pixels),
 * the device share sheet where available, and copy-link. Analytics records the method, never the URL.
 */
export default function ShareBar({ title, url, useCurrentUrl, compact, label = 'Share' }: Props) {
  const [copied, setCopied] = useState(false)
  const current = () => (useCurrentUrl && typeof window !== 'undefined' ? window.location.href : url)
  const enc = (s: string) => encodeURIComponent(s)
  // decided after mount so server and client render the same markup
  const [canNative, setCanNative] = useState(false)
  useEffect(() => setCanNative(typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches), [])

  return (
    <div className={`share ${compact ? 'compact' : ''}`} role="group" aria-label={label}>
      <span className="share-label">{label}</span>
      {canNative && (
        <button
          type="button"
          className="share-btn"
          onClick={async () => {
            try {
              await navigator.share({ title, url: current() })
              track('share', { method: 'native' })
            } catch {}
          }}
        >
          ↗ Share…
        </button>
      )}
      {NETWORKS.map((n) => (
        <a
          key={n.key}
          className="share-btn"
          href={n.href(enc(url), enc(title))}
          target={n.key === 'email' ? undefined : '_blank'}
          rel="noopener noreferrer nofollow"
          onClick={(e) => {
            // swap in the live URL (with tool state) at click time
            const live = current()
            if (live !== url) e.currentTarget.href = n.href(enc(live), enc(title))
            track('share', { method: n.key })
          }}
        >
          {n.label}
        </a>
      ))}
      <button
        type="button"
        className="share-btn"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(current())
            setCopied(true)
            track('share', { method: 'copy' })
            setTimeout(() => setCopied(false), 1600)
          } catch {}
        }}
      >
        {copied ? 'Copied ✓' : 'Copy link'}
      </button>
    </div>
  )
}
