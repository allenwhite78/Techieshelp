'use client'
import { useState } from 'react'
import { useAllFormFields, useDocumentInfo } from '@payloadcms/ui'

/**
 * The "Freshness" panel on a guide's edit screen (setup guides §3.3): current state, signals and a
 * "Mark reviewed" button. Admin-only; nothing here is ever shown on the public site.
 */
const TONE: Record<string, string> = { fresh: '#3f9b5b', due: '#8a8f98', needsReview: '#c58a1d', broken: '#c2410c' }
const LABEL: Record<string, string> = { fresh: 'Fresh', due: 'Review due', needsReview: 'Needs review', broken: 'Broken' }

export function FreshnessPanel() {
  const { id } = useDocumentInfo()
  const [fields] = useAllFormFields()
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const state = String(fields['freshness.state']?.value ?? 'fresh')
  const checked = fields['freshness.lastCheckedAt']?.value as string | undefined
  const reviewed = fields.lastReviewedAt?.value as string | undefined
  const rows = Number(fields['freshness.signals']?.value ?? 0)
  const signals = Array.from({ length: rows }, (_, i) => ({
    step: fields[`freshness.signals.${i}.stepKey`]?.value as string | undefined,
    signal: fields[`freshness.signals.${i}.signal`]?.value as string,
    severity: fields[`freshness.signals.${i}.severity`]?.value as string,
    detail: fields[`freshness.signals.${i}.detail`]?.value as string | undefined,
  }))

  const mark = async () => {
    if (!id) return
    setBusy(true)
    setMsg('')
    try {
      const r = await fetch(`/api/guides/${id}/mark-reviewed`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ notes }) })
      const j = (await r.json()) as { ok?: boolean; closedTasks?: number; error?: string }
      if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`)
      setMsg(`Marked reviewed. ${j.closedTasks ?? 0} open task(s) closed. Reload to see the new review date.`)
    } catch (e) {
      setMsg(`Couldn’t mark reviewed: ${(e as Error).message}`)
    }
    setBusy(false)
  }

  if (!id) return <p style={{ opacity: 0.7 }}>Save the guide first. The weekly freshness check starts once it’s published.</p>
  return (
    <div style={{ border: '1px solid var(--theme-elevation-150)', borderRadius: 6, padding: 16, marginBottom: 24 }}>
      <h3 style={{ margin: '0 0 8px' }}>Freshness</h3>
      <p style={{ margin: '0 0 8px' }}>
        <strong style={{ color: TONE[state] ?? 'inherit' }}>{LABEL[state] ?? state}</strong>
        {checked ? ` · last checked ${new Date(checked).toLocaleString('en-GB')}` : ' · not checked yet'}
        {reviewed ? ` · last reviewed ${new Date(reviewed).toLocaleDateString('en-GB')}` : ' · never reviewed'}
      </p>
      {signals.length > 0 ? (
        <ul style={{ margin: '0 0 12px', paddingLeft: 18 }}>
          {signals.map((s, i) => <li key={i}><strong>{s.severity}</strong> · {s.signal}{s.step ? ` · step ${s.step}` : ''}{s.detail ? `: ${s.detail}` : ''}</li>)}
        </ul>
      ) : <p style={{ margin: '0 0 12px', opacity: 0.7 }}>No signals.</p>}
      <p style={{ margin: '0 0 12px' }}><a href={`/admin/collections/improvement-tasks?where[guide][equals]=${id}&where[status][in][0]=open&where[status][in][1]=inProgress`}>Open tasks for this guide →</a></p>
      <label style={{ display: 'block', marginBottom: 8 }}>
        Review notes (optional): what you checked it against
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} style={{ width: '100%', marginTop: 4 }} maxLength={4000} />
      </label>
      <button type="button" className="btn btn--style-primary btn--size-small" onClick={() => void mark()} disabled={busy}>{busy ? 'Saving…' : 'Mark reviewed'}</button>
      {msg && <p role="status" style={{ marginTop: 8 }}>{msg}</p>}
    </div>
  )
}
