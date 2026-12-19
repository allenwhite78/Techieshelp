'use client'
import { useMemo, useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, ToolBar, useDebounced, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { CATS, DEFAULT_OPTS, SAMPLE, possibleNames, redact, restore, type Cat, type Options } from './Redactor.logic'

const TOOL = 'ai-paste-redactor'
const HUE: Partial<Record<Cat, string>> = { privkey: 'var(--rose)', secret: 'var(--rose)', email: 'var(--cyan)', ip: 'var(--amber)', ipv6: 'var(--amber)', mac: 'var(--amber)', host: 'var(--violet)', user: 'var(--lime)', term: 'var(--lime)' }
type Settings = Options & { terms: string; domains: string }
const lines = (s: string) => s.split(/[\n,]/).map((x) => x.trim()).filter(Boolean)

export default function Redactor(_: ToolProps) {
  // Your terms and domains are remembered in this browser. The text you paste and the mapping are
  // never stored: they disappear when you leave the page.
  const [st, setSt, clearSettings] = useLocalDraft<Settings>(TOOL, { ...DEFAULT_OPTS, terms: '', domains: '' })
  const [text, setText] = useState('')
  const [reply, setReply] = useState('')
  const [reveal, setReveal] = useState(false)
  const [view, setView] = useState<'text' | 'preview'>('preview')
  const set = (p: Partial<Settings>) => setSt({ ...st, ...p })
  const deb = useDebounced(text, 150)
  const res = useMemo(() => redact(deb, st, lines(st.terms), lines(st.domains)), [deb, st])
  const suggestions = useMemo(() => possibleNames(res.text).filter((n) => !lines(st.terms).some((t) => t.toLowerCase() === n.toLowerCase())), [res.text, st.terms])
  const back = useMemo(() => restore(reply, res.items), [reply, res.items])
  const total = res.items.reduce((a, b) => a + b.count, 0)

  const preview = useMemo(() => {
    const parts: React.ReactNode[] = []
    let pos = 0
    res.spans.forEach((sp, i) => {
      parts.push(res.text.slice(pos, sp.start))
      parts.push(<mark key={i} style={{ '--rc': HUE[sp.cat] ?? 'var(--muted)' } as React.CSSProperties}>{sp.placeholder}</mark>)
      pos = sp.end
    })
    parts.push(res.text.slice(pos))
    return parts
  }, [res])

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setText(SAMPLE); setReply('') }} onClear={() => { setText(''); setReply('') }} />
      <Field label="Text to clean" hint="Logs, configs, emails, error messages. Nothing is uploaded or saved.">{(id) => <textarea id={id} rows={10} className="mono" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} placeholder="Paste here…" />}</Field>

      <details className="mb-small">
        <summary>What to redact ({st.cats.length} of {CATS.length} types)</summary>
        <div className="rd-cats">
          {CATS.map((c) => <Check key={c.key} label={c.label} hint={c.hint} checked={st.cats.includes(c.key)} onChange={(v) => set({ cats: v ? [...st.cats, c.key] : st.cats.filter((x) => x !== c.key) })} />)}
        </div>
        <Check label="Keep loopback addresses and masks (127.0.0.1, 255.255.255.0)" checked={st.keepLocal} onChange={(v) => set({ keepLocal: v })} />
        <Check label="Keep well-known public domains (microsoft.com, github.com…) and example.com" checked={st.keepPublic} onChange={(v) => set({ keepPublic: v })} />
      </details>
      <div className="tool-grid bc-tool">
        <Field label="Your own terms" hint="Names, company, server and project names; one per line or comma-separated. Remembered in this browser.">{(id) => <textarea id={id} rows={3} value={st.terms} onChange={(e) => set({ terms: e.target.value })} placeholder="Contoso&#10;LT-0458" />}</Field>
        <Field label="Your domains" hint="Every host under these is redacted, including subdomains">{(id) => <textarea id={id} rows={3} className="mono" value={st.domains} onChange={(e) => set({ domains: e.target.value })} placeholder="contoso.com&#10;corp.contoso.local" />}</Field>
      </div>
      <div className="field"><span className="field-label">Placeholders</span>
        <Segmented label="Placeholder style" value={st.style} onChange={(v) => set({ style: v })} options={[{ value: 'tag', label: '[IP_1], [HOST_1]: obvious' }, { value: 'shape', label: '10.99.0.1, host1.example.internal: keeps the shape' }]} />
      </div>

      {text && (
        <>
          <div className="stat-row">
            <div className="stat"><span className="stat-label">Replaced</span><span className="stat-value mono">{total}</span></div>
            <div className="stat"><span className="stat-label">Distinct values</span><span className="stat-value mono">{res.items.length}</span></div>
            {([['secret', 'Secrets'], ['ip', 'IP addresses'], ['host', 'Hostnames'], ['email', 'Emails']] as [Cat, string][]).map(([c, label]) => <div key={c} className="stat"><span className="stat-label">{label}</span><span className="stat-value mono">{(res.counts[c] ?? 0) + (c === 'secret' ? res.counts.privkey ?? 0 : c === 'ip' ? res.counts.ipv6 ?? 0 : 0)}</span></div>)}
          </div>
          {suggestions.length > 0 && (
            <div className="rd-suggest">
              <span>Still in the text, possibly names or hostnames:</span>
              {suggestions.map((n) => <button key={n} type="button" className="btn ghost sm" onClick={() => set({ terms: [st.terms.trim(), n].filter(Boolean).join('\n') })}>+ {n}</button>)}
            </div>
          )}
          <div className="field"><span className="field-label">Cleaned text</span>
            <Segmented label="View" value={view} onChange={setView} options={[{ value: 'preview', label: 'Highlighted' }, { value: 'text', label: 'Plain, to copy' }]} />
          </div>
          {view === 'preview'
            ? <pre className="rd-preview mono" aria-label="Cleaned text with replacements highlighted">{preview}</pre>
            : <OutputBox tool={TOOL} label="Safe to paste" value={res.text} filename="redacted.txt" minRows={10} wrap />}
          <p className="muted" style={{ fontSize: 14 }}>Read it before you paste. Pattern matching can’t know every name or internal term: add anything it missed above.</p>

          <h3>Mapping ({res.items.length})</h3>
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>Placeholder</th><th>Original <button type="button" className="linkish" onClick={() => setReveal(!reveal)}>{reveal ? 'hide' : 'show'}</button></th><th>Type</th><th>Times</th></tr></thead>
            <tbody>{res.items.map((it) => (
              <tr key={it.placeholder}>
                <td className="mono">{it.placeholder}</td>
                <td className="mono rd-orig">{reveal ? it.original : '•'.repeat(Math.min(12, it.original.length))}</td>
                <td>{CATS.find((c) => c.key === it.cat)!.label}</td>
                <td className="mono">{it.count}</td>
              </tr>
            ))}</tbody>
          </table></div>

          <h3>Put the details back into the answer</h3>
          <Field label="Paste the AI’s reply" hint="Placeholders in it are swapped back to your real values, here in the page">{(id) => <textarea id={id} rows={6} className="mono" value={reply} onChange={(e) => setReply(e.target.value)} spellCheck={false} />}</Field>
          {reply && <OutputBox tool={TOOL} label={`Reply with ${back.restored} value${back.restored === 1 ? '' : 's'} restored`} value={back.text} filename="reply.txt" minRows={6} wrap />}
        </>
      )}
      <button type="button" className="btn ghost sm" onClick={clearSettings}>Forget my terms and domains</button>
      <p className="note">Everything happens in your browser. The text, the cleaned version and the mapping are held in this page only and vanish when you close it; only your terms, domains and settings are remembered, in this browser. Redaction reduces risk but isn’t a guarantee, so check your organisation’s <Link href="/apps/ai-acceptable-use-policy">AI acceptable use policy</Link> for what may be pasted where. Secrets that were ever exposed should be rotated, redacted or not. To redact or clean whole PDF, Word or Excel files in your browser, use <Link href="/document-studio">Document Studio</Link>.</p>
    </div>
  )
}
