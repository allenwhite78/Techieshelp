'use client'
import { useEffect, useMemo, useState } from 'react'

export type TermLine = { k: 'p' | 'o' | 'h'; t: string }

/** Typewriter terminal. Server-renders every line so it's readable without JS and by crawlers. */
export default function Terminal({ lines }: { lines: TermLine[] }) {
  const full = useMemo(() => lines.reduce((a, l) => a + l.t.length + 1, 0), [lines])
  const [n, setN] = useState(full)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setN(0)
    let i = 0
    const id = setInterval(() => {
      i += 1
      setN(i)
      if (i >= full) clearInterval(id)
    }, 24)
    return () => clearInterval(id)
  }, [full])

  const starts = lines.map((_, i) => lines.slice(0, i).reduce((a, l) => a + l.t.length + 1, 0))
  return (
    <div className="terminal">
      <div className="terminal-bar" aria-hidden="true"><i /><i /><i /></div>
      <div className="terminal-body">
        {lines.map((l, idx) => {
          const s = starts[idx]
          const shown = l.t.slice(0, Math.max(0, n - s))
          const active = n >= s && n < s + l.t.length + 1
          const last = idx === lines.length - 1 && n >= full
          return (
            <div key={idx} className={l.k} style={{ minHeight: '1.6em', whiteSpace: 'pre-wrap' }}>
              <span className="sr-only">{l.t}</span>
              <span aria-hidden="true">{shown}</span>
              {(active || last) && <span className="tcursor" aria-hidden="true" />}
            </div>
          )
        })}
      </div>
    </div>
  )
}
