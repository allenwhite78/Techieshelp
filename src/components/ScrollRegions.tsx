'use client'

import { useEffect } from 'react'
import { markScrollRegions } from '@/lib/scrollRegions'

/** Lets people scroll wide tables with the keyboard, on every page. Tools draw tables as you type, so it keeps watching. */
export default function ScrollRegions() {
  useEffect(() => {
    let timer = 0
    const later = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => markScrollRegions(document.body), 300)
    }
    later()
    const seen = new MutationObserver(later)
    seen.observe(document.body, { childList: true, subtree: true })
    window.addEventListener('resize', later)
    return () => { window.clearTimeout(timer); seen.disconnect(); window.removeEventListener('resize', later) }
  }, [])
  return null
}
