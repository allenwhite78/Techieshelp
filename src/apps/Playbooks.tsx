'use client'
import { useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { PLAYBOOKS } from './Playbooks.data'

const TOOL = 'incident-response-playbooks'
type Entry = { at: string; text: string; step?: string }
type Draft = { playbook: string; incident: string; done: Record<string, string>; log: Entry[] }
const EMPTY: Draft = { playbook: 'm365', incident: '', done: {}, log: [] }
const stamp = () => new Date().toISOString().replace('T', ' ').slice(0, 19) + 'Z'

export default function Playbooks(_: ToolProps) {
  // Incident details are sensitive: kept in this browser only.
  const [d, setD, clear] = useLocalDraft<Draft>('ir-playbook', EMPTY)
  const [note, setNote] = useState('')
  const [armed, setArmed] = useState(false)
  const pb = PLAYBOOKS.find((p) => p.id === d.playbook) ?? PLAYBOOKS[0]
  const steps = pb.phases.flatMap((p) => p.steps)
  const done = steps.filter((s) => d.done[s.id]).length
  const toggle = (id: string, text: string) => setD((x) => {
    const on = !x.done[id]
    const doneMap = { ...x.done }
    if (on) doneMap[id] = stamp(); else delete doneMap[id]
    return { ...x, done: doneMap, log: [...x.log, { at: stamp(), text: `${on ? 'Done' : 'Re-opened'}: ${text}`, step: id }] }
  })
  const addNote = () => { if (!note.trim()) return; setD((x) => ({ ...x, log: [...x.log, { at: stamp(), text: note.trim() }] })); setNote('') }
  const report = [
    `# Incident: ${d.incident.trim() || pb.name}`, '', `Playbook: ${pb.name}`, `Progress: ${done}/${steps.length} steps`, '',
    '## Timeline (UTC)', '', ...d.log.map((e) => `- ${e.at}: ${e.text}`), '',
    '## Outstanding', '', ...steps.filter((s) => !d.done[s.id]).map((s) => `- [ ] ${s.text}`), '',
  ].join('\n')

  return (
    <div className="tool">
      <ToolBar tool={TOOL}>
        <button type="button" className={`btn ${armed ? 'primary' : 'ghost'} sm`} onClick={() => { if (armed) { clear(); setArmed(false) } else { setArmed(true); setTimeout(() => setArmed(false), 4000) } }}>{armed ? 'Click again to delete this incident' : 'Clear incident'}</button>
      </ToolBar>
      <Segmented label="Playbook" value={pb.id} onChange={(playbook) => setD((x) => ({ ...x, playbook }))} options={PLAYBOOKS.map((p) => ({ value: p.id, label: p.name }))} />
      <p className="muted">{pb.summary}</p>
      <Field label="Incident reference (optional)">{(id) => <input id={id} value={d.incident} onChange={(e) => setD((x) => ({ ...x, incident: e.target.value }))} placeholder="INC-2026-0142: finance mailbox compromise" />}</Field>
      <div className="callout tip" aria-live="polite"><strong>{done} of {steps.length} steps done</strong>Ticking a step records the time in the timeline below. Everything is saved in this browser only.</div>

      {pb.phases.map((ph) => (
        <section key={ph.name} style={{ marginTop: 16 }}>
          <h3 style={{ marginBottom: 8 }}>{ph.name}</h3>
          <div style={{ display: 'grid', gap: 8 }}>
            {ph.steps.map((s) => (
              <div key={s.id} className="err-card" style={{ gap: 6, opacity: d.done[s.id] ? 0.7 : 1 }}>
                <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <input type="checkbox" checked={!!d.done[s.id]} onChange={() => toggle(s.id, s.text)} style={{ marginTop: 4, width: 18, height: 18 }} />
                  <span><strong style={{ fontWeight: 600, textDecoration: d.done[s.id] ? 'line-through' : 'none' }}>{s.text}</strong>{d.done[s.id] && <span className="mono muted" style={{ fontSize: 12 }}> · {d.done[s.id]}</span>}
                    {s.detail && <div className="muted" style={{ fontSize: 14 }}>{s.detail}</div>}</span>
                </label>
                {s.cmd && <details><summary className="muted" style={{ fontSize: 13, cursor: 'pointer' }}>Commands</summary><pre className="rx-out" style={{ marginTop: 6 }}>{s.cmd}</pre></details>}
              </div>
            ))}
          </div>
        </section>
      ))}

      <h3>Timeline</h3>
      <div style={{ display: 'flex', gap: 8 }}>
        <input aria-label="Add a note to the timeline" value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addNote()} placeholder="e.g. Called insurer, case 77812" style={{ flex: 1 }} />
        <button type="button" className="btn ghost sm" onClick={addNote}>Add</button>
      </div>
      <OutputBox tool={TOOL} label="Incident timeline (Markdown)" value={d.log.length ? report : ''} filename="incident-timeline.md" mime="text/markdown" minRows={6} />
      <p className="note">General guidance for common incidents, not legal advice or a replacement for your own incident response plan. Replace example names before running commands. Times are UTC. Data stays in this browser; export the timeline and clear it when you’re done.</p>
    </div>
  )
}
