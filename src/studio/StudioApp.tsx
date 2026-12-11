'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ELEMENT } from '@/notation/archimate'
import TrademarkNotice, { type NoticeNotation } from '@/components/TrademarkNotice'
import NewProjectPicker, { type EnabledNotations } from './NewProjectPicker'
import { NOTATION_LABELS, orphans, projectFileName, whereUsed, type StudioElement, type StudioProject } from './model'
import { C4_STYLE, renderView } from './render'
import { getLastOpened, getProject, isPersistent, listSnapshots, saveProject, saveSnapshot, setLastOpened, type Snapshot } from './store'

const typeLabel = (e: StudioElement) => (e.notation === 'archimate' ? ELEMENT[e.type]?.label ?? e.type : e.notation === 'c4' ? C4_STYLE[e.type]?.label ?? e.type : e.type)

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

/**
 * The Diagram Studio app (D2): opens a project from this browser's library, shows its views, model browser and
 * properties, autosaves, and keeps version history. Drawing on the canvas comes with the visual editor (D3).
 */
export default function StudioApp({ enabled }: { enabled: EnabledNotations }) {
  const [project, setProject] = useState<StudioProject | null>(null)
  const [loading, setLoading] = useState(true)
  const [picker, setPicker] = useState(false)
  const [viewId, setViewId] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [filter, setFilter] = useState('')
  const [zoom, setZoom] = useState<'fit' | '100'>('fit')
  const [memoryOnly, setMemoryOnly] = useState(false)
  const [snapshots, setSnapshots] = useState<Snapshot[] | null>(null)
  const [status, setStatus] = useState('')
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const open = useCallback(async (p: StudioProject) => {
    setProject(p); setViewId(p.views[0]?.id ?? ''); setSelected(null); setPicker(false); setSnapshots(null)
    await setLastOpened(p.id)
    const url = new URL(window.location.href)
    url.searchParams.set('project', p.id); url.searchParams.delete('new')
    window.history.replaceState(null, '', url)
  }, [])

  useEffect(() => {
    void (async () => {
      setMemoryOnly(!(await isPersistent()))
      const q = new URLSearchParams(window.location.search)
      const id = q.get('project') ?? (q.has('new') ? undefined : await getLastOpened())
      const p = id ? await getProject(id) : undefined
      if (p) await open(p)
      else setPicker(true)
      setLoading(false)
    })()
  }, [open])

  const update = (change: (p: StudioProject) => StudioProject) => {
    setProject((cur) => {
      if (!cur) return cur
      const next = { ...change(cur), updatedAt: new Date().toISOString() }
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => { void saveProject(next).then(() => setStatus('Saved')) }, 600)
      setStatus('Saving…')
      return next
    })
  }

  const create = async (p: StudioProject) => {
    await saveProject(p)
    await saveSnapshot(p, 'Created')
    await open(p)
  }

  // Automatic hourly snapshot while the project is open.
  useEffect(() => {
    if (!project) return
    const t = setInterval(() => { void saveSnapshot(project, 'Automatic (hourly)') }, 60 * 60 * 1000)
    return () => clearInterval(t)
  }, [project])

  const svg = useMemo(() => (project ? renderView(project, viewId) : ''), [project, viewId])
  const el = project?.elements.find((e) => e.id === selected)
  const groups = useMemo(() => {
    const m = new Map<string, StudioElement[]>()
    for (const e of project?.elements ?? []) {
      if (filter && !`${e.name} ${typeLabel(e)}`.toLowerCase().includes(filter.toLowerCase())) continue
      const k = `${NOTATION_LABELS[e.notation]} · ${typeLabel(e)}`
      m.set(k, [...(m.get(k) ?? []), e])
    }
    return [...m].sort((a, b) => a[0].localeCompare(b[0]))
  }, [project, filter])
  const notice: NoticeNotation[] = useMemo(() => [...new Set((project?.elements ?? []).map((e) => e.notation))] as NoticeNotation[], [project])

  if (loading) return <div className="sd-loading"><p>Opening Diagram Studio…</p><p className="muted">Draw architecture diagrams in your browser, starting from ready-made C4 and ArchiMate templates. Your projects are saved on this device, not on our servers.</p></div>

  return (
    <div className="sd-app">
      <header className="sd-bar">
        <Link href="/" className="sd-logo" title="Back to Techies Help">th</Link>
        {project ? (
          <input className="sd-name" aria-label="Project name" value={project.name} maxLength={200} onChange={(e) => update((p) => ({ ...p, name: e.target.value }))} />
        ) : <span className="sd-name">Diagram Studio</span>}
        {project && <span className="chip sd-notation">{NOTATION_LABELS[project.notation]}</span>}
        <nav className="sd-menu" aria-label="Studio">
          <button type="button" className="btn ghost sm" onClick={() => setPicker(true)}>New</button>
          <Link className="btn ghost sm" href="/studio/projects">Projects</Link>
          {project && <>
            <button type="button" className="btn ghost sm" onClick={() => { void saveSnapshot(project, 'Saved by you').then(() => setStatus('Snapshot saved')) }}>Save snapshot</button>
            <button type="button" className="btn ghost sm" onClick={() => { void listSnapshots(project.id).then(setSnapshots) }}>History</button>
            <button type="button" className="btn ghost sm" onClick={() => download(projectFileName(project), JSON.stringify(project, null, 2))}>Download project</button>
          </>}
          <details className="sd-help">
            <summary className="btn ghost sm">Help</summary>
            <div className="sd-help-menu">
              <Link href="/reference/c4">C4 model reference</Link>
              <Link href="/reference/archimate">ArchiMate reference</Link>
              <Link href="/apps/architecture-diagram-generator">Quick text-to-diagram tool</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/privacy">Privacy</Link>
            </div>
          </details>
        </nav>
        <span className="sd-status muted" role="status">{status}</span>
        <Link href="/" className="btn ghost sm sd-back">Back to Techies Help</Link>
      </header>

      {memoryOnly && <p className="sd-banner" role="alert">This browser isn’t letting us save projects, so your work only lasts until you close this tab. Use <b>Download project</b> to keep a copy.</p>}

      {project ? (
        <div className="sd-main">
          <aside className="sd-side" aria-label="Model">
            <h2 className="sd-h">Model</h2>
            <input type="search" className="sd-search" placeholder="Find an element" aria-label="Find an element" value={filter} onChange={(e) => setFilter(e.target.value)} />
            {groups.map(([k, list]) => (
              <details key={k} open>
                <summary>{k} <span className="muted">{list.length}</span></summary>
                <ul>
                  {list.map((e) => <li key={e.id}><button type="button" className={`sd-item${selected === e.id ? ' on' : ''}`} onClick={() => setSelected(e.id)}>{e.name || '(unnamed)'}</button></li>)}
                </ul>
              </details>
            ))}
            {!project.elements.length && <p className="muted">No elements yet. The visual editor (coming next) lets you draw them; for now, start from a template.</p>}
            {orphans(project).length > 0 && <p className="muted">{orphans(project).length} element{orphans(project).length === 1 ? '' : 's'} not in any view.</p>}
          </aside>

          <section className="sd-canvas-wrap" aria-label="Diagram">
            <div className="sd-views" role="tablist" aria-label="Views">
              {project.views.map((v) => <button key={v.id} type="button" role="tab" aria-selected={v.id === viewId} className={`chip-btn${v.id === viewId ? ' on' : ''}`} onClick={() => setViewId(v.id)}>{v.name}</button>)}
              <span className="sd-spacer" />
              <button type="button" className={`chip-btn${zoom === 'fit' ? ' on' : ''}`} onClick={() => setZoom('fit')}>Fit</button>
              <button type="button" className={`chip-btn${zoom === '100' ? ' on' : ''}`} onClick={() => setZoom('100')}>100%</button>
            </div>
            <div
              className={`sd-canvas${zoom === 'fit' ? ' fit' : ''}`}
              tabIndex={0}
              aria-label="Diagram canvas. Select an element to see its properties."
              onClick={(e) => { const g = (e.target as Element).closest('[data-el]'); setSelected(g?.getAttribute('data-el') ?? null) }}
              dangerouslySetInnerHTML={{ __html: svg }}
            />
            <p className="muted sd-note">Viewing mode: the visual editor (drag, connect, resize) is the next Studio release. Names and documentation can be edited in the Properties panel.</p>
            {notice.length > 0 && <TrademarkNotice notations={notice} />}
          </section>

          <aside className="sd-props" aria-label="Properties">
            <h2 className="sd-h">Properties</h2>
            {el ? (
              <form onSubmit={(e) => e.preventDefault()}>
                <p className="muted">{NOTATION_LABELS[el.notation]} · {typeLabel(el)}</p>
                <label>Name<input value={el.name} maxLength={200} onChange={(e) => update((p) => ({ ...p, elements: p.elements.map((x) => (x.id === el.id ? { ...x, name: e.target.value } : x)) }))} /></label>
                {el.notation === 'c4' && <label>Technology<input value={el.technology ?? ''} maxLength={120} onChange={(e) => update((p) => ({ ...p, elements: p.elements.map((x) => (x.id === el.id ? { ...x, technology: e.target.value } : x)) }))} /></label>}
                <label>Description<textarea rows={3} value={el.description ?? ''} maxLength={1000} onChange={(e) => update((p) => ({ ...p, elements: p.elements.map((x) => (x.id === el.id ? { ...x, description: e.target.value } : x)) }))} /></label>
                <label>Documentation<textarea rows={6} value={el.documentation ?? ''} maxLength={20000} onChange={(e) => update((p) => ({ ...p, elements: p.elements.map((x) => (x.id === el.id ? { ...x, documentation: e.target.value } : x)) }))} /></label>
                <p className="muted">Shown in {whereUsed(project, el.id).map((v) => v.name).join(', ') || 'no views'}.</p>
              </form>
            ) : <p className="muted">Select an element in the model or on the canvas.</p>}
            {snapshots && (
              <div className="sd-history">
                <h2 className="sd-h">History</h2>
                {snapshots.length ? (
                  <ul>
                    {snapshots.map((s) => (
                      <li key={s.at}>
                        <span>{new Date(s.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })} · {s.label}</span>
                        <button type="button" className="btn ghost sm" onClick={() => { if (confirm('Restore this version? Your current version is saved to history first.')) { void saveSnapshot(project, 'Before restore').then(() => { update(() => ({ ...structuredClone(s.project), id: project.id })); setViewId(s.project.views[0]?.id ?? '') }) } }}>Restore</button>
                      </li>
                    ))}
                  </ul>
                ) : <p className="muted">No snapshots yet.</p>}
              </div>
            )}
          </aside>
        </div>
      ) : (
        <div className="sd-empty"><p>Pick a notation and a starting point to begin.</p><button type="button" className="btn primary" onClick={() => setPicker(true)}>New diagram</button></div>
      )}

      {picker && <NewProjectPicker enabled={enabled} onCreate={(p) => void create(p)} onClose={project ? () => setPicker(false) : undefined} />}
    </div>
  )
}
