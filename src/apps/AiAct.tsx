'use client'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps, SourceLinks } from './kit'
import { useLocalDraft } from './kit/local'
import { ANNEX_III, DEROGATION, EMPTY, LAST_CHECKED, PROHIBITED, ROLES, SAMPLE, TIER_TEXT, TRANSPARENCY, classify, obligations, record, type Answers, SOURCES } from './AiAct.logic'

const TOOL = 'eu-ai-act-classifier'

export default function AiAct(_: ToolProps) {
  const [a, setA, clear] = useLocalDraft<Answers>(TOOL, EMPTY)
  const set = (p: Partial<Answers>) => setA({ ...a, ...p })
  const toggle = (k: 'prohibited' | 'annexIII' | 'derogation' | 'transparency', v: string, on: boolean) => set({ [k]: on ? [...a[k], v] : a[k].filter((x) => x !== v) })
  const c = classify(a)
  const obs = obligations(a)
  const inScope = !c.tiers.includes('out')
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setA(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="System name">{(id) => <input id={id} value={a.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
        <Field label="Intended purpose" hint="What it does, for whom">{(id) => <input id={id} value={a.purpose} onChange={(e) => set({ purpose: e.target.value })} />}</Field>
      </div>
      <div className="field"><span className="field-label">Your role</span><Segmented label="Role" value={a.role} onChange={(v) => set({ role: v })} options={ROLES.map((r) => ({ value: r.key, label: r.label }))} /></div>
      <p className="muted" style={{ fontSize: 14, marginTop: -6 }}>{ROLES.find((r) => r.key === a.role)!.hint}. Changing its intended purpose, or putting your name on it, can make a deployer a provider.</p>

      <fieldset className="aa-step"><legend>1. Scope</legend>
        <Check label="It is an AI system: it infers from inputs how to produce predictions, content, recommendations or decisions" hint="Not fixed rules written by people" checked={a.isAi} onChange={(v) => set({ isAi: v })} />
        <Check label="It is placed on the EU market, used in the EU, or its output is used in the EU" hint="UK organisations are caught when they serve EU users" checked={a.eu} onChange={(v) => set({ eu: v })} />
        <Field label="Exclusions">{(id) => <select id={id} value={a.excluded} onChange={(e) => set({ excluded: e.target.value as Answers['excluded'] })}><option value="none">None of these</option><option value="military">Exclusively military, defence or national security</option><option value="research">Solely scientific research and development</option><option value="personal">Personal, non-professional use</option></select>}</Field>
      </fieldset>

      {inScope && (
        <>
          <fieldset className="aa-step"><legend>2. Prohibited practices (Article 5)</legend>
            {PROHIBITED.map((p) => <Check key={p.key} label={p.label} checked={a.prohibited.includes(p.key)} onChange={(v) => toggle('prohibited', p.key, v)} warn />)}
          </fieldset>
          <fieldset className="aa-step"><legend>3. High-risk</legend>
            <Check label="It is a safety component of, or is, a product under EU product safety law that needs third-party conformity assessment (Annex I: toys, lifts, medical devices, vehicles, radio equipment…)" checked={a.annexI} onChange={(v) => set({ annexI: v })} />
            <p className="muted" style={{ fontSize: 14, margin: '10px 0 4px' }}>Is it used in any of these areas (Annex III)?</p>
            {ANNEX_III.map((x) => <Check key={x.key} label={x.label} checked={a.annexIII.includes(x.key)} onChange={(v) => toggle('annexIII', x.key, v)} />)}
            {a.annexIII.length > 0 && !a.annexI && (
              <div className="aa-sub">
                <p className="muted" style={{ fontSize: 14, margin: '8px 0 4px' }}>Article 6(3): an Annex III system isn’t high-risk if it doesn’t materially influence decisions because it only…</p>
                {DEROGATION.map((d) => <Check key={d.key} label={d.label} checked={a.derogation.includes(d.key)} onChange={(v) => toggle('derogation', d.key, v)} />)}
                <Check label="It profiles people (evaluates personal aspects such as work performance, reliability, behaviour or interests)" hint="Profiling always makes an Annex III system high-risk" checked={a.profiling} onChange={(v) => set({ profiling: v })} />
              </div>
            )}
          </fieldset>
          <fieldset className="aa-step"><legend>4. Transparency (Article 50)</legend>
            {TRANSPARENCY.map((t) => <Check key={t.key} label={t.label} checked={a.transparency.includes(t.key)} onChange={(v) => toggle('transparency', t.key, v)} />)}
          </fieldset>
          <fieldset className="aa-step"><legend>5. General-purpose AI models</legend>
            <Field label="Are you releasing a general-purpose AI model (one that can be used for many tasks)?" hint="Using someone else’s model through an API doesn’t make you a GPAI provider">{(id) => <select id={id} value={a.gpai} onChange={(e) => set({ gpai: e.target.value as Answers['gpai'] })}><option value="no">No</option><option value="gpai">Yes</option><option value="systemic">Yes, with systemic risk (trained with more than 10²⁵ FLOPs, or designated)</option></select>}</Field>
          </fieldset>
        </>
      )}

      <div className="aa-result">
        {c.tiers.map((t) => <span key={t} className="mf-pill" style={{ color: TIER_TEXT[t].colour, borderColor: TIER_TEXT[t].colour, fontSize: 15 }}>{TIER_TEXT[t].label}</span>)}
      </div>
      <ul className="itb-checks">{c.reasons.map((r, i) => <li key={i} className={c.tiers.includes('prohibited') && i === 0 ? 'warn' : 'info'}>{r}</li>)}</ul>

      {obs.length > 0 && (
        <>
          <h3>What you need to do</h3>
          {obs.map((g) => (
            <div key={g.group} className="table-wrap"><table className="result compact">
              <thead><tr><th>{g.group}</th><th>When</th><th>Article</th></tr></thead>
              <tbody>{g.items.map((o, i) => <tr key={i}><td>{o.text}</td><td>{o.when}</td><td className="mono">{o.ref}</td></tr>)}</tbody>
            </table></div>
          ))}
        </>
      )}
      <OutputBox tool={TOOL} label="Assessment record (Markdown)" value={record(a)} filename="eu-ai-act-assessment.md" mime="text/markdown" minRows={12} wrap />
      <p className="note">Based on Regulation (EU) 2024/1689 as amended by the Digital Omnibus on AI (Regulation (EU) 2026/1744, in force since 27 July 2026), which moved high-risk obligations to 2 December 2027 for Annex III systems and 2 August 2028 for Annex I products. The UK has no equivalent law; UK organisations are affected when they serve the EU. A first assessment, not legal advice; last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /> Saved in this browser only. For a staff policy, see the <Link href="/apps/ai-acceptable-use-policy">AI acceptable use policy generator</Link>.</p>
    </div>
  )
}
