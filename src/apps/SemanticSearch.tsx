'use client'
import { useMemo, useState } from 'react'
import Link from '../components/Link'
import { Field, Segmented, ToolBar, type ToolProps } from './kit'
import { ModelPanel } from './ai/ModelPanel'
import { useLocalModel } from './ai/useLocalModel'
import { SAMPLE_DOCS, bm25, chunk, pca2, rank, type Doc, type Strategy } from './SemanticSearch.logic'

const TOOL = 'semantic-search-playground'
const COLORS = ['#6b8cc7', '#3fa86b', '#d9a441', '#b26bc7', '#e5534b', '#4fb3bf', '#a0a0a0']
const SPLIT = /\n-{3,}\n/

export default function SemanticSearch(_: ToolProps) {
  const m = useLocalModel('minilm')
  // Documents can be confidential: page state only, never saved.
  const [raw, setRaw] = useState('')
  const [strategy, setStrategy] = useState<Strategy>('paragraph')
  const [size, setSize] = useState(80)
  const [overlap, setOverlap] = useState(0)
  const [vecs, setVecs] = useState<number[][] | null>(null)
  const [embedKey, setEmbedKey] = useState('')
  const [query, setQuery] = useState('')
  const [qvec, setQvec] = useState<number[] | null>(null)
  const [lastQ, setLastQ] = useState('')
  const [err, setErr] = useState('')
  const [ms, setMs] = useState(0)

  const docs: Doc[] = useMemo(() => raw.split(SPLIT).map((t) => t.trim()).filter(Boolean).map((t) => { const [first, ...rest] = t.split('\n'); return /^#\s*/.test(first) ? { title: first.replace(/^#\s*/, ''), text: rest.join('\n') } : { title: first.slice(0, 40), text: t } }), [raw])
  const chunks = useMemo(() => chunk(docs, strategy, size, overlap), [docs, strategy, size, overlap])
  const key = `${raw.length}:${strategy}:${size}:${overlap}:${chunks.length}`
  const stale = !!vecs && embedKey !== key

  const embed = async () => {
    setErr('')
    try {
      const t0 = performance.now()
      const out: number[][] = []
      for (let i = 0; i < chunks.length; i += 16) out.push(...await m.call<number[][]>({ type: 'embed', texts: chunks.slice(i, i + 16).map((c) => c.text) }))
      setVecs(out); setEmbedKey(key); setMs(performance.now() - t0); setQvec(null)
    } catch (e) { setErr((e as Error).message) }
  }
  const search = async () => {
    if (!query.trim()) return
    setErr('')
    try { const [v] = await m.call<number[][]>({ type: 'embed', texts: [query] }); setQvec(v); setLastQ(query) } catch (e) { setErr((e as Error).message) }
  }

  const sem = vecs && qvec && !stale ? rank(qvec, vecs) : []
  const kw = lastQ && chunks.length ? bm25(lastQ, chunks.map((c) => c.text)) : []
  const kwRank = new Map(kw.map((r, i) => [r.id, r.score > 0 ? i + 1 : null]))
  const pts = useMemo(() => (vecs && !stale ? pca2(qvec ? [...vecs, qvec] : vecs) : []), [vecs, qvec, stale])
  const top = new Set(sem.slice(0, 3).map((r) => r.id))

  const W = 520, H = 300, P = 20
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  const sx = (x: number) => P + ((W - 2 * P) * (x - Math.min(...xs))) / ((Math.max(...xs) - Math.min(...xs)) || 1)
  const sy = (y: number) => P + ((H - 2 * P) * (y - Math.min(...ys))) / ((Math.max(...ys) - Math.min(...ys)) || 1)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setRaw(SAMPLE_DOCS.map((d) => `# ${d.title}\n${d.text}`).join('\n---\n')); setQuery('working from a hotel, can’t reach the shared drive'); setVecs(null) }} onClear={() => { setRaw(''); setVecs(null); setQvec(null); setQuery('') }} />
      <ModelPanel m={m} />

      <Field label="Documents" hint="Paste text. Separate documents with a line of three dashes (---); start one with “# Title” to name it. Kept on this page only.">
        {(id) => <textarea id={id} rows={10} value={raw} onChange={(e) => setRaw(e.target.value)} placeholder={'# VPN guide\nTo connect to the VPN…\n---\n# Password policy\nPasswords must be…'} />}
      </Field>
      <div className="tool-grid">
        <div className="field"><span className="field-label">Split by</span>
          <Segmented label="Split by" value={strategy} onChange={(v) => setStrategy(v as Strategy)} options={[{ value: 'paragraph', label: 'Paragraphs' }, { value: 'sentence', label: 'Sentences' }, { value: 'fixed', label: 'Fixed words' }]} />
        </div>
        <Field label={`Chunk size: ${size} words`}>{(id) => <input id={id} type="range" min={20} max={400} step={10} value={size} onChange={(e) => setSize(Number(e.target.value))} />}</Field>
        <Field label={`Overlap: ${overlap} words`} hint="Repeats the end of one chunk at the start of the next so ideas aren’t cut in half.">{(id) => <input id={id} type="range" min={0} max={Math.floor(size / 2)} step={5} value={overlap} onChange={(e) => setOverlap(Number(e.target.value))} />}</Field>
      </div>
      <div className="stat-row">
        <div className="stat"><span>Documents</span><strong>{docs.length}</strong></div>
        <div className="stat"><span>Chunks</span><strong>{chunks.length}</strong></div>
        <div className="stat"><span>Average chunk</span><strong>{chunks.length ? Math.round(chunks.reduce((s, c) => s + c.words, 0) / chunks.length) : 0} words</strong></div>
        <div className="stat"><span>Vectors</span><strong>{vecs && !stale ? `${vecs.length} × ${vecs[0]?.length ?? 0}` : '–'}</strong></div>
      </div>
      <div className="btn-row">
        <button type="button" className="btn" disabled={m.status !== 'ready' || !chunks.length} onClick={() => void embed()}>{vecs && !stale ? 'Re-embed chunks' : 'Embed chunks'}</button>
        {stale && <span className="note">Chunks changed: embed again.</span>}
        {vecs && !stale && <span className="note">Embedded {vecs.length} chunks in {(ms / 1000).toFixed(1)} s.</span>}
      </div>

      <div className="ss-query">
        <input aria-label="Search query" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void search() }} placeholder="Ask in your own words…" />
        <button type="button" className="btn" disabled={!vecs || stale || m.status !== 'ready' || !query.trim()} onClick={() => void search()}>Search</button>
      </div>
      {err && <p className="st-error" role="alert">{err}</p>}

      {sem.length > 0 && (
        <>
          <h3>Results for “{lastQ}”</h3>
          <ol className="ss-results">
            {sem.slice(0, 5).map((r) => {
              const c = chunks[r.id]
              const k = kwRank.get(r.id)
              return (
                <li key={r.id}>
                  <div className="ss-head"><span className="ss-score" style={{ background: `rgba(63,168,107,${Math.max(0.15, r.score)})` }}>{r.score.toFixed(3)}</span> <strong>{c.title}</strong> <span className="muted">chunk {c.id + 1} · keyword rank {k ?? 'no match'}</span></div>
                  <p>{c.text.length > 400 ? `${c.text.slice(0, 400)}…` : c.text}</p>
                </li>
              )
            })}
          </ol>
          <p className="note">Score is cosine similarity between the query’s vector and each chunk’s (1 is identical meaning, around 0 is unrelated). “Keyword rank” is where plain keyword search (BM25) would put the same chunk: semantic search finds matches that share meaning but not words.</p>
        </>
      )}

      {pts.length > 1 && (
        <>
          <h3>Map of the chunks</h3>
          <svg className="bc-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Two-dimensional projection of chunk embeddings, coloured by document, with the query marked">
            {vecs!.map((_, i) => <circle key={i} cx={sx(pts[i][0])} cy={sy(pts[i][1])} r={top.has(i) ? 7 : 5} fill={COLORS[chunks[i].doc % COLORS.length]} stroke={top.has(i) ? 'currentColor' : 'none'} strokeWidth={1.5}><title>{`${chunks[i].title}: ${chunks[i].text.slice(0, 80)}`}</title></circle>)}
            {qvec && <g><line x1={sx(pts[pts.length - 1][0]) - 7} x2={sx(pts[pts.length - 1][0]) + 7} y1={sy(pts[pts.length - 1][1])} y2={sy(pts[pts.length - 1][1])} stroke="currentColor" strokeWidth={2.5} /><line y1={sy(pts[pts.length - 1][1]) - 7} y2={sy(pts[pts.length - 1][1]) + 7} x1={sx(pts[pts.length - 1][0])} x2={sx(pts[pts.length - 1][0])} stroke="currentColor" strokeWidth={2.5} /></g>}
          </svg>
          <p className="note ss-legend">{docs.map((d, i) => <span key={i}><span className="st-dot" style={{ background: COLORS[i % COLORS.length] }} />{d.title}</span>)} <span>✚ your query; outlined dots are the top 3.</span></p>
          <p className="note">The 384 dimensions are squashed to two with PCA, so distances are only roughly right; chunks about similar things still cluster together.</p>
        </>
      )}
      <p className="note">Related: size a real RAG system with the <Link href="/apps/rag-planner">RAG sizing planner</Link>, and count tokens with the <Link href="/apps/token-counter">token counter</Link>.</p>
    </div>
  )
}
