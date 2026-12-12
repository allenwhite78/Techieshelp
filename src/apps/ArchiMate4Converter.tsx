'use client'
import { useMemo, useState } from 'react'
import Link from '../components/Link'
import { OutputBox, Segmented, ToolBar, downloadText, useDebounced, type ToolProps } from './kit'
import { ExchangeError, FORMAT_LABEL, type ParsedModel, MAX_FILE_BYTES, annotate, convertParsed, parseXml, readModel } from '../notation/archimate/exchange'
import { SAMPLE_OEF, reportCsv, reportMarkdown, reportRows, summaryCounts } from './ArchiMate4Converter.logic'

const TOOL = 'archimate-4-converter'
const TONE: Record<string, string> = { Changed: 'var(--lime)', 'Needs a choice': 'var(--amber)', 'No ArchiMate 4 equivalent': 'var(--rose)', 'Check this relationship': 'var(--cyan)' }

type Result = { ok: true; fileName: string; xml: string } | { ok: false; error: string }
type Converted = { parsed: ParsedModel } & ReturnType<typeof convertParsed>

export default function ArchiMate4Converter({ notations }: ToolProps) {
  // Models describe an organisation's systems and processes, so they stay in this page only: never in the URL,
  // storage or analytics.
  const [file, setFile] = useState<Result | null>(null)
  const [text, setText] = useState('')
  const dtext = useDebounced(text, 300)
  const input: Result | null = file ?? (dtext.trim() ? { ok: true, xml: dtext, fileName: 'model.xml' } : null)
  const [filter, setFilter] = useState('')
  const [format, setFormat] = useState<'md' | 'csv'>('md')

  const srcXml = input?.ok ? input.xml : null
  const result = useMemo((): Converted | { error: string } | null => {
    if (!srcXml) return null
    try {
      const doc = parseXml(srcXml, new DOMParser())
      const parsed = readModel(doc)
      const { report, annotations } = convertParsed(parsed)
      return { parsed, report, annotations }
    } catch (e) {
      return { error: e instanceof ExchangeError ? e.message : 'Couldn’t read that model.' }
    }
  }, [srcXml])

  if (notations && !notations.archimate4) {
    return <div className="tool"><p className="callout info">ArchiMate 4 conversion is switched off on this site at the moment.</p></div>
  }

  const onFile = async (f?: File) => {
    if (!f) return
    setText('')
    setFilter('')
    if (f.size > MAX_FILE_BYTES) { setFile({ ok: false, error: 'That file is over 15 MB. Split the model or export a smaller part of it.' }); return }
    setFile({ ok: true, xml: await f.text(), fileName: f.name })
  }
  const ok = result && 'report' in result ? result : null
  const err = input && !input.ok ? input.error : result && 'error' in result ? result.error : null
  const rows = ok ? reportRows(ok.report) : []
  const shown = rows.filter((r) => !filter || r.section === filter)
  const counts = ok ? summaryCounts(ok.report, ok.parsed.model.elements.map((e) => e.id)) : null
  const base = (input?.ok ? input.fileName : 'model').replace(/\.(xml|archimate)$/i, '') || 'model'

  const downloadAnnotated = () => {
    if (!ok || !input?.ok) return
    // Re-parse so the page's copy of the document is never changed.
    const fresh = parseXml(input.xml, new DOMParser())
    const xml = annotate(fresh, ok.parsed.format, ok.annotations, new XMLSerializer())
    downloadText(`${base}-archimate4-notes.${ok.parsed.format === 'archi' ? 'archimate' : 'xml'}`, xml, 'application/xml')
  }

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setFilter(''); setText(''); setFile({ ok: true, xml: SAMPLE_OEF, fileName: 'contoso-sample.xml' }) }} onClear={() => { setText(''); setFile(null); setFilter('') }} />

      <p className="muted" style={{ marginTop: 0 }}>Open an ArchiMate 3.1 or 3.2 model exported from Archi, Sparx EA, BiZZdesign, ADOIT or any tool that writes the Open Exchange format, or an Archi <code>.archimate</code> file. It stays in this page; nothing is uploaded.</p>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <label className="btn sm" style={{ display: 'inline-block', cursor: 'pointer' }}>
          Open a model file
          <input type="file" accept=".xml,.archimate,application/xml,text/xml" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
        </label>
        <span className="muted">or paste the XML below</span>
      </div>
      <label className="sr-only" htmlFor="am4-xml">Model XML</label>
      <textarea
        id="am4-xml" className="mono" rows={7} value={text} spellCheck={false}
        placeholder='<model xmlns="http://www.opengroup.org/xsd/archimate/3.0/" …>'
        onChange={(e) => { setText(e.target.value); setFile(null); setFilter('') }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); void onFile(e.dataTransfer.files[0]) }}
      />

      {err && <div className="err-card" role="alert">{err}</div>}

      {ok && counts && <>
        <p className="muted" aria-live="polite">
          <strong>{ok.parsed.name || 'Untitled model'}</strong> · {FORMAT_LABEL[ok.parsed.format]} · {ok.parsed.model.elements.length} elements, {ok.parsed.model.relationships.length} relationships{ok.parsed.junctions ? `, ${ok.parsed.junctions} junction${ok.parsed.junctions > 1 ? 's' : ''}` : ''}{ok.parsed.views ? `, ${ok.parsed.views} view${ok.parsed.views > 1 ? 's' : ''}` : ''}
        </p>
        <div className="stat-row">
          <div className="stat"><span className="stat-label">Unchanged elements</span><span className="stat-value mono">{counts.unchanged}</span></div>
          <div className="stat"><span className="stat-label">Changed</span><span className="stat-value mono">{counts.changed}</span></div>
          <div className="stat"><span className="stat-label">Need a choice</span><span className="stat-value mono">{counts.choices}</span></div>
          <div className="stat"><span className="stat-label">No equivalent</span><span className="stat-value mono">{counts.dropped}</span></div>
          <div className="stat"><span className="stat-label">Relationships to check</span><span className="stat-value mono">{counts.check}</span></div>
        </div>
        {Object.keys(ok.parsed.unknown).length > 0 && (
          <div className="callout warning"><strong>Types we didn’t recognise</strong>{Object.entries(ok.parsed.unknown).map(([t, n]) => `${t} (${n})`).join(', ')}. They’re listed under “No ArchiMate 4 equivalent”; check them by hand.</div>
        )}

        {rows.length === 0 ? (
          <p className="callout info"><strong>Nothing to change</strong>Every element in this model already exists in ArchiMate 4 with the same name.</p>
        ) : <>
          <div className="pill-row" role="group" aria-label="Filter the report">
            <button type="button" className={`pill${filter === '' ? ' on' : ''}`} aria-pressed={filter === ''} onClick={() => setFilter('')}>All {rows.length}</button>
            {Object.keys(TONE).filter((s) => rows.some((r) => r.section === s)).map((s) => (
              <button key={s} type="button" className={`pill${filter === s ? ' on' : ''}`} aria-pressed={filter === s} onClick={() => setFilter(filter === s ? '' : s)}>
                <span style={{ color: TONE[s] }} aria-hidden="true">●</span> {s} {rows.filter((r) => r.section === s).length}
              </button>
            ))}
          </div>
          <div className="table-wrap">
            <table className="result compact">
              <thead><tr><th>Name</th><th>ArchiMate 3.2</th><th>ArchiMate 4</th><th>Why</th></tr></thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={`${r.section}-${r.id}`}>
                    <td><span style={{ color: TONE[r.section] }} aria-hidden="true">● </span><strong>{r.name || <span className="muted mono">{r.id}</span>}</strong><br /><small className="muted">{r.section}</small></td>
                    <td className="mono">{r.from}</td>
                    <td className="mono">{r.to || '—'}</td>
                    <td>{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>}

        <h3 className="sub">Take it with you</h3>
        <p>
          <button type="button" className="btn sm" onClick={downloadAnnotated}>Download the model with ArchiMate 4 notes</button>{' '}
          <span className="muted">Your original {ok.parsed.format === 'archi' ? '.archimate' : 'Open Exchange'} file, unchanged except for two properties on each affected element and relationship: “ArchiMate 4 type” and “ArchiMate 4 note”. It re-imports into your tool, so you can filter or colour by them and change each element by hand or by script.</span>
        </p>
        <Segmented label="Report" value={format} onChange={setFormat} options={[{ value: 'md', label: 'Markdown' }, { value: 'csv', label: 'CSV' }]} />
        <OutputBox tool={TOOL} label={format === 'md' ? 'Conversion report (Markdown)' : 'Conversion report (CSV)'} value={format === 'md' ? reportMarkdown(ok.report, ok.parsed.name) : reportCsv(ok.report)} filename={`${base}-archimate4-report.${format === 'md' ? 'md' : 'csv'}`} mime={format === 'csv' ? 'text/csv' : 'text/markdown'} minRows={8} />
      </>}

      <p className="note">
        The mapping follows the public summaries of the ArchiMate 4 Specification (The Open Group’s publication page, Bizzdesign and Linked.Archi), written up on our <Link href="/cheat-sheets/archimate-3-2-to-4-changes">ArchiMate 3.2 to 4 changes cheat sheet</Link>. Where a 3.2 element could become more than one thing, we pick the usual one and say so. There’s no published exchange format for ArchiMate 4 yet, so the download stays a valid 3.x file with notes rather than a file your tool might reject. ArchiMate® is a registered trademark of The Open Group.
      </p>
    </div>
  )
}
