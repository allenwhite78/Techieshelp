'use client'
import { useMemo, useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, ToolBar, useUrlState, type ToolProps } from './kit'
import { CATS, TEMPLATES, fill, missing, search } from './PromptLib.data'
import { DEFAULT_OPTS, find } from './Redactor.logic'

const TOOL = 'it-prompt-library'
const SAMPLE = { context: 'Staff at one site can’t sign in to the VPN since 09:00; other sites are fine', platform: 'Windows 11 clients, Always On VPN (IKEv2)', log: 'RasClient 20227: The user dialed a connection named Contoso AOVPN which has failed. The error code returned on failure is 809.\nRasClient 20227: … error code 809.\nIKEEXT 4653: An IPsec main mode negotiation failed. Failure point: Local computer. Failure reason: No response from peer.' }

export default function PromptLib({ query }: ToolProps) {
  const [s, set] = useUrlState({ t: 'inc-summary', q: '', cat: '' }, query)
  // What you type into the fields stays in this page only.
  const [values, setValues] = useState<Record<string, string>>({})
  const list = search(s.q, s.cat)
  const t = TEMPLATES.find((x) => x.id === s.t) ?? TEMPLATES[0]
  const prompt = fill(t, values)
  const miss = missing(t, values)
  const sensitive = useMemo(() => {
    const text = Object.values(values).join('\n')
    if (!text.trim()) return []
    const hits = find(text, { ...DEFAULT_OPTS, cats: ['privkey', 'secret', 'email', 'ip', 'host', 'user', 'card', 'ni'] }, [], [])
    return [...new Set(hits.map((h) => ({ privkey: 'a private key', secret: 'a password, key or token', email: 'email addresses', ip: 'IP addresses', host: 'hostnames', user: 'usernames', card: 'a card number', ni: 'a National Insurance number' } as Record<string, string>)[h.cat]))]
  }, [values])
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { set({ t: 'log-triage', q: '', cat: '' }); setValues(SAMPLE) }} onClear={() => setValues({})} share />
      <div className="pl-layout">
        <aside className="pl-list">
          <input aria-label="Search prompts" placeholder="Search prompts…" value={s.q} onChange={(e) => set({ q: e.target.value })} />
          <div className="pl-cats">
            <button type="button" className={`pl-cat${!s.cat ? ' on' : ''}`} onClick={() => set({ cat: '' })}>All</button>
            {CATS.map((c) => <button key={c} type="button" className={`pl-cat${s.cat === c ? ' on' : ''}`} onClick={() => set({ cat: c })}>{c}</button>)}
          </div>
          <ul>
            {list.map((x) => <li key={x.id}><button type="button" className={x.id === t.id ? 'on' : ''} onClick={() => { set({ t: x.id }); setValues({}) }}><b>{x.title}</b><small>{x.desc}</small></button></li>)}
            {!list.length && <li className="muted">No prompts match.</li>}
          </ul>
        </aside>
        <div className="pl-main">
          <h3 style={{ marginTop: 0 }}>{t.title}</h3>
          <p className="muted" style={{ fontSize: 14 }}>{t.desc}</p>
          <div className="bc-tool">
            {t.fields.map((f) => <Field key={f.key} label={f.label + (f.optional ? ' (optional)' : '')}>{(id) => f.long ? <textarea id={id} rows={5} className="mono" value={values[f.key] ?? ''} placeholder={f.ph} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} spellCheck={false} /> : <input id={id} value={values[f.key] ?? ''} placeholder={f.ph} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />}</Field>)}
          </div>
          {sensitive.length > 0 && <ul className="vram-warn"><li>Your text seems to contain {sensitive.join(', ')}. Check your AI policy, or clean it with the <Link href="/apps/ai-paste-redactor">Safe-to-Paste Redactor</Link> first.</li></ul>}
          {miss.length > 0 && <p className="muted" style={{ fontSize: 14 }}>Still to fill in: {miss.join(', ')}.</p>}
          <OutputBox tool={TOOL} label="Prompt" value={prompt} filename={`${t.id}-prompt.txt`} minRows={12} wrap />
        </div>
      </div>
      <p className="note">These prompts work with any capable assistant. Each one gives the model a role, the exact format you want, and limits such as length and “don’t invent details”, which matter more than clever wording. Always check the output before you use it. The text you enter stays in this page and isn’t saved; only the chosen prompt is in the link.</p>
    </div>
  )
}
