'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { track } from '@/lib/track'
import { ALL_NOTATIONS_ON, Check, Field, OutputBox, Segmented, ToolBar, useDebounced, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { csvParse, fromJson, fromSheets, guessKind, parseText, toCsvFiles, toJson, toSheets, toText, validate, type Landscape } from './Archi.model'
import { layout } from './Archi.layout'
import { crossings, route, type RouteIn, type RouteOut } from './Archi.route'
import { plan, renderSvg, type Palette, type Style } from './Archi.svg'
import { viewIn4 } from './Archi.v4'
import { c4PlantUml, decodeShare, drawioXml, encodeShare, exchangeXml, mermaidC4, plantumlArchimate, stats, type C4Level } from './Archi.export'
import { readXlsx, writeXlsx, zip } from './Archi.zip'
import { SAMPLE_TEXT } from './Archi.sample'
import OpenInStudio from '@/studio/OpenInStudio'
import { landscapeToStudio } from '@/studio/fromLandscape'

const TOOL = 'architecture-diagram-generator'
type Out = 'exchange' | 'drawio' | 'puml' | 'mermaid' | 'c4puml' | 'json'

function downloadBlob(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
const slugify = (s?: string) => (s || 'landscape').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'landscape'

import ExploreBar, { exploreKey } from '@/viewer/ExploreBar'
import { buildGraph, litFor, type ExploreState } from '@/viewer/graph'

export default function ArchitectureDiagram({ notations = ALL_NOTATIONS_ON }: ToolProps) {
  // ArchiMate can be switched off by the admin (Site settings → Diagram notations); the coloured map and C4 remain.
  const archimateOn = notations.archimate
  const am4Allowed = archimateOn && notations.archimate4
  // Landscapes describe real systems: kept in this browser, shared only through the URL fragment.
  const [draft, setDraft, clearDraft] = useLocalDraft(TOOL, { text: '' })
  const text = draft.text
  const setText = (t: string) => setDraft({ text: t })
  const [styleChoice, setStyle] = useState<Style>(archimateOn ? 'archimate' : 'coloured')
  const style: Style = archimateOn ? styleChoice : 'coloured'
  const [palette, setPalette] = useState<Palette>('standard')
  const [versionChoice, setVersion] = useState<'3.2' | '4'>('3.2')
  // Deep link ?am=4 opens the ArchiMate 4 view (read after hydration so server and client render the same first).
  useEffect(() => { if (new URLSearchParams(window.location.search).get('am') === '4') setVersion('4') }, [])
  const [labels, setLabels] = useState(true)
  const [zoom, setZoom] = useState<'fit' | '100'>('fit')
  const [outChoice, setOut] = useState<Out>(archimateOn ? 'exchange' : 'drawio')
  const out: Out = !archimateOn && (outChoice === 'exchange' || outChoice === 'puml') ? 'drawio' : outChoice
  const [c4, setC4] = useState<C4Level>('container')
  const [explore, setExplore] = useState<ExploreState>({ mode: 'off' })
  const [showHelp, setShowHelp] = useState(false)
  const canvasRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const [routes, setRoutes] = useState<RouteOut[] | null>(null)
  const [progress, setProgress] = useState<[number, number] | null>(null)
  const [importMsg, setImportMsg] = useState<string | null>(null)
  const [shareMsg, setShareMsg] = useState<string | null>(null)
  const [quick, setQuick] = useState('')
  const [quickGroup, setQuickGroup] = useState('')
  const workerRef = useRef<Worker | null>(null)
  const jobRef = useRef(0)
  const fileRef = useRef<HTMLInputElement>(null)

  // Open a shared link (#m=…) once, on load.
  useEffect(() => {
    if (!window.location.hash.includes('m=')) return
    void decodeShare(window.location.hash).then((t) => { if (t) { setDraft({ text: t }); setImportMsg('Opened the landscape from the shared link. It’s now saved in this browser only.') } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const dtext = useDebounced(text, 450)
  const parsed = useMemo(() => parseText(dtext), [dtext])
  const model = parsed.model
  const issues = useMemo(() => validate(model), [model])
  const empty = !model.components.length && !model.actors.length && !model.technology.length
  const L = useMemo(() => (empty ? null : layout(model)), [model, empty])
  const P = useMemo(() => (L ? plan(model, L) : null), [model, L])

  // Route in a Web Worker; fall back to the main thread if workers aren't available.
  useEffect(() => {
    if (!P) { setRoutes(null); return }
    const job = ++jobRef.current
    setRoutes(null)
    setProgress([0, P.edges.length])
    const input: RouteIn = { width: P.width, height: P.height, step: P.step, clearance: P.clearance, obstacles: P.obstacles, softs: P.softs, edges: P.edges }
    let w = workerRef.current
    try {
      if (!w) { w = new Worker(new URL('./Archi.worker.ts', import.meta.url)); workerRef.current = w }
      w.onmessage = (e: MessageEvent<{ job: number; progress?: [number, number]; routes?: RouteOut[] }>) => {
        if (e.data.job !== jobRef.current) return
        if (e.data.progress) setProgress(e.data.progress)
        if (e.data.routes) { setRoutes(e.data.routes); setProgress(null) }
      }
      w.postMessage({ job, input })
    } catch {
      const id = setTimeout(() => { if (job === jobRef.current) { setRoutes(route(input)); setProgress(null) } }, 0)
      return () => clearTimeout(id)
    }
  }, [P])
  useEffect(() => () => workerRef.current?.terminate(), [])

  // Explore (shared viewer, Diagram Studio §3): the landscape as a graph. Functions sit inside their system,
  // which counts as composition for reach and impact.
  const graph = useMemo(() => {
    if (!L || !P) return buildGraph([], [])
    const boxes = L.boxes.filter((b) => b.kind !== 'band' && b.kind !== 'group')
    return buildGraph(
      boxes.map((b) => ({ id: b.id, label: b.name, kind: `archimate:${b.el}` })),
      [
        ...P.rels.map((r) => ({ id: r.id, from: r.from, to: r.to, kind: `archimate:${r.key}`, label: r.label })),
        ...boxes.filter((b) => b.parent && L.byId.get(b.parent)?.kind === 'component').map((b) => ({ id: `nest:${b.id}`, from: b.parent!, to: b.id, kind: 'archimate:composition' })),
      ],
    )
  }, [L, P])
  const ex = useMemo(() => (graph.nodes.size ? explore : ({ mode: 'off' } as ExploreState)), [graph, explore])
  const lit = useMemo(() => litFor(graph, ex).lit, [graph, ex])
  const highlight = ex.mode === 'off' ? undefined : ex.mode === 'route' ? ex.from : ex.id
  // “View in ArchiMate 4” (AM3): same layout, version 4 element types, a list of what changed. Exports stay 3.2.
  const am4 = am4Allowed && style === 'archimate' && versionChoice === '4'
  // The same landscape as a Diagram Studio project, for "Open in Diagram Studio".
  const studioProject = useMemo(() => (L && P ? landscapeToStudio(model, L, P, { notation: archimateOn ? 'archimate' : 'c4' }) : null), [model, L, P, archimateOn])
  const v4 = useMemo(() => (am4 && L ? viewIn4(model, L) : null), [am4, model, L])
  const svg = useMemo(() => (L && P ? renderSvg(model, v4?.layout ?? L, routes, P, { style, palette, showLabels: labels, highlight, archimate4: Boolean(v4) }) : ''), [model, L, v4, P, routes, style, palette, labels, highlight])
  // Dim everything outside the explored set (the SVG is static, so plain styles are enough).
  useEffect(() => {
    const root = canvasRef.current
    if (!root) return
    root.querySelectorAll<SVGGElement>('[data-id]').forEach((el) => { el.style.opacity = lit && !lit.nodes.has(el.dataset.id ?? '') ? '0.15' : '' })
    root.querySelectorAll<SVGGElement>('[data-rel]').forEach((el) => { el.style.opacity = lit && !lit.edges.has(el.dataset.rel ?? '') ? '0.08' : '' })
    root.querySelectorAll<SVGGElement>('[data-rel-label]').forEach((el) => { el.style.opacity = lit && !lit.edges.has(el.dataset.relLabel ?? '') ? '0.1' : '' })
  }, [svg, lit])
  const pick = (el: Element | null) => {
    const id = el?.closest('[data-id]')?.getAttribute('data-id')
    if (!id || !graph.nodes.has(id)) return
    if (ex.mode === 'route' && !ex.to && id !== ex.from) setExplore({ ...ex, to: id, index: 0 })
    else if (ex.mode === 'focus' && ex.id === id) setExplore({ mode: 'off' })
    else setExplore({ mode: 'focus', id })
  }
  const failed = routes ? routes.filter((r) => r && !r.ok).length : 0
  const crossed = routes && L && P ? crossings(routes, L.obstacles, P.ends) : 0
  const st = useMemo(() => stats(model), [model])

  // ----- Import -----
  async function importFiles(files: FileList | File[]) {
    const list = [...files]
    if (!list.length) return
    try {
      let m: Landscape
      const first = list[0]
      if (list.length === 1 && /\.xlsx$/i.test(first.name)) m = fromSheets(await readXlsx(await first.arrayBuffer()))
      else if (list.length === 1 && /\.json$/i.test(first.name)) m = fromJson(JSON.parse(await first.text()))
      else if (list.every((f) => /\.csv$/i.test(f.name))) {
        const sheets: Record<string, string[][]> = {}
        for (const f of list) sheets[f.name.replace(/\.csv$/i, '')] = csvParse(await f.text())
        m = fromSheets(sheets)
      } else if (list.length === 1 && /\.(txt|arch|md)$/i.test(first.name)) { setText(await first.text()); setImportMsg(`Imported ${first.name}.`); return }
      else throw new Error('Drop a landscape .xlsx or .json file, or all the CSV files (Groups.csv, Components.csv…) at once')
      setText(toText(m))
      setImportMsg(`Imported ${list.length === 1 ? first.name : `${list.length} CSV files`}: ${m.groups.length} groups, ${m.components.length} components, ${m.functions.length} functions, ${m.actors.length} actors, ${m.technology.length} technology items, ${m.relationships.length} relationships.`)
      track('app_use', { app: TOOL, action: 'import' })
    } catch (e) {
      setImportMsg(`Couldn’t import: ${(e as Error).message}`)
    }
  }

  // ----- Quick add (Chalkimate's caption heuristic) -----
  const kind = quick.trim() ? guessKind(quick) : null
  function quickAdd() {
    const name = quick.trim()
    if (!name) return
    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24) || 'item'
    const ids = new Set([...text.matchAll(/^\s*\S+\s+([A-Za-z0-9_.:-]+)/gm)].map((m) => m[1]))
    let id = base, n = 2
    while (ids.has(id)) id = `${base}_${n++}`
    const lines = text.replace(/\s+$/, '').split('\n')
    if (kind === 'component') {
      const gi = lines.findIndex((l) => new RegExp(`^group\\s+${quickGroup}\\b`).test(l))
      if (gi < 0) { setText(`${text.replace(/\s+$/, '')}\n\ngroup new "New group"\n  component ${id} "${name}"\n`); setQuick(''); return }
      let end = gi + 1
      while (end < lines.length && /^\s+\S/.test(lines[end])) end++
      lines.splice(end, 0, `  component ${id} "${name}"`)
      setText(lines.join('\n') + '\n')
    } else {
      const kw = kind === 'actor' ? 'actor' : kind === 'network' ? 'network' : kind!
      setText(`${text.replace(/\s+$/, '')}\n${kw} ${id} "${name}"${quickGroup ? ` near=${quickGroup}` : ''}\n`)
    }
    setQuick('')
  }

  // ----- Outputs -----
  const outText = useMemo(() => {
    if (!L || !P) return ''
    switch (out) {
      case 'exchange': return exchangeXml(model, L, routes, P, palette)
      case 'drawio': return drawioXml(model, L, routes, P, palette, style)
      case 'puml': return plantumlArchimate(model, P)
      case 'mermaid': return mermaidC4(model, P, c4)
      case 'c4puml': return c4PlantUml(model, P, c4)
      case 'json': return toJson(model)
    }
  }, [out, model, L, P, routes, palette, style, c4])
  const OUT_FILE: Record<Out, [string, string]> = {
    exchange: [`${slugify(model.diagram.title)}.xml`, 'application/xml'], drawio: [`${slugify(model.diagram.title)}.drawio`, 'application/xml'],
    puml: [`${slugify(model.diagram.title)}-archimate.puml`, 'text/plain'], mermaid: [`${slugify(model.diagram.title)}-c4.mmd`, 'text/plain'],
    c4puml: [`${slugify(model.diagram.title)}-c4.puml`, 'text/plain'], json: [`${slugify(model.diagram.title)}.json`, 'application/json'],
  }

  async function downloadPng() {
    if (!svg || !L) return
    const img = new Image()
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    img.onload = () => {
      const scale = Math.min(3, 16000 / Math.max(L.width, L.height))
      const c = document.createElement('canvas')
      c.width = Math.round(L.width * scale); c.height = Math.round(L.height * scale)
      const ctx = c.getContext('2d')!
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      c.toBlob((b) => { if (b) downloadBlob(`${slugify(model.diagram.title)}.png`, b, 'image/png') }, 'image/png')
    }
    img.src = url
    track('app_use', { app: TOOL, action: 'download' })
  }
  async function share() {
    const frag = await encodeShare(text)
    const link = `${window.location.origin}${window.location.pathname}#${frag}`
    window.history.replaceState(null, '', `#${frag}`)
    try { await navigator.clipboard.writeText(link); setShareMsg(link.length > 8000 ? 'Link copied. It’s long, so some chat tools may cut it off; send the JSON file instead if it doesn’t open.' : 'Link copied. The landscape is inside the link after #, so it never reaches our server.') } catch { setShareMsg('Copy the address bar to share.') }
    track('app_use', { app: TOOL, action: 'share_link' })
    setTimeout(() => setShareMsg(null), 6000)
  }

  const errs = issues.filter((i) => i.level === 'error').length
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setText(SAMPLE_TEXT); setExplore({ mode: 'off' }); setImportMsg(null) }} onClear={() => { clearDraft(); setExplore({ mode: 'off' }); setImportMsg(null); if (window.location.hash) window.history.replaceState(null, '', window.location.pathname) }}>
        <button type="button" className="btn ghost sm toolbar-end" disabled={!text.trim()} onClick={() => void share()}>🔗 Copy share link</button>
      </ToolBar>
      {shareMsg && <p className="muted ad-msg" role="status">{shareMsg}</p>}

      <div className="ad-input">
        <Field label="Landscape" hint={<>One line per item, indented to nest. Saved in this browser only. <details className="ad-syntax"><summary>Syntax</summary><pre className="mono">{SYNTAX}</pre></details></>}>
          {(id) => <textarea id={id} className="mono" rows={14} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} placeholder={'title My landscape\n\ngroup sales "Online Sales"\n  component web "Web Shop"\n    function web_cat "Product Catalogue"\n\nactor customer "Customer" near=sales\nweb serving customer'} />}
        </Field>
        <div className="ad-side">
          <div className="ad-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void importFiles(e.dataTransfer.files) }}>
            <strong>Import a landscape file</strong>
            <span className="muted">Excel template, JSON, or all the CSVs at once. Drop here or</span>
            <button type="button" className="btn ghost sm" onClick={() => fileRef.current?.click()}>Choose files…</button>
            <input ref={fileRef} type="file" hidden multiple accept=".xlsx,.json,.csv,.txt" onChange={(e) => { if (e.target.files) void importFiles(e.target.files); e.target.value = '' }} />
          </div>
          <div className="ad-quick">
            <Field label="Quick add" hint={kind ? <>Will add a <b>{{ actor: 'Business Actor', node: 'Node', device: 'Device', network: 'Communication Network', component: 'Application Component' }[kind]}</b></> : 'Type a caption, e.g. “Store laptops” or “Orders DB”'}>
              {(id) => <input id={id} value={quick} onChange={(e) => setQuick(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') quickAdd() }} placeholder="Customers, Payments API, Load balancer…" />}
            </Field>
            <div className="ad-quick-row">
              <select aria-label="Group" value={quickGroup} onChange={(e) => setQuickGroup(e.target.value)}>
                <option value="">{kind === 'component' ? 'New group' : 'No group'}</option>
                {model.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
              <button type="button" className="btn sm" disabled={!quick.trim()} onClick={quickAdd}>Add</button>
            </div>
          </div>
          <div className="ad-templates">
            <span className="muted">Templates:</span>
            <button type="button" className="btn ghost sm" onClick={() => downloadBlob(`${empty ? 'landscape-template' : slugify(model.diagram.title)}.xlsx`, writeXlsx(toSheets(empty ? parseText(SAMPLE_TEXT).model : model)) as BlobPart, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}>Excel</button>
            <button type="button" className="btn ghost sm" onClick={() => downloadBlob(`${empty ? 'landscape-template' : slugify(model.diagram.title)}-csv.zip`, zip(toCsvFiles(empty ? parseText(SAMPLE_TEXT).model : model).map((f) => ({ name: f.name, data: f.text }))) as BlobPart, 'application/zip')}>CSV (zip)</button>
          </div>
        </div>
      </div>
      {importMsg && <p className="muted ad-msg" role="status">{importMsg}</p>}

      {(parsed.errors.length > 0 || issues.length > 0) && (
        <details className="ca-section" open={parsed.errors.length > 0 || errs > 0}>
          <summary><span>{parsed.errors.length + errs ? `${parsed.errors.length + errs} error${parsed.errors.length + errs === 1 ? '' : 's'}` : ''}{parsed.errors.length + errs && issues.length - errs ? ', ' : ''}{issues.length - errs ? `${issues.length - errs} warning${issues.length - errs === 1 ? '' : 's'}` : ''}</span></summary>
          <ul className="ad-issues">
            {parsed.errors.map((e, i) => <li key={`p${i}`} className="err">Line {e.line}: {e.msg}</li>)}
            {issues.map((e, i) => <li key={i} className={e.level === 'error' ? 'err' : 'warn'}>{e.msg}</li>)}
          </ul>
        </details>
      )}

      {L && P && <>
        <div className="stat-row">
          <div className="stat"><span className="stat-label">Groups</span><span className="stat-value mono">{model.groups.length}</span></div>
          <div className="stat"><span className="stat-label">Systems</span><span className="stat-value mono">{model.components.length}</span></div>
          <div className="stat"><span className="stat-label">Functions</span><span className="stat-value mono">{model.functions.length}</span></div>
          <div className="stat"><span className="stat-label">Relationships</span><span className="stat-value mono">{P.edges.length}</span></div>
          <div className="stat"><span className="stat-label">Routing</span><span className="stat-value mono" style={{ color: failed ? 'var(--rose)' : undefined }}>{progress ? `${progress[0]}/${progress[1]}` : routes ? (failed ? `${failed} failed` : '✓ 0 failed') : '…'}</span></div>
        </div>
        <div className="ad-controls">
          {archimateOn && <Segmented label="Style" value={style} onChange={setStyle} options={[{ value: 'archimate', label: 'ArchiMate view' }, { value: 'coloured', label: 'Coloured systems map' }]} />}
          {style === 'archimate' && <Segmented label="Colours" value={palette} onChange={setPalette} options={[{ value: 'standard', label: 'ArchiMate standard' }, { value: 'chalkimate', label: 'Soft' }]} />}
          {am4Allowed && style === 'archimate' && <Segmented label="Version" value={versionChoice} onChange={setVersion} options={[{ value: '3.2', label: 'ArchiMate 3.2' }, { value: '4', label: 'View in ArchiMate 4' }]} />}
          <Segmented label="Zoom" value={zoom} onChange={setZoom} options={[{ value: 'fit', label: 'Fit' }, { value: '100', label: '100%' }]} />
          <Check label="Line labels" checked={labels} onChange={setLabels} />
        </div>
        <div className={`ad-canvas${zoom === 'fit' ? ' fit' : ''}${progress ? ' busy' : ''}`}
          ref={canvasRef}
          tabIndex={0}
          aria-label="Diagram: click a box to explore it, or press ? for keys"
          onClick={(e) => pick(e.target as Element)}
          onKeyDown={(e) => {
            const x = exploreKey(e.key, ex)
            if (x === 'help') { e.preventDefault(); setShowHelp((v) => !v) }
            else if (x === 'search') { e.preventDefault(); searchRef.current?.focus() }
            else if (x) { e.preventDefault(); setExplore(x) }
          }}
          dangerouslySetInnerHTML={{ __html: svg }} />
        {v4 && (
          <details className="ca-section am4-changes" open>
            <summary><span>What changed in ArchiMate 4 ({v4.summary.reduce((n, l) => n + l.count, 0)} element{v4.summary.reduce((n, l) => n + l.count, 0) === 1 ? '' : 's'})</span></summary>
            {v4.summary.length ? (
              <ul className="ad-issues">
                {v4.summary.map((l) => <li key={`${l.from}-${l.to}`}><b>{l.from} → {l.to}</b> ({l.count}): {l.note}</li>)}
                {v4.report.dropped.filter((l) => !l.id.startsWith('r')).map((l) => <li key={l.id} className="warn"><b>{l.from}</b> “{l.name}”: {l.note}</li>)}
                {v4.report.check.map((l) => <li key={l.id} className="warn">{l.note}</li>)}
              </ul>
            ) : <p className="muted">Nothing changes: every element here is the same in ArchiMate 4.</p>}
            <p className="muted">This is a view. Your landscape and every export stay ArchiMate 3.2. ArchiMate 4 checks are guidance, built from public summaries of the specification.</p>
          </details>
        )}
        {graph.nodes.size > 0 && <ExploreBar g={graph} state={ex} set={setExplore} app={TOOL} searchRef={searchRef} showHelp={showHelp} setShowHelp={setShowHelp} />}
        <p className="muted ad-msg">
          {progress ? `Routing lines… ${progress[0]} of ${progress[1]}` : routes ? `${P.edges.length - failed} lines routed${failed ? `, ${failed} couldn’t be routed cleanly (shown in red)` : ''}${crossed ? `, ${crossed} cross a box` : ''}.` : ''}
          {' '}Click a box to explore its connections.{' '}
          {[...st.els.keys()].length} element types and {[...st.rels.keys()].length} relationship types in use.
        </p>
        <div className="ad-downloads">
          <button type="button" className="btn sm" onClick={() => { downloadBlob(`${slugify(model.diagram.title)}.svg`, svg, 'image/svg+xml'); track('app_use', { app: TOOL, action: 'download' }) }}>Download SVG</button>
          <button type="button" className="btn sm" onClick={() => void downloadPng()}>Download PNG</button>
        </div>
        <div className="ad-studio">
          <OpenInStudio source="generator" project={studioProject} />
          <p className="muted">Generator: describe it and get a diagram. Diagram Studio: draw and refine it by hand, with AWS and Azure icons too.</p>
        </div>

        <h3>Export</h3>
        <Segmented label="Format" value={out} onChange={setOut} options={[
          ...(archimateOn ? [{ value: 'exchange' as const, label: 'Archi / Exchange XML' }] : []), { value: 'drawio', label: 'draw.io' }, ...(archimateOn ? [{ value: 'puml' as const, label: 'PlantUML ArchiMate' }] : []),
          { value: 'mermaid', label: 'Mermaid C4' }, { value: 'c4puml', label: 'C4-PlantUML' }, { value: 'json', label: 'Landscape JSON' },
        ]} />
        {(out === 'mermaid' || out === 'c4puml') && <Segmented label="C4 level" value={c4} onChange={setC4} options={[{ value: 'context', label: 'System context' }, { value: 'container', label: 'Containers' }]} />}
        <p className="muted ad-msg">{OUT_HELP[out]}</p>
        <OutputBox tool={TOOL} label={OUT_FILE[out][0]} value={outText} filename={OUT_FILE[out][0]} mime={OUT_FILE[out][1]} minRows={10} />
      </>}
      {!L && !text.trim() && <div className="err-card"><strong>Start with the sample, or describe your landscape</strong><span className="muted">Load sample shows a fictional retailer with 24 systems. You can also import a landscape Excel or JSON file.</span></div>}

      <p className="note">
        Draws the ArchiMate 3.2 notation (shapes, corner icons, colours and line ends) from the published specification, lays the page out automatically, and routes every line round boxes on a grid in a background worker.
        ArchiMate® is a registered trademark of The Open Group.
      </p>
    </div>
  )
}

const OUT_HELP: Record<Out, string> = {
  exchange: 'Open Group Exchange Format with elements, relationships and the view, including positions and line bendpoints. In Archi: File › Import › Open Exchange XML Model. BiZZdesign and Sparx import it too.',
  drawio: 'Opens editable in diagrams.net and the draw.io apps for Confluence and Teams, using draw.io’s ArchiMate 3 shapes, with the same positions and line routes.',
  puml: 'PlantUML with the built-in ArchiMate library. PlantUML does its own layout, so positions aren’t kept.',
  mermaid: 'Mermaid C4: systems become containers inside their capability boundaries, actors become people, and flows between functions are merged per system. Paste into GitHub, GitLab, Notion or Confluence.',
  c4puml: 'C4-PlantUML using the standard library include, with the same mapping as Mermaid C4.',
  json: 'The landscape as JSON, to keep and import again later. Use the Excel button above for the workbook.',
}

const SYNTAX = `title / subtitle <text>
group <id> "<name>" row=1 order=1 per-row=2
  component <id> "<name>" colour=#1E6FD9 columns=2
    function | service | interface | process | event | data-object <id> "<name>"
  node | device | system-software <id> "<name>"   (infrastructure inside a group)
actor | role | capability | business-process <id> "<name>" near=<group id>
node | device | system-software | network | artifact | tech-group <id> "<name>" near=<group id>
  (indent technology under another item to nest it)
<from> -> <to> "<label>"                     Flow
<from> serving|realization|triggering|access|association|
       assignment|composition|aggregation|specialization|influence <to> "<label>"
# a comment`
