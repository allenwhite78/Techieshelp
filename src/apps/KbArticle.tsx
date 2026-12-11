'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, SAMPLE, checks, html, lines, markdown, plain, readability, type Article, type Audience } from './KbArticle.logic'

const TOOL = 'kb-article-builder'

export default function KbArticle(_: ToolProps) {
  // Articles can mention internal systems, so drafts stay in this browser.
  const [a, setA, clear] = useLocalDraft<Article>(TOOL, EMPTY)
  const [out, setOut] = useState<'md' | 'html' | 'txt'>('md')
  const set = (x: Partial<Article>) => setA({ ...a, ...x })
  const area = (k: keyof Article, label: string, hint: string, rows = 3, ph = '') => (
    <Field label={label} hint={hint}>{(id) => <textarea id={id} rows={rows} value={String(a[k])} placeholder={ph} onChange={(e) => set({ [k]: e.target.value } as Partial<Article>)} />}</Field>
  )
  const tips = checks(a)
  const r = readability([a.title, ...lines(a.symptoms), a.cause, ...lines(a.steps), a.workaround, a.verify].join('. '))
  const value = out === 'md' ? markdown(a) : out === 'html' ? html(a) : plain(a)

  return (
    <div className="tool bc-tool">
      <ToolBar tool={TOOL} onSample={() => setA(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <div>
          <Field label="Title" hint="The symptom in the reader’s words.">{(id) => <input id={id} value={a.title} placeholder="Outlook keeps asking for my password" onChange={(e) => set({ title: e.target.value })} />}</Field>
          <div className="field"><span className="field-label">Written for</span>
            <Segmented label="Written for" value={a.audience} onChange={(v) => set({ audience: v as Audience })} options={[{ value: 'user', label: 'Staff (self-service)' }, { value: 'it', label: 'IT teams' }]} />
          </div>
          <Field label="Service or product">{(id) => <input id={id} value={a.service} placeholder="Email (Microsoft 365)" onChange={(e) => set({ service: e.target.value })} />}</Field>
          {area('symptoms', 'Symptoms', 'What people see, one per line.', 3)}
          {area('errors', 'Exact error message', 'Paste it as shown; one per line.', 2)}
          {area('environment', 'Applies to', 'Versions, devices or locations, one per line.', 2)}
          {area('cause', 'Cause', 'Why it happens, in a sentence or two.', 2)}
        </div>
        <div>
          {area('steps', 'Resolution steps', 'One action per line, starting with a verb.', 7, 'Close Outlook\nOpen Credential Manager')}
          {area('verify', 'How to check it worked', '', 2)}
          {area('workaround', 'Workaround', 'What to do in the meantime, if anything.', 2)}
          {area('keywords', 'Keywords', 'Other words people search with, separated by commas.', 2)}
          {area('related', 'Related links', 'One per line.', 2)}
          <div className="tool-grid">
            <Field label="Owner">{(id) => <input id={id} value={a.owner} placeholder="Service Desk" onChange={(e) => set({ owner: e.target.value })} />}</Field>
            <Field label="Review every (months)">{(id) => <input id={id} className="mono" type="number" min={1} max={36} value={a.reviewMonths} onChange={(e) => set({ reviewMonths: Math.min(36, Math.max(1, Number(e.target.value) || 12)) })} />}</Field>
          </div>
        </div>
      </div>

      <div className="stat-row">
        <div className="stat"><span>Reading ease</span><strong className={r.words > 20 && r.flesch < (a.audience === 'user' ? 60 : 40) ? 'bad' : ''}>{r.words ? r.flesch : '–'}</strong></div>
        <div className="stat"><span>Words per sentence</span><strong>{r.words ? r.wps : '–'}</strong></div>
        <div className="stat"><span>Steps</span><strong>{lines(a.steps).length}</strong></div>
        <div className="stat"><span>Words</span><strong>{r.words}</strong></div>
      </div>
      <p className="note">Reading ease is the Flesch score: 60 to 70 is plain English, below 30 is hard going.</p>

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((t, i) => <li key={i} className={t.level}>{t.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'md', label: 'Markdown' }, { value: 'html', label: 'HTML (ServiceNow, Confluence)' }, { value: 'txt', label: 'Plain text (for a ticket reply)' }]} />
      </div>
      <OutputBox tool={TOOL} label={out === 'md' ? 'Markdown' : out === 'html' ? 'HTML' : 'Plain text'} value={value} filename={out === 'md' ? 'kb-article.md' : out === 'html' ? 'kb-article.html' : 'kb-article.txt'} mime={out === 'md' ? 'text/markdown' : out === 'html' ? 'text/html' : 'text/plain'} minRows={12} />
      <p className="note">The structure follows Knowledge-Centered Service: issue, environment, resolution, cause. Runs in your browser; drafts are kept only on this device.</p>
      <p className="note">Related: turn a recurring problem into a <Link href="/apps/root-cause-worksheet">root cause worksheet</Link>, or list the service in a <Link href="/apps/service-catalogue-entry">catalogue entry</Link>.</p>
    </div>
  )
}
