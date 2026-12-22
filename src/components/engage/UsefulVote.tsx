'use client'
import Link from '../Link'
import { useEffect, useId, useState } from 'react'
import { AUDIENCES } from '@/lib/audiences'
import { DOWN_REASONS, type ItemType } from '@/lib/engage'
import { track } from '@/lib/track'
import { getVote, setVote, storageOk } from './storage'

type Stage = 'ask' | 'role' | 'feedback' | 'thanks' | 'done'

function send(body: Record<string, unknown>) {
  return fetch('/api/engage/vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: true }).catch(() => undefined)
}

/**
 * "Was this useful? 👍 / 👎" (engagement handoff §2). One vote per item per browser, changeable once.
 * Counts are never shown here; 👎 asks what was missing and becomes an improvement task for the editor.
 */
export default function UsefulVote({ itemType, itemId }: { itemType: ItemType; itemId: string }) {
  const [ready, setReady] = useState(false)
  const [stage, setStage] = useState<Stage>('ask')
  const [vote, setV] = useState<{ value: 1 | -1; changed?: boolean } | null>(null)
  const [reason, setReason] = useState<string>('')
  const [text, setText] = useState('')
  const [role, setRole] = useState<string>('')
  const ids = useId()

  useEffect(() => {
    if (!storageOk()) return
    const v = getVote(itemType, itemId)
    setV(v)
    if (v) setStage('done')
    setReady(true)
  }, [itemType, itemId])

  // The About panel's "Report a problem" link (#report-a-problem) opens the feedback form straight away.
  useEffect(() => {
    const open = () => {
      if (window.location.hash !== '#report-a-problem') return
      setReady(true)
      setStage('feedback')
      requestAnimationFrame(() => document.getElementById('report-a-problem')?.scrollIntoView({ block: 'center' }))
    }
    open()
    window.addEventListener('hashchange', open)
    return () => window.removeEventListener('hashchange', open)
  }, [])

  if (!ready) return null

  const cast = (value: 1 | -1) => {
    const changedFrom = vote && vote.value !== value ? vote.value : undefined
    const next = { value, changed: Boolean(changedFrom) || vote?.changed }
    setV(next)
    setVote(itemType, itemId, next)
    send({ kind: 'vote', itemType, itemId, value, changedFrom })
    track('useful_vote', { item_type: itemType, value })
    setStage(value === 1 ? 'role' : 'feedback')
  }
  const sendRole = (r: string) => {
    setRole(r)
    send({ kind: 'role', itemType, itemId, role: r })
    track('useful_vote', { item_type: itemType, value: 1, role: r })
    setStage('thanks')
  }
  const sendFeedback = (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason) return
    send({ kind: 'feedback', itemType, itemId, reason, text: text.slice(0, 500), role: role || undefined, website: (e.target as HTMLFormElement).website?.value })
    setStage('thanks')
  }

  return (
    <section className="useful-vote" id="report-a-problem" aria-labelledby={`${ids}-h`}>
      {stage === 'ask' && (
        <div className="uv-row">
          <h2 className="uv-q" id={`${ids}-h`}>Was this useful?</h2>
          <button type="button" className="uv-btn" aria-pressed="false" onClick={() => cast(1)}><span aria-hidden="true">👍</span> Yes</button>
          <button type="button" className="uv-btn" aria-pressed="false" onClick={() => cast(-1)}><span aria-hidden="true">👎</span> No</button>
        </div>
      )}
      {stage === 'role' && (
        <div>
          <h2 className="uv-q" id={`${ids}-h`}>Thanks! What best describes you?</h2>
          <div className="uv-chips" role="group" aria-label="Your role (optional)">
            {AUDIENCES.map((a) => (
              <button key={a.value} type="button" className="chip uv-chip" onClick={() => sendRole(a.value)}>{a.label}</button>
            ))}
            <button type="button" className="uv-skip" onClick={() => setStage('thanks')}>Skip</button>
          </div>
        </div>
      )}
      {stage === 'feedback' && (
        <form onSubmit={sendFeedback}>
          <h2 className="uv-q" id={`${ids}-h`}>What’s wrong or missing?</h2>
          <fieldset className="uv-chips">
            <legend className="sr-only">Reason</legend>
            {DOWN_REASONS.map((r) => (
              <label key={r.value} className={`chip uv-chip${reason === r.value ? ' on' : ''}`}>
                <input type="radio" name="reason" value={r.value} checked={reason === r.value} onChange={() => setReason(r.value)} className="sr-only" />
                {r.label}
              </label>
            ))}
          </fieldset>
          <label className="uv-label" htmlFor={`${ids}-t`}>Tell us more (optional)</label>
          <textarea id={`${ids}-t`} className="uv-text" maxLength={500} rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Don’t include passwords, names or anything personal." />
          <span className="uv-count">{500 - text.length} characters left</span>
          <p className="uv-privacy">
            We keep what you send only to fix this page, and we don’t store your IP address with it. <Link href="/privacy#what-our-server-receives">Privacy notice</Link>
          </p>
          <fieldset className="uv-chips">
            <legend className="uv-label">What best describes you? (optional)</legend>
            {AUDIENCES.map((a) => (
              <label key={a.value} className={`chip uv-chip${role === a.value ? ' on' : ''}`}>
                <input type="radio" name="role" value={a.value} checked={role === a.value} onChange={() => setRole(a.value)} className="sr-only" />
                {a.label}
              </label>
            ))}
          </fieldset>
          {/* Honeypot: hidden from people and screen readers */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="uv-hp" />
          <div className="uv-row">
            <button type="submit" className="btn sm" disabled={!reason}>Send</button>
            <button type="button" className="uv-skip" onClick={() => setStage('thanks')}>Skip</button>
          </div>
        </form>
      )}
      {stage === 'thanks' && <p className="uv-done" role="status">Thanks for the feedback.</p>}
      {stage === 'done' && vote && (
        <p className="uv-done">
          {vote.value === 1 ? 'You found this useful' : 'You told us this wasn’t useful'}
          {!vote.changed && (
            <>
              {' · '}
              <button type="button" className="uv-skip" onClick={() => cast(vote.value === 1 ? -1 : 1)}>change</button>
            </>
          )}
        </p>
      )}
    </section>
  )
}
