'use client'
import { Check, Field, OutputBox, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, OPTIONS, recommend, type Answers } from './MailboxChooser.logic'

const TOOL = 'mailbox-type-chooser'
const QS: { key: Exclude<keyof Answers, 'members'>; label: string; hint?: string }[] = [
  { key: 'replyAs', label: 'People reply from the shared address', hint: 'e.g. replies come from support@ rather than a person' },
  { key: 'sharedInbox', label: 'The team works from one inbox', hint: 'Everyone sees what’s been read, moved or dealt with' },
  { key: 'calendar', label: 'It needs a shared calendar' },
  { key: 'files', label: 'They share and co-edit files' },
  { key: 'chat', label: 'They want chat, channels and meetings' },
  { key: 'external', label: 'People outside the organisation email it' },
  { key: 'permissions', label: 'It also controls access to files, sites or mailboxes' },
  { key: 'autoMembership', label: 'Membership should follow department, office or job title' },
  { key: 'selfManaged', label: 'Owners (not IT) should manage who’s in it' },
]

export default function MailboxChooser({ query }: ToolProps) {
  const [a, set, reset] = useUrlState(DEFAULTS, query)
  const r = recommend(a)
  const best = OPTIONS[r.best]

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} onClear={() => reset(Object.fromEntries(QS.map((q) => [q.key, false])) as Partial<Answers>)} share />
      <div className="check-grid">
        {QS.map((q) => <Check key={q.key} label={q.label} hint={q.hint} checked={a[q.key]} onChange={(v) => set({ [q.key]: v } as Partial<Answers>)} />)}
      </div>
      <Field label="Roughly how many members?">{(id) => <input id={id} className="mono" inputMode="numeric" value={a.members} onChange={(e) => set({ members: Math.max(1, Number(e.target.value) || 1) })} />}</Field>

      <p className="status good" aria-live="polite"><b>{best.name}</b>{r.why[r.best].length ? ` because ${[...new Set(r.why[r.best])].join(', ')}.` : '.'}</p>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Option</th><th>Fit</th><th>Pros</th><th>Cons</th><th>Cost</th><th>Complexity</th></tr></thead>
          <tbody>
            {r.ranked.map((o, k) => (
              <tr key={o} className={k === 0 ? 'good' : r.score[o] < 0 ? 'dim' : ''}>
                <td><b>{OPTIONS[o].name}</b></td>
                <td className="mono">{k === 0 ? 'Best' : r.score[o] >= r.score[r.best] - 2 ? 'Close' : r.score[o] < 0 ? 'Poor' : 'Possible'}</td>
                <td>{OPTIONS[o].pros.join('; ')}</td>
                <td>{OPTIONS[o].cons.join('; ')}</td>
                <td>{OPTIONS[o].cost}</td>
                <td>{OPTIONS[o].complexity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <OutputBox tool={TOOL} label={`Create a ${best.name.toLowerCase()} (Exchange Online / Teams PowerShell)`} value={best.create} minRows={3} wrap />
      <p className="note">A starting point, not a rule: many teams combine a shared mailbox for customers with a Team for internal work. Licensing notes last checked Dec 2026.</p>
    </div>
  )
}
