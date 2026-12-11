'use client'
import Link from '../../components/Link'
import { useId, useState } from 'react'
import { REPORT_REASON_LABELS } from '../reportReasons'

/**
 * "Report an outdated step" (setup guides §3.4): goes to the admin task queue through a rate-limited route.
 * Nothing is published. No account needed; the email is optional.
 */
export default function ReportStep({ guide, step, stepTitle }: { guide: string; step: string; stepTitle: string }) {
  const id = useId()
  const [reason, setReason] = useState('outdated')
  const [text, setText] = useState('')
  const [email, setEmail] = useState('')
  const [trap, setTrap] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [err, setErr] = useState('')

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setState('sending')
    setErr('')
    try {
      const r = await fetch('/api/guide-report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ guide, step, reason, text, email, website: trap }) })
      if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? 'Something went wrong. Please try again later.')
      setState('sent')
    } catch (x) {
      setErr((x as Error).message)
      setState('error')
    }
  }

  if (state === 'sent') return <p className="gd-report-thanks" role="status">Thanks: we’ll check this step and update it.</p>
  return (
    <details className="gd-report">
      <summary>Report an outdated step</summary>
      <form onSubmit={(e) => void send(e)} aria-label={`Report a problem with: ${stepTitle}`}>
        <fieldset>
          <legend className="sr-only">What’s wrong?</legend>
          <div className="gd-report-reasons">
            {Object.entries(REPORT_REASON_LABELS).map(([v, l]) => (
              <label key={v}><input type="radio" name={`${id}-reason`} value={v} checked={reason === v} onChange={() => setReason(v)} /> {l}</label>
            ))}
          </div>
        </fieldset>
        <label className="field" htmlFor={`${id}-text`}>
          <span>What did you see? (optional)</span>
          <textarea id={`${id}-text`} value={text} maxLength={500} rows={3} onChange={(e) => setText(e.target.value)} />
          <small>{500 - text.length} characters left. Please don’t include passwords, keys or personal details.</small>
        </label>
        <label className="field" htmlFor={`${id}-email`}>
          <span>Email, if you’d like a reply (optional)</span>
          <input id={`${id}-email`} type="email" value={email} maxLength={200} autoComplete="email" onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="gd-hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
        <p className="muted gd-privacy-note">We only use this to fix the guide, and your email only to reply. See our <Link href="/privacy">privacy notice</Link>.</p>
        <button type="submit" className="btn ghost sm" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send report'}</button>
        {err && <p className="st-error" role="alert">{err}</p>}
      </form>
    </details>
  )
}
