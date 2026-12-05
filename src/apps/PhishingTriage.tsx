'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { GROUPS, SIGNALS, nextSteps, ticketNote, verdict, type Answer, type Impact } from './PhishingTriage.logic'

const TOOL = 'phishing-triage-checklist'
const NONE: Impact = { clicked: false, entered: false, opened: false, replied: false, paid: false, many: false }
const SAMPLE_ANSWERS: Record<string, Answer> = { lookalike: 'yes', display: 'yes', external: 'yes', authfail: 'unsure', urgent: 'yes', credentials: 'yes', linkmismatch: 'yes', loginpage: 'yes', riskyfile: 'no', payment: 'no', verified: 'no', marketing: 'no' }

export default function PhishingTriage(_: ToolProps) {
  // Incident details stay in this page only: nothing goes in the URL or browser storage.
  const [a, setA] = useState<Record<string, Answer>>({})
  const [impact, setImpact] = useState<Impact>(NONE)
  const [meta, setMeta] = useState({ subject: '', sender: '', reporter: '', received: '' })
  const v = verdict(a)
  const answered = SIGNALS.filter((s) => a[s.key]).length

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setA(SAMPLE_ANSWERS); setImpact({ ...NONE, clicked: true }); setMeta({ subject: 'Action required: password expires today', sender: 'it-support@rnicrosoft-security.com', reporter: 'Jane Doe', received: 'today 09:14' }) }}
        onClear={() => { setA({}); setImpact(NONE); setMeta({ subject: '', sender: '', reporter: '', received: '' }) }} />

      <div className="tool-grid">
        {(['subject', 'sender', 'reporter', 'received'] as const).map((k) => (
          <Field key={k} label={{ subject: 'Subject', sender: 'Sender address', reporter: 'Reported by', received: 'Received' }[k]}>
            {(id) => <input id={id} value={meta[k]} onChange={(e) => setMeta({ ...meta, [k]: e.target.value })} spellCheck={false} />}
          </Field>
        ))}
      </div>

      {GROUPS.map((g) => (
        <details key={g} className="ca-section" open>
          <summary><span>{g}</span><small className="muted">{SIGNALS.filter((s) => s.group === g && a[s.key]).length} of {SIGNALS.filter((s) => s.group === g).length} answered</small></summary>
          <div className="ca-section-body">
            {SIGNALS.filter((s) => s.group === g).map((s) => (
              <div key={s.key} className="triage-q">
                <div>
                  <p style={{ margin: 0 }}>{s.question}</p>
                  {s.help && <small className="muted">{s.help}</small>}
                </div>
                <div className="seg" role="group" aria-label={s.question}>
                  {(['yes', 'no', 'unsure'] as const).map((x) => (
                    <button key={x} type="button" className={a[s.key] === x ? "on" : undefined} aria-pressed={a[s.key] === x} onClick={() => setA({ ...a, [s.key]: a[s.key] === x ? '' : x })}>{x === 'unsure' ? 'Not sure' : x[0].toUpperCase() + x.slice(1)}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </details>
      ))}

      <h3>What did the user do?</h3>
      <div className="tool-grid">
        <div className="field">
          <Check label="Clicked a link" checked={impact.clicked} onChange={(x) => setImpact({ ...impact, clicked: x })} />
          <Check label="Entered a password or MFA code" checked={impact.entered} onChange={(x) => setImpact({ ...impact, entered: x })} />
          <Check label="Opened an attachment" checked={impact.opened} onChange={(x) => setImpact({ ...impact, opened: x })} />
        </div>
        <div className="field">
          <Check label="Replied or sent information" checked={impact.replied} onChange={(x) => setImpact({ ...impact, replied: x })} />
          <Check label="Made or changed a payment" checked={impact.paid} onChange={(x) => setImpact({ ...impact, paid: x })} />
          <Check label="Several people received it" checked={impact.many} onChange={(x) => setImpact({ ...impact, many: x })} />
        </div>
      </div>

      <div className={`callout ${v.tone === 'bad' ? 'warning' : v.tone === 'good' ? 'tip' : 'info'}`} aria-live="polite">
        <strong>{v.label}{v.type ? `: ${v.type}` : ''}</strong>
        {v.label === 'Not enough information' ? <span>Answer a few more questions ({answered} so far).</span> : (
          <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{v.reasons.slice(0, 6).map((r) => <li key={r}>{r}</li>)}</ul>
        )}
      </div>
      {v.label !== 'Not enough information' && (
        <>
          <h3>Next steps</h3>
          <ol style={{ paddingLeft: 22 }}>{nextSteps(v, impact).map((x) => <li key={x} style={{ marginBottom: 6 }}>{x}</li>)}</ol>
          <OutputBox tool={TOOL} label="Ticket note" value={ticketNote(v, a, impact, meta)} filename="phishing-triage.txt" minRows={10} wrap />
        </>
      )}
      <p className="note">A guide for helpdesk and security teams, not a replacement for your mail filtering or incident response process. The sender is defanged in the ticket note so it can’t be clicked. Nothing you enter leaves this page.</p>
    </div>
  )
}
