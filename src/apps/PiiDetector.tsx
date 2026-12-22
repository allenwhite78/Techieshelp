'use client'
import { useMemo, useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, ToolBar, downloadText, useDebounced, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { ModelPanel } from './ai/ModelPanel'
import { useLocalModel } from './ai/useLocalModel'
import { KINDS, SAMPLE, align, combine, group, patternFindings, redactText, splitForModel, toCsv, type Finding, type Kind, type NerToken } from './PiiDetector.logic'

const TOOL = 'local-pii-detector'
type Saved = { kinds: Kind[]; minScore: number; allow: string; always: string; style: 'tag' | 'block' }
const lines = (s: string) => s.split(/[\n,]/).map((x) => x.trim()).filter(Boolean)
const hue = (k: Kind) => KINDS.find((x) => x.key === k)!.hue

export default function PiiDetector(_: ToolProps) {
  const m = useLocalModel('bert-ner')
  // Allow lists and always-redact terms are about your organisation: this browser only. The text is page state only.
  const [st, setSt, clearSettings] = useLocalDraft<Saved>(TOOL, { kinds: KINDS.filter((k) => k.on).map((k) => k.key), minScore: 0.7, allow: '', always: '', style: 'tag' })
  const set = (p: Partial<Saved>) => setSt({ ...st, ...p })
  const [text, setText] = useState('')
  const [model, setModel] = useState<{ for: string; found: Finding[]; ms: number } | null>(null)
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null)
  const [err, setErr] = useState('')
  const [view, setView] = useState<'highlight' | 'redacted'>('highlight')
  const [reveal, setReveal] = useState(false)
  const deb = useDebounced(text, 150)

  const pattern = useMemo(() => patternFindings(deb), [deb])
  const modelFound = useMemo(() => (model && model.for === deb ? model.found : []), [model, deb])
  const stale = !!model && model.for !== deb
  const found = useMemo(() => combine(deb, modelFound, pattern, { kinds: st.kinds, minScore: st.minScore, allow: lines(st.allow), always: lines(st.always) }), [deb, modelFound, pattern, st])
  const red = useMemo(() => redactText(deb, found, st.style), [deb, found, st.style])
  const byModel = found.filter((f) => f.source === 'model').length

  const run = async () => {
    setErr('')
    const parts = splitForModel(deb)
    const t0 = performance.now()
    const all: Finding[] = []
    try {
      for (let i = 0; i < parts.length; i++) {
        setBusy({ done: i, total: parts.length })
        const toks = await m.call<NerToken[]>({ type: 'ner', text: parts[i].text })
        all.push(...group(deb, align(parts[i].text, toks, parts[i].start)))
      }
      setModel({ for: deb, found: all, ms: performance.now() - t0 })
    } catch (e) { setErr((e as Error).message) }
    setBusy(null)
  }

  const highlighted = useMemo(() => {
    const out: React.ReactNode[] = []
    let pos = 0
    found.forEach((f, i) => {
      out.push(deb.slice(pos, f.start))
      out.push(<mark key={i} style={{ '--rc': hue(f.kind) } as React.CSSProperties} title={`${KINDS.find((k) => k.key === f.kind)!.label} · ${f.source === 'model' ? `model, ${Math.round(f.score * 100)}%` : 'pattern'}`}>{deb.slice(f.start, f.end)}<sup className="pii-tag">{KINDS.find((k) => k.key === f.kind)!.tag}</sup></mark>)
      pos = f.end
    })
    out.push(deb.slice(pos))
    return out
  }, [found, deb])

  const redPreview = useMemo(() => {
    const out: React.ReactNode[] = []
    let pos = 0
    red.spans.forEach((sp, i) => { out.push(red.text.slice(pos, sp.start)); out.push(<mark key={i} style={{ '--rc': hue(sp.kind) } as React.CSSProperties}>{red.text.slice(sp.start, sp.end)}</mark>); pos = sp.end })
    out.push(red.text.slice(pos))
    return out
  }, [red])

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setText(SAMPLE); setModel(null) }} onClear={() => { setText(''); setModel(null) }} />
      <ModelPanel m={m} />

      <Field label="Text to check" hint="Emails, tickets, meeting notes, exports. Patterns run as you type; the model finds names. Nothing is uploaded or saved.">
        {(id) => <textarea id={id} rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste text here…" />}
      </Field>
      <div className="btn-row">
        <button type="button" className="btn" disabled={m.status !== 'ready' || !deb.trim() || !!busy} onClick={() => void run()}>{busy ? `Checking part ${busy.done + 1} of ${busy.total}…` : model && !stale ? 'Check again' : 'Find names with the model'}</button>
        {m.status !== 'ready' && <span className="note">Load the model above to find people, organisations and places. Patterns already work without it.</span>}
        {stale && <span className="note">Text changed: run the model again.</span>}
        {model && !stale && <span className="note">Model checked {deb.length.toLocaleString()} characters in {(model.ms / 1000).toFixed(1)} s.</span>}
      </div>
      {err && <p className="st-error" role="alert">{err}</p>}

      <details className="mb-small">
        <summary>What to find ({st.kinds.length} of {KINDS.length} types) and confidence</summary>
        <div className="rd-cats">
          {KINDS.map((k) => <Check key={k.key} label={<><span className="st-dot" style={{ background: k.hue }} />{k.label}{k.model ? ' (model)' : ''}</>} checked={st.kinds.includes(k.key)} onChange={(v) => set({ kinds: v ? [...st.kinds, k.key] : st.kinds.filter((x) => x !== k.key) })} />)}
        </div>
        <Field label={`Minimum model confidence: ${Math.round(st.minScore * 100)}%`} hint="Lower finds more but flags more ordinary words. Patterns are always counted.">
          {(id) => <input id={id} type="range" min={0.3} max={0.99} step={0.01} value={st.minScore} onChange={(e) => set({ minScore: Number(e.target.value) })} />}
        </Field>
      </details>
      <div className="tool-grid bc-tool">
        <Field label="Never flag" hint="Product and team names that aren’t personal data; one per line. Remembered in this browser.">{(id) => <textarea id={id} rows={3} value={st.allow} onChange={(e) => set({ allow: e.target.value })} placeholder={'Teams\nService Desk'} />}</Field>
        <Field label="Always redact" hint="Names the model might miss, such as nicknames or project code names">{(id) => <textarea id={id} rows={3} value={st.always} onChange={(e) => set({ always: e.target.value })} placeholder={'Project Kestrel'} />}</Field>
      </div>

      {deb.trim() && (
        <>
          <div className="stat-row">
            <div className="stat"><span className="stat-label">Findings</span><span className="stat-value mono">{found.length}</span></div>
            <div className="stat"><span className="stat-label">Found only by the model</span><span className="stat-value mono">{model && !stale ? byModel : '–'}</span></div>
            <div className="stat"><span className="stat-label">Found by patterns</span><span className="stat-value mono">{found.length - byModel}</span></div>
            <div className="stat"><span className="stat-label">Distinct values</span><span className="stat-value mono">{red.mapping.length}</span></div>
          </div>
          <div className="field"><span className="field-label">Result</span>
            <Segmented label="View" value={view} onChange={setView} options={[{ value: 'highlight', label: 'Highlight findings' }, { value: 'redacted', label: 'Redacted' }]} />
          </div>
          {view === 'highlight'
            ? <pre className="rd-preview pii-preview" aria-label="Text with findings highlighted">{highlighted}</pre>
            : <>
                <div className="field"><Segmented label="Replace with" value={st.style} onChange={(v) => set({ style: v })} options={[{ value: 'tag', label: '[PERSON_1] placeholders' }, { value: 'block', label: '████ blocks' }]} /></div>
                <pre className="rd-preview pii-preview" aria-label="Redacted text">{redPreview}</pre>
                <OutputBox tool={TOOL} label="Redacted text" value={red.text} filename="redacted.txt" minRows={6} wrap />
              </>}

          <h3>Findings ({found.length})</h3>
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>Text <button type="button" className="linkish" onClick={() => setReveal(!reveal)}>{reveal ? 'hide' : 'show'}</button></th><th>Type</th><th>Found by</th><th>Confidence</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{found.map((f, i) => (
              <tr key={i}>
                <td className="mono rd-orig">{reveal ? f.text : `${f.text.slice(0, 1)}${'•'.repeat(Math.min(10, f.text.length - 1))}`}</td>
                <td><span className="st-dot" style={{ background: hue(f.kind) }} />{KINDS.find((k) => k.key === f.kind)!.label}</td>
                <td>{f.source === 'model' ? 'Model' : 'Pattern'}</td>
                <td className="mono">{f.source === 'model' ? `${Math.round(f.score * 100)}%` : '–'}</td>
                <td><button type="button" className="btn ghost sm" onClick={() => set({ allow: [st.allow.trim(), f.text].filter(Boolean).join('\n') })}>Never flag</button></td>
              </tr>
            ))}</tbody>
          </table></div>
          <div className="btn-row">
            <button type="button" className="btn ghost sm" onClick={() => downloadText('pii-findings.csv', toCsv(found), 'text/csv')}>Download findings (CSV)</button>
            <button type="button" className="btn ghost sm" onClick={() => downloadText('pii-mapping.json', JSON.stringify(red.mapping, null, 2), 'application/json')}>Download placeholder mapping (JSON)</button>
          </div>
          <p className="note">The mapping file holds the original values: keep it somewhere safe or don’t download it.</p>
        </>
      )}
      <button type="button" className="btn ghost sm" onClick={clearSettings}>Forget my lists and settings</button>
      <p className="note">The model is BERT base NER, trained on news text in English. It’s good at full names, companies and places, weaker on lowercase text, unusual names and other languages, so read the result before you rely on it. Structured identifiers (emails, phone numbers, IPs, postcodes, keys) use the same patterns as the <Link href="/apps/ai-paste-redactor">AI paste redactor</Link>. For what counts as personal data and when you need a DPIA, see the <Link href="/apps/dpia-screening">DPIA screening wizard</Link>. To redact or clean whole PDF, Word or Excel files in your browser, use <Link href="/document-studio">Document Studio</Link>.</p>
    </div>
  )
}
