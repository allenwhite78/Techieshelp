'use client'
import { Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { ITEMS, PRIORITY_LABEL, SECTIONS, actions, answered, score, sectionScores, toMarkdown, verdict, type Answer, type Answers } from './CopilotReadiness.logic'

const TOOL = 'copilot-readiness-checklist'
const CHOICES: [Exclude<Answer, ''>, string][] = [['yes', 'Yes'], ['partial', 'Partly'], ['no', 'No'], ['unknown', 'Not sure']]
const SAMPLE: Answers = { base: 'yes', entra: 'yes', onedrive: 'partial', apps: 'yes', clients: 'partial', network: 'unknown', mfa: 'yes', devices: 'partial', guests: 'no', admins: 'partial', everyone: 'no', links: 'no', sam: 'no', labels: 'partial', aup: 'no', pilot: 'yes' }

export default function CopilotReadiness(_: ToolProps) {
  // Your security posture stays in this browser only.
  const [st, setSt, clear] = useLocalDraft<{ org: string; a: Answers }>('copilot-ready', { org: '', a: {} })
  const a = st.a
  const setAnswer = (id: string, v: Answer) => setSt((x) => ({ ...x, a: { ...x.a, [id]: x.a[id] === v ? '' : v } }))
  const v = verdict(a)
  const acts = actions(a).filter((i) => a[i.id])

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setSt({ org: 'Contoso', a: SAMPLE })} onClear={clear} />
      <Field label="Organisation" hint="Optional, for the report title">{(id) => <input id={id} value={st.org} onChange={(e) => setSt((x) => ({ ...x, org: e.target.value }))} style={{ maxWidth: 360 }} />}</Field>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Readiness</span><span className="stat-value mono">{score(a)}%</span></div>
        {sectionScores(a).map((s) => <div key={s.section} className="stat"><span className="stat-label">{s.section}</span><span className="stat-value mono">{s.score}%</span></div>)}
      </div>
      <div className={`callout ${v.tone}`} role="status"><strong>{answered(a)} of {ITEMS.length} answered</strong>{v.label}</div>

      {SECTIONS.map((sec) => {
        const items = ITEMS.filter((i) => i.section === sec)
        return (
          <details key={sec} className="ca-section" open={sec === SECTIONS[0]}>
            <summary><span>{sec}</span><small className="muted">{items.filter((i) => a[i.id]).length} of {items.length} answered</small></summary>
            <div className="ca-section-body">
              {items.map((i) => (
                <div key={i.id} className="triage-q">
                  <div>
                    <p style={{ margin: 0 }}>{i.priority === 'blocker' && <><span className="chip beta">Blocker</span>{' '}</>}{i.q}</p>
                    <small className="muted">{i.why}</small>
                  </div>
                  <div className="seg" role="group" aria-label={i.q}>
                    {CHOICES.map(([k, l]) => <button key={k} type="button" className={a[i.id] === k ? 'on' : undefined} aria-pressed={a[i.id] === k} onClick={() => setAnswer(i.id, k)}>{l}</button>)}
                  </div>
                </div>
              ))}
            </div>
          </details>
        )
      })}

      {acts.length > 0 && <>
        <h3>Action plan</h3>
        <ol style={{ paddingLeft: 28, lineHeight: 1.6 }}>
          {acts.map((i) => <li key={i.id}><strong>{PRIORITY_LABEL[i.priority]}:</strong> {i.fix}</li>)}
        </ol>
      </>}
      <OutputBox tool={TOOL} label="Report (Markdown)" value={toMarkdown(a, st.org)} filename="copilot-readiness.md" mime="text/markdown" minRows={10} />
      <p className="note">
        Copilot only shows people what they can already open, so most of the work is fixing permissions and labels you should fix anyway. The action plan lists only questions you’ve answered; unanswered ones count as not done in the score.
        Based on Microsoft’s Copilot setup and deployment guidance, December 2026. Your answers are saved in this browser only.
      </p>
    </div>
  )
}
