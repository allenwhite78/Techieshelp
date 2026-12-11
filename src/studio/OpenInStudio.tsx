'use client'

import { useEffect, useRef, useState } from 'react'
import { track } from '@/lib/track'
import type { StudioProject } from './model'
import { handoffKey, putHandoff } from './store'

/**
 * "Open in Diagram Studio" (decision-studio-landing.md §4 and §6). The project goes to Studio through this
 * browser's IndexedDB under a one-time key; the URL carries only that key, in the fragment, so the diagram never
 * goes into a URL or to a server. Both links are ordinary links, so Ctrl/⌘-click and middle-click work too.
 */
export default function OpenInStudio({ project, source, label = 'Open in Diagram Studio' }: { /** Memoise it: a new object means a new hand-off write. */ project: StudioProject | null; source: string; label?: string }) {
  const [key, setKey] = useState('')
  const latest = useRef(project)
  useEffect(() => { latest.current = project }, [project])

  // A key per page visit, made after mount so server and client HTML match.
  useEffect(() => { setKey(handoffKey()) }, [])
  // Keep the hand-off current, so a middle-click or new-tab open finds the latest version.
  useEffect(() => {
    if (!key || !project) return
    const t = setTimeout(() => { void putHandoff(key, project) }, 300)
    return () => clearTimeout(t)
  }, [key, project])

  if (!project) return null
  const href = key ? `/studio#import=${key}` : '/studio'
  const go = async (e: React.MouseEvent<HTMLAnchorElement>, newTab: boolean) => {
    track('studio_open', { source })
    if (!key || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return
    // A plain click: make sure the latest version is stored before leaving the page.
    e.preventDefault()
    const p = latest.current
    if (p) await putHandoff(key, p)
    if (newTab) window.open(href, '_blank', 'noopener')
    else window.location.assign(href)
  }
  return (
    <span className="open-in-studio">
      <a className="btn sm" href={href} onClick={(e) => void go(e, false)}>{label} →</a>
      <a className="muted" href={href} target="_blank" rel="noopener" onClick={(e) => void go(e, true)}>Open in new tab ↗</a>
    </span>
  )
}
