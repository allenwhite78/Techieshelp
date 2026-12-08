'use client'
import { useEffect, useRef } from 'react'
import type { Decision } from './types'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Minimal, safe JSON colouring: keys, strings, numbers and literals. Text is escaped first. */
function colour(line: string, lang: 'json' | 'text'): string {
  const e = esc(line)
  if (lang !== 'json') return e
  return e
    .replace(/("(?:[^"\\]|\\.)*")(\s*:)/g, '<span class="k">$1</span>$2')
    .replace(/(:\s*|\[\s*|,\s*)("(?:[^"\\]|\\.)*")/g, '$1<span class="s">$2</span>')
    .replace(/\b(true|false|null)\b/g, '<span class="l">$1</span>')
}

/**
 * The read-only code panel for decision walkthroughs: the policy document for the current step, with the lines
 * that decide it highlighted and scrolled into view.
 */
export default function CodePanel({ decision, stepId }: { decision: Decision; stepId: string }) {
  const at = decision.code[stepId]
  const doc = decision.documents.find((d) => d.id === at?.doc) ?? null
  const ref = useRef<HTMLPreElement>(null)
  useEffect(() => {
    ref.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [stepId])
  return (
    <aside className="wt-code" aria-label="Policy documents">
      <div className="wt-code-tabs" role="list">
        {decision.documents.map((d) => <span key={d.id} role="listitem" className={d.id === doc?.id ? 'on' : ''}>{d.title}</span>)}
      </div>
      {doc ? (
        <pre ref={ref} tabIndex={0} aria-label={`${doc.title}${at?.lines ? `, lines ${at.lines[0]} to ${at.lines[1]} highlighted` : ''}`}>
          {doc.code.split('\n').map((l, i) => {
            const on = at?.lines && i + 1 >= at.lines[0] && i + 1 <= at.lines[1]
            return <span key={i} className={on ? 'on' : ''}><i aria-hidden="true">{i + 1}</i><code dangerouslySetInnerHTML={{ __html: colour(l, doc.lang) || ' ' }} />{'\n'}</span>
          })}
        </pre>
      ) : (
        <p className="muted wt-code-empty">No policy document decides this step.</p>
      )}
      <p className="wt-code-src"><a href={decision.source.url} target="_blank" rel="noopener">{decision.source.title} ↗</a></p>
    </aside>
  )
}
