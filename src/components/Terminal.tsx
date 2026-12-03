'use client'
import { useEffect, useState } from 'react'

const LINES: { k: 'p' | 'o' | 'h'; t: string }[] = [
  { k: 'p', t: '$ techieshelp --history' },
  { k: 'o', t: '2000s–2020 the blog · 20–30k engineers a day' },
  { k: 'h', t: 'now        tools + insight · by a working architect' },
  { k: 'p', t: '$ techieshelp apps --live' },
]
const FULL = LINES.reduce((a, l) => a + l.t.length + 1, 0)

/** Typewriter terminal. Server-renders every line so it's readable without JS and by crawlers. */
export default function Terminal() {
  const [n, setN] = useState(FULL)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setN(0)
    let i = 0
    const id = setInterval(() => {
      i += 1
      setN(i)
      if (i >= FULL) clearInterval(id)
    }, 26)
    return () => clearInterval(id)
  }, [])

  let start = 0
  return (
    <div className="terminal">
      <div className="terminal-bar" aria-hidden="true"><i /><i /><i /></div>
      <div className="terminal-body">
        {LINES.map((l, idx) => {
          const s = start
          start += l.t.length + 1
          const shown = l.t.slice(0, Math.max(0, n - s))
          const active = n >= s && n < s + l.t.length + 1
          const last = idx === LINES.length - 1 && n >= FULL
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
