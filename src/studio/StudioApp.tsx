'use client'

import SiteLinks from '@/studio/platform/SiteLinks'
import Link from '../components/Link'
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { ELEMENT, RELATION } from '@/notation/archimate'
import TrademarkNotice, { type NoticeNotation } from '@/components/TrademarkNotice'
import NewProjectPicker, { type EnabledNotations } from './NewProjectPicker'
import EditorCanvas, { PALETTE_MIME } from './EditorCanvas'
import { NOTATION_LABELS, orphans, parseProjectFile, projectFileName, whereUsed, type StudioElement, type StudioProject } from './model'
import {
  addElement, addToView, addView, archVersion, C4_NAMES, connect, deleteView, emptyHistory, GRID, moveNodes, record, redo, relationOptions,
  removeFromModel, removeFromView, renameView, resizeNode, undo, updateElement, updateRelationship, type History, type RelationOption,
} from './edit'
import { paletteFor, searchPalette, type PaletteItem } from './palette'
import { groupStyle, manifestUrl, type CloudVendor, type StudioIcon } from './cloud'
import { getBackupMeta, getLastOpened, getProject, isPersistent, listSnapshots, saveProject, saveSnapshot, setBackupMeta, setLastOpened, takeHandoff, type Snapshot } from './store'
import { backupDue, DAY_MS, persistState, requestPersistence, saveErrorMessage, type PersistState } from './platform/safeguards'
import { projectFromTemplate, SAMPLES, TEMPLATES } from './templates'
import { TabLock } from './platform/tabLock'
import type { ExportKind, ExportRequest } from './export/run'
import { downloadBlob } from '../apps/kit/download'
import { track } from '@/lib/track'

const typeLabel = (e: StudioElement) => (e.notation === 'archimate' ? ELEMENT[e.type]?.label ?? e.type : e.notation === 'c4' ? C4_NAMES[e.type] ?? e.type : groupStyle(e.notation, e.type)?.label ?? e.technology ?? e.type)

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

const EXPORT_LABEL: Record<ExportKind, string> = { docx: 'Word', pptx: 'PowerPoint', png: 'PNG', svg: 'SVG', pdf: 'PDF' }

type ConnectMenu = { from: string; to: string; x: number; y: number; options: RelationOption[] }
const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

/**
 * The Diagram Studio app: a project from this browser's library, with a palette, an editable canvas, a model
 * browser and properties. Autosaves, keeps version history, and has undo and redo for every change.
 */
export default function StudioApp({ enabled }: { enabled: EnabledNotations }) {
  const [project, setProject] = useState<StudioProject | null>(null)
  const projectRef = useRef<StudioProject | null>(null)
  const hist = useRef<History>(emptyHistory())
  const [histSize, setHistSize] = useState({ past: 0, future: 0 })
  const [loading, setLoading] = useState(true)
  const [picker, setPicker] = useState(false)
  const [viewId, setViewId] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [selectedRel, setSelectedRel] = useState<string | null>(null)
  const [tab, setTab] = useState<'shapes' | 'model'>('shapes')
  const [filter, setFilter] = useState('')
  const [shapeQuery, setShapeQuery] = useState('')
  const [armed, setArmed] = useState<PaletteItem | null>(null)
  const [menu, setMenu] = useState<ConnectMenu | null>(null)
  const [connectTo, setConnectTo] = useState('')
  const [connectType, setConnectType] = useState('')
  const [zoom, setZoom] = useState<'fit' | '100'>('fit')
  const [icons, setIcons] = useState<Partial<Record<CloudVendor, StudioIcon[]>>>({})
  const [iconError, setIconError] = useState(false)
  const [memoryOnly, setMemoryOnly] = useState(false)
  const [snapshots, setSnapshots] = useState<Snapshot[] | null>(null)
  const [status, setStatus] = useState('')
  // Saving safeguards (safeguards.ts): a failed save, whether the browser keeps our storage, the backup reminder.
  const [saveError, setSaveError] = useState('')
  const [persist, setPersist] = useState<PersistState>('unsupported')
  const [backup, setBackup] = useState<{ lastBackupAt: string | null } | false>(false)
  const pendingSave = useRef<StudioProject | null>(null)
  // Another tab is editing this project (cross-tab lock): this tab only shows it until it takes over.
  const [readOnly, setReadOnly] = useState(false)
  const readOnlyRef = useRef(false)
  const lock = useRef<TabLock | null>(null)
  const appRef = useRef<HTMLDivElement>(null)
  const [canFull, setCanFull] = useState(false)
  // Export (decision-studio-exports.md): Word and PowerPoint go straight away; PNG, SVG and PDF ask a few options.
  const [exportAsk, setExportAsk] = useState<ExportKind | null>(null)
  const [exportOpts, setExportOpts] = useState({ selectionOnly: false, scale: 2, transparent: false, source: true, allViews: true, size: 'A4' as 'A4' | 'A3', orientation: 'landscape' as 'landscape' | 'portrait' })
  const [exporting, setExporting] = useState<ExportKind | null>(null)
  const [isFull, setIsFull] = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const menuFirst = useRef<HTMLButtonElement>(null)

  const syncHist = () => setHistSize({ past: hist.current.past.length, future: hist.current.future.length })

  /** Write the pending change now. Says so plainly if the browser refuses it. */
  const flushSave = useCallback(async () => {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null }
    const p = pendingSave.current
    if (!p) return
    try {
      await saveProject(p)
      if (pendingSave.current === p) pendingSave.current = null
      setSaveError(''); setStatus('Saved'); lock.current?.saved()
    } catch (e) {
      setSaveError(saveErrorMessage(e)); setStatus('Not saved')
    }
  }, [])

  /** Show and autosave a new state. `before` records one undo step. */
  const put = useCallback((next: StudioProject, before?: StudioProject) => {
    if (readOnlyRef.current) { setStatus('Read-only: this project is being edited in another tab'); return }
    const stamped = { ...next, updatedAt: new Date().toISOString() }
    if (before) { hist.current = record(hist.current, before); syncHist() }
    projectRef.current = stamped
    setProject(stamped)
    if (saveTimer.current) clearTimeout(saveTimer.current)
    setStatus('Saving…')
    pendingSave.current = stamped
    saveTimer.current = setTimeout(() => void flushSave(), 600)
    void requestPersistence().then(setPersist)
  }, [])

  // Don't lose the last edit when the tab is hidden or closed inside the autosave delay, and warn before
  // leaving with a change the browser hasn't stored.
  useEffect(() => {
    const hide = () => { if (document.visibilityState === 'hidden') void flushSave() }
    const leave = () => void flushSave()
    const warn = (e: BeforeUnloadEvent) => { if (pendingSave.current) { void flushSave(); e.preventDefault(); e.returnValue = '' } }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', leave)
    window.addEventListener('beforeunload', warn)
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', leave); window.removeEventListener('beforeunload', warn) }
  }, [flushSave])

  /** Download the project file and remember when, for the backup reminder. */
  const downloadProject = useCallback((p: StudioProject) => {
    download(projectFileName(p), JSON.stringify(p, null, 2))
    setBackup(false)
    void setBackupMeta(p.id, { lastBackupAt: new Date().toISOString() })
  }, [])

  /** Apply a change with one undo step. */
  const change = useCallback((fn: (p: StudioProject) => StudioProject) => {
    const cur = projectRef.current
    if (!cur) return
    const next = fn(cur)
    if (next !== cur) put(next, cur)
  }, [put])

  /** Typing in a field: one undo step when the field gains focus, then live updates. */
  const typingStart = () => { if (projectRef.current && !readOnlyRef.current) { hist.current = record(hist.current, projectRef.current); syncHist() } }
  const typing = (fn: (p: StudioProject) => StudioProject) => { const cur = projectRef.current; if (cur) put(fn(cur)) }

  const open = useCallback(async (p: StudioProject) => {
    const mine = lock.current ? await lock.current.open(p.id) : true
    readOnlyRef.current = !mine
    setReadOnly(!mine)
    projectRef.current = p
    hist.current = emptyHistory(); syncHist()
    setProject(p); setViewId(p.views[0]?.id ?? ''); setSelected([]); setSelectedRel(null); setPicker(false); setSnapshots(null); setArmed(null)
    setTab(p.elements.length ? 'model' : 'shapes')
    await setLastOpened(p.id)
    const url = new URL(window.location.href)
    url.searchParams.set('project', p.id); url.searchParams.delete('new')
    window.history.replaceState(null, '', url)
  }, [])

  useEffect(() => {
    void (async () => {
      setMemoryOnly(!(await isPersistent()))
      setPersist(await persistState())
      // A hand-off from another page (Diagram Generator, landing page templates) comes in the URL fragment,
      // which never reaches the server: #import=<one-time key> or #template=<template id>.
      const hash = new URLSearchParams(window.location.hash.slice(1))
      if (hash.has('import') || hash.has('template')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search)
        // Sample projects (SAMPLES) open the same way; they are ArchiMate 4, so they need version 4 switched on.
        const t = [...TEMPLATES, ...SAMPLES].find((x) => x.id === hash.get('template'))
        const allowed = t && enabled[t.notation] && !(t.id.startsWith('sample-') && enabled.archimate4 === false)
        const incoming = hash.has('import') ? await takeHandoff(hash.get('import')!) : t && allowed ? projectFromTemplate(t) : undefined
        // Read back through the project-file parser, so a hand-off gets the same checks as an imported file.
        const checked = incoming ? parseProjectFile(JSON.stringify(incoming)).project : undefined
        if (checked) {
          const p = { ...checked, template: incoming!.template }
          await saveProject(p)
          await saveSnapshot(p, 'Created')
          await open(p)
          setLoading(false)
          return
        }
        setStatus(hash.has('import') ? 'That hand-off has expired. Open it again from the Diagram Generator.' : 'That template isn’t available.')
      }
      const q = new URLSearchParams(window.location.search)
      const id = q.get('project') ?? (q.has('new') ? undefined : await getLastOpened())
      const p = id ? await getProject(id) : undefined
      if (p) await open(p)
      else setPicker(true)
      setLoading(false)
    })()
  }, [open, enabled])

  const create = async (p: StudioProject) => {
    void requestPersistence().then(setPersist)
    await saveProject(p)
    await saveSnapshot(p, 'Created')
    await open(p)
  }

  // Backup reminder: checked when a project opens and when the storage promise changes, not on every edit.
  const projectId = project?.id
  useEffect(() => {
    const p = projectRef.current
    if (!projectId || !p || readOnlyRef.current) { setBackup(false); return }
    let live = true
    void getBackupMeta(projectId).then((m) => {
      if (live) setBackup(backupDue({ elements: p.elements.length, createdAt: p.createdAt, updatedAt: p.updatedAt, lastBackupAt: m.lastBackupAt, snoozedUntil: m.snoozedUntil, persist }))
    })
    return () => { live = false }
  }, [projectId, persist])

  // Automatic hourly snapshot while the project is open.
  useEffect(() => {
    if (!project) return
    const t = setInterval(() => { if (projectRef.current && !readOnlyRef.current) void saveSnapshot(projectRef.current, 'Automatic (hourly)') }, 60 * 60 * 1000)
    return () => clearInterval(t)
  }, [project?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const doUndo = useCallback(() => {
    const cur = projectRef.current
    if (!cur) return
    const r = undo(hist.current, cur)
    hist.current = r.history; syncHist()
    if (r.project) { put(r.project); setStatus('Undone') }
  }, [put])
  const doRedo = useCallback(() => {
    const cur = projectRef.current
    if (!cur) return
    const r = redo(hist.current, cur)
    hist.current = r.history; syncHist()
    if (r.project) { put(r.project); setStatus('Redone') }
  }, [put])

  // Undo and redo work anywhere except while typing in a field (the field's own undo wins there).
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || isTyping(e.target)) return
      const k = e.key.toLowerCase()
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); doUndo() } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); doRedo() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [doUndo, doRedo])

  useEffect(() => { if (menu) menuFirst.current?.focus() }, [menu])

  // Cross-tab lock: one editing tab per project.
  useEffect(() => {
    const l = new TabLock({
      onReadOnly: () => { readOnlyRef.current = true; setReadOnly(true); setStatus('Read-only') },
      onRemoteSave: (id) => {
        void getProject(id).then((p) => { if (p && projectRef.current?.id === id) { projectRef.current = p; setProject(p) } })
      },
    })
    lock.current = l
    return () => { l.close(); lock.current = null }
  }, [])
  const takeOver = async () => {
    const id = projectRef.current?.id
    if (!id) return
    const latest = await getProject(id)
    lock.current?.claim()
    readOnlyRef.current = false
    setReadOnly(false)
    hist.current = emptyHistory(); syncHist()
    if (latest) { projectRef.current = latest; setProject(latest) }
    setStatus('Editing here')
  }

  // Full screen (decision-studio-landing.md §6): the button and F; Escape is the browser's own exit.
  useEffect(() => {
    setCanFull(Boolean(document.fullscreenEnabled && typeof Element.prototype.requestFullscreen === 'function'))
    const on = () => setIsFull(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])
  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    else appRef.current?.requestFullscreen().catch(() => setCanFull(false))
  }, [])
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'f' || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || !canFull) return
      e.preventDefault()
      toggleFull()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canFull, toggleFull])

  // The AWS and Azure icon lists are fetched only when the Shapes panel is open (about 60 KB each).
  useEffect(() => {
    if (!project || tab !== 'shapes') return
    for (const v of ['aws', 'azure'] as CloudVendor[]) {
      if (!enabled[v] || icons[v]) continue
      fetch(manifestUrl(v))
        .then((r) => (r.ok ? (r.json() as Promise<StudioIcon[]>) : Promise.reject(new Error(String(r.status)))))
        .then((list) => setIcons((cur) => ({ ...cur, [v]: Array.isArray(list) ? list : [] })))
        .catch(() => setIconError(true))
    }
  }, [project, tab, enabled, icons])

  const version = project ? archVersion(project) : '3.2'
  const fullPalette = useMemo(() => (project ? paletteFor(project.notation, enabled, version, icons) : []), [project, enabled, version, icons])
  const palette = useMemo(() => searchPalette(fullPalette, shapeQuery), [fullPalette, shapeQuery])
  const allowedShapes = useMemo(() => new Set(fullPalette.flatMap((g) => g.items.map((i) => `${i.notation}:${i.type}`))), [fullPalette])
  const view = project?.views.find((v) => v.id === viewId) ?? project?.views[0]
  const el = selected.length === 1 ? project?.elements.find((e) => e.id === selected[0]) : undefined
  const rel = selectedRel ? project?.relationships.find((r) => r.id === selectedRel) : undefined
  const nameOf = (id: string) => project?.elements.find((e) => e.id === id)?.name || '(unnamed)'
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
  const onView = new Set(view?.nodes.map((n) => n.element) ?? [])
  const connectOptions = el && connectTo && project ? relationOptions(project, el.id, connectTo) : []

  const select = (ids: string[], r: string | null = null) => { setSelected(ids); setSelectedRel(r); setConnectTo(''); setConnectType('') }

  const place = (item: PaletteItem, x: number, y: number) => {
    const cur = projectRef.current
    if (!cur || !view || !allowedShapes.has(`${item.notation}:${item.type}`)) return
    // Cloud icons start with the product name, which stays with the element (vendor terms) if it's renamed.
    const r = addElement(cur, view.id, { notation: item.notation, type: item.type, ...(item.product ? { name: item.product, technology: item.product } : groupStyle(item.notation, item.type) ? { name: item.label } : {}) }, x, y)
    put(r.project, cur)
    select([r.id])
    setArmed(null)
    setStatus(`Added ${item.label}`)
  }

  const finishConnect = (from: string, to: string, type: string) => {
    const cur = projectRef.current
    if (!cur || !view) return
    const r = connect(cur, view.id, from, to, type)
    if (r.error) { setStatus(r.error); return }
    put(r.project, cur)
    select([], r.id!)
    setMenu(null)
    setStatus(`Connected ${nameOf(from)} to ${nameOf(to)}`)
  }

  const requestConnect = (from: string, to: string, x: number, y: number) => {
    const cur = projectRef.current
    if (!cur) return
    const options = relationOptions(cur, from, to)
    if (!options.length) { setStatus('ArchiMate doesn’t allow any relationship between those two elements.'); return }
    if (options.length === 1 && options[0]!.type === 'rel') { finishConnect(from, to, 'rel'); return }
    setMenu({ from, to, x: Math.min(x, window.innerWidth - 300), y: Math.min(y, window.innerHeight - 380), options })
  }

  const canvasKey = (e: KeyboardEvent<HTMLDivElement>, centre: { x: number; y: number }) => {
    if (!view || readOnlyRef.current) return
    if (e.key === 'Escape') { setArmed(null); select([]); return }
    if (e.key === 'Enter' && armed) { e.preventDefault(); place(armed, centre.x, centre.y); return }
    if ((e.key === 'Delete' || e.key === 'Backspace') && (selected.length || selectedRel)) {
      e.preventDefault()
      change((p) => removeFromView(p, view.id, selectedRel ? [selectedRel] : selected))
      select([])
      setStatus('Removed from this view (still in the model)')
      return
    }
    const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const dir = d[e.key]
    if (!dir || !selected.length) return
    e.preventDefault()
    const step = e.shiftKey ? 1 : GRID
    if (e.altKey && selected.length === 1) {
      const n = view.nodes.find((x) => x.element === selected[0])
      if (n) change((p) => resizeNode(p, view.id, n.element, n.w + dir[0] * step, n.h + dir[1] * step, !e.shiftKey))
    } else {
      change((p) => moveNodes(p, view.id, selected, dir[0] * step, dir[1] * step, !e.shiftKey))
    }
  }

  const doExport = async (kind: ExportKind) => {
    const cur = projectRef.current
    if (!cur || !view) return
    const o = exportOpts
    const req: ExportRequest = {
      kind, viewId: view.id,
      selection: o.selectionOnly && selected.length ? selected : undefined,
      scale: o.scale, transparent: o.transparent, source: o.source,
      allViews: o.allViews, size: o.size, orientation: o.orientation,
    }
    setExporting(kind)
    setStatus(`Building ${EXPORT_LABEL[kind]}…`)
    try {
      const { runExport } = await import('./export/run')
      const { name, blob } = await runExport(cur, req)
      downloadBlob(name, blob)
      track('studio_action', { action: `export_${kind}` })
      setStatus(`${EXPORT_LABEL[kind]} downloaded`)
      setExportAsk(null)
    } catch {
      setStatus(`Couldn’t build the ${EXPORT_LABEL[kind]} file. Try again, or download the project file instead.`)
    } finally {
      setExporting(null)
    }
  }

  const centreOfView = () => {
    if (!view?.nodes.length) return { x: 400, y: 250 }
    const xs = view.nodes.map((n) => n.x + n.w), ys = view.nodes.map((n) => n.y + n.h)
    return { x: Math.max(...xs) + 140, y: Math.min(...view.nodes.map((n) => n.y)) + 40 + (Math.max(...ys) - Math.min(...view.nodes.map((n) => n.y))) / 2 }
  }

  if (loading) return <div className="sd-loading"><p>Opening Diagram Studio…</p><p className="muted">Draw architecture diagrams in your browser with AWS and Azure icons, C4 or ArchiMate, starting from ready-made templates. Your projects are saved on this device, not on our servers.</p></div>

  return (
    <div className={`sd-app${readOnly ? ' read-only' : ''}`} ref={appRef}>
      <header className="sd-bar">
        <SiteLinks />
        {project ? (
          <input className="sd-name" aria-label="Project name" value={project.name} maxLength={200} onFocus={typingStart} onChange={(e) => typing((p) => ({ ...p, name: e.target.value }))} />
        ) : <span className="sd-name">Diagram Studio</span>}
        {project && <span className="chip sd-notation">{NOTATION_LABELS[project.notation]}{project.notation === 'archimate' ? ` ${version}` : ''}</span>}
        <nav className="sd-menu" aria-label="Studio">
          <button type="button" className="btn ghost sm" onClick={() => setPicker(true)}>New</button>
          <Link className="btn ghost sm" href="/studio/projects">Projects</Link>
          {project && <>
            <button type="button" className="btn ghost sm" onClick={doUndo} disabled={readOnly || !histSize.past} title="Undo (Ctrl+Z)">Undo</button>
            <button type="button" className="btn ghost sm" onClick={doRedo} disabled={readOnly || !histSize.future} title="Redo (Ctrl+Y)">Redo</button>
            <details className="sd-help">
              <summary className="btn ghost sm">Export</summary>
              <div className="sd-help-menu" role="menu" aria-label="Export">
                {(['docx', 'pptx', 'png', 'svg', 'pdf'] as ExportKind[]).map((k) => (
                  <button key={k} type="button" role="menuitem" disabled={exporting !== null} onClick={(e) => { e.currentTarget.closest('details')?.removeAttribute('open'); if (k === 'docx' || k === 'pptx') void doExport(k); else setExportAsk(k) }}>
                    {exporting === k ? 'Building…' : EXPORT_LABEL[k]}
                  </button>
                ))}
                <hr />
                <button type="button" role="menuitem" onClick={(e) => { e.currentTarget.closest('details')?.removeAttribute('open'); downloadProject(project); track('studio_action', { action: 'export_project' }) }}>Project file (.thdiagram.json)</button>
              </div>
            </details>
            <details className="sd-help">
              <summary className="btn ghost sm">Project</summary>
              <div className="sd-help-menu">
                <button type="button" onClick={(e) => { e.currentTarget.closest('details')?.removeAttribute('open'); void saveSnapshot(project, 'Saved by you').then(() => setStatus('Snapshot saved')) }}>Save a snapshot</button>
                <button type="button" onClick={(e) => { e.currentTarget.closest('details')?.removeAttribute('open'); void listSnapshots(project.id).then(setSnapshots) }}>Version history</button>
                <button type="button" onClick={(e) => { e.currentTarget.closest('details')?.removeAttribute('open'); downloadProject(project) }}>Download project file</button>
                <a href={`/studio?project=${encodeURIComponent(project.id)}`} target="_blank" rel="noopener">Open in new tab ↗</a>
              </div>
            </details>
          </>}
          <Link href="/diagram-studio" className="btn ghost sm sd-what">What is Diagram Studio?</Link>
          <details className="sd-help">
            <summary className="btn ghost sm">Help</summary>
            <div className="sd-help-menu">
              <Link href="/diagram-studio">About Diagram Studio</Link>
              <Link href="/reference/c4">C4 model reference</Link>
              <Link href="/reference/archimate">ArchiMate reference</Link>
              <Link href="/apps/architecture-diagram-generator">Quick text-to-diagram tool</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/privacy">Privacy</Link>
            </div>
          </details>
        </nav>
        {canFull && <button type="button" className="btn ghost sm" onClick={toggleFull} aria-pressed={isFull} title="Full screen (F)">{isFull ? 'Exit full screen' : 'Full screen'}</button>}
        <span className="sd-status muted" role="status">{status}</span>
        <Link href="/" className="btn ghost sm sd-back">Back to Techies Help</Link>
      </header>

      {readOnly && project && (
        <p className="sd-banner sd-locked" role="status">
          This project is open for editing in another tab, so it’s read-only here and follows that tab’s changes. Switch to that tab, or
          {' '}<button type="button" className="btn sm" onClick={() => void takeOver()}>Take over editing here</button>
        </p>
      )}
      {saveError && project && (
        <p className="sd-banner sd-save-error" role="alert">
          {saveError} <button type="button" className="btn sm" onClick={() => downloadProject(project)}>Download project file</button>{' '}
          <button type="button" className="btn ghost sm" onClick={() => { pendingSave.current = projectRef.current; void flushSave() }}>Try saving again</button>
        </p>
      )}
      {!saveError && !memoryOnly && backup && project && (
        <p className="sd-banner" role="status">
          This project is only kept in this browser{backup.lastBackupAt ? <> and you last downloaded a copy on {new Date(backup.lastBackupAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</> : <> and you haven’t downloaded a copy yet</>}.{' '}
          <button type="button" className="btn sm" onClick={() => downloadProject(project)}>Download a copy</button>{' '}
          <button type="button" className="btn ghost sm" onClick={() => { setBackup(false); void setBackupMeta(project.id, { snoozedUntil: new Date(Date.now() + 7 * DAY_MS).toISOString() }) }}>Remind me in a week</button>
        </p>
      )}
      {memoryOnly && <p className="sd-banner" role="alert">This browser isn’t letting us save projects, so your work only lasts until you close this tab. Use <b>Project → Download project file</b> to keep a copy.</p>}

      {project && view ? (
        <div className="sd-main">
          <aside className="sd-side" aria-label="Shapes and model">
            <div className="sd-tabs" role="tablist" aria-label="Side panel">
              <button type="button" role="tab" aria-selected={tab === 'shapes'} className={`chip-btn${tab === 'shapes' ? ' on' : ''}`} onClick={() => setTab('shapes')}>Shapes</button>
              <button type="button" role="tab" aria-selected={tab === 'model'} className={`chip-btn${tab === 'model' ? ' on' : ''}`} onClick={() => setTab('model')}>Model <span className="muted">{project.elements.length}</span></button>
            </div>
            {tab === 'shapes' ? (
              <div role="tabpanel" aria-label="Shapes">
                <input type="search" className="sd-search" placeholder="Find a shape" aria-label="Find a shape" value={shapeQuery} onChange={(e) => setShapeQuery(e.target.value)} />
                <p className="muted sd-tip">{armed ? <>Click the canvas to place <b>{armed.label}</b>, or press Enter on the canvas. Esc cancels.</> : 'Drag a shape onto the canvas, or click it and then click where it goes.'}</p>
                {palette.map((g, gi) => (
                  <details key={g.title} open={(Boolean(shapeQuery) && palette.length <= 6) || (g.notation === project.notation && (g.notation === 'c4' || g.notation === 'archimate' || gi < 1))}>
                    <summary>{g.title} <span className="muted">{g.items.length}</span></summary>
                    <ul className="sd-palette">
                      {g.items.map((i) => (
                        <li key={i.type}>
                          <button
                            type="button"
                            draggable
                            aria-pressed={armed?.type === i.type && armed.notation === i.notation}
                            className={`sd-shape sd-shape-${i.notation}${armed?.type === i.type && armed.notation === i.notation ? ' on' : ''}`}
                            title={i.hint}
                            onDragStart={(e) => { e.dataTransfer.setData(PALETTE_MIME, JSON.stringify(i)); e.dataTransfer.effectAllowed = 'copy' }}
                            onClick={() => setArmed(armed?.type === i.type && armed.notation === i.notation ? null : i)}
                          >
                            {/* Official vendor icon file, shown as-is (next/image would re-encode it). */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {i.icon && <img src={i.icon} alt="" width={20} height={20} loading="lazy" />}
                            <span>{i.label}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
                {!palette.length && <p className="muted">No shapes match.</p>}
                {iconError && <p className="muted sd-tip">The AWS and Azure icon lists didn’t load. Check your connection and reopen this panel.</p>}
                {(enabled.aws || enabled.azure) && !iconError && (!icons.aws && enabled.aws || !icons.azure && enabled.azure) && <p className="muted sd-tip">Loading the AWS and Azure icons…</p>}
              </div>
            ) : (
              <div role="tabpanel" aria-label="Model">
                <input type="search" className="sd-search" placeholder="Find an element" aria-label="Find an element" value={filter} onChange={(e) => setFilter(e.target.value)} />
                {groups.map(([k, list]) => (
                  <details key={k} open>
                    <summary>{k} <span className="muted">{list.length}</span></summary>
                    <ul>
                      {list.map((e) => (
                        <li key={e.id} className="sd-row">
                          <button type="button" className={`sd-item${selected.includes(e.id) ? ' on' : ''}`} onClick={() => select([e.id])}>{e.name || '(unnamed)'}</button>
                          {!onView.has(e.id) && <button type="button" className="sd-add" aria-label={`Add ${e.name} to this view`} title="Add to this view" onClick={() => { const c = centreOfView(); change((p) => addToView(p, view.id, e.id, c.x, c.y)); select([e.id]) }}>+</button>}
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
                {!project.elements.length && <p className="muted">No elements yet. Add shapes from the Shapes tab.</p>}
                {orphans(project).length > 0 && <p className="muted">{orphans(project).length} element{orphans(project).length === 1 ? '' : 's'} not in any view.</p>}
              </div>
            )}
          </aside>

          <section className="sd-canvas-wrap" aria-label="Diagram">
            <div className="sd-views" role="tablist" aria-label="Views">
              {project.views.map((v) => <button key={v.id} type="button" role="tab" aria-selected={v.id === view.id} className={`chip-btn${v.id === view.id ? ' on' : ''}`} onClick={() => { setViewId(v.id); select([]) }} onDoubleClick={() => { const n = prompt('View name', v.name); if (n?.trim()) change((p) => renameView(p, v.id, n.trim())) }}>{v.name}</button>)}
              <button type="button" className="chip-btn" onClick={() => { const cur = projectRef.current; if (!cur) return; const r = addView(cur); put(r.project, cur); setViewId(r.id); select([]) }}>+ View</button>
              <details className="sd-help">
                <summary className="chip-btn" aria-label="View options">…</summary>
                <div className="sd-help-menu">
                  <button type="button" onClick={() => { const n = prompt('View name', view.name); if (n?.trim()) change((p) => renameView(p, view.id, n.trim())) }}>Rename this view</button>
                  {project.views.length > 1 && <button type="button" onClick={() => { if (confirm(`Delete the view “${view.name}”? Its elements stay in the model.`)) { change((p) => deleteView(p, view.id)); setViewId(project.views.find((v) => v.id !== view.id)!.id) } }}>Delete this view</button>}
                </div>
              </details>
              <span className="sd-spacer" />
              <button type="button" className={`chip-btn${zoom === 'fit' ? ' on' : ''}`} onClick={() => setZoom('fit')}>Fit</button>
              <button type="button" className={`chip-btn${zoom === '100' ? ' on' : ''}`} onClick={() => setZoom('100')}>100%</button>
            </div>
            <EditorCanvas
              project={project}
              viewId={view.id}
              zoom={zoom}
              selected={selected}
              selectedRel={selectedRel}
              armed={armed}
              readOnly={readOnly}
              onSelect={(ids, r) => select(ids, r ?? null)}
              onChange={(next, before) => put(next, before)}
              onPlace={place}
              onConnect={requestConnect}
              onRename={(id) => { select([id]); setTimeout(() => nameInput.current?.select(), 0) }}
              onKeyDown={canvasKey}
            />
            <p className="muted sd-phone-note">Editing works best on a tablet or computer. On a phone you can view, select and rename.</p>
            <p id="sd-canvas-help" className="muted sd-note">Drag to move (Alt turns off snapping) · drag the corner to resize · drag the blue dot onto another shape to connect · Shift-click to select several · Delete removes from this view · Ctrl+Z undoes.</p>
            {notice.length > 0 && <TrademarkNotice notations={notice} />}
          </section>

          <aside className="sd-props" aria-label="Properties">
            <h2 className="sd-h">Properties</h2>
            {el ? (
              <form onSubmit={(e) => e.preventDefault()}>
                <fieldset className="sd-fs" disabled={readOnly}>
                <p className="muted">{NOTATION_LABELS[el.notation]} · {typeLabel(el)}</p>
                <label>Name<input ref={nameInput} value={el.name} maxLength={200} onFocus={typingStart} onChange={(e) => typing((p) => updateElement(p, el.id, { name: e.target.value }))} /></label>
                {el.notation === 'c4' && <label>Technology<input value={el.technology ?? ''} maxLength={120} onFocus={typingStart} onChange={(e) => typing((p) => updateElement(p, el.id, { technology: e.target.value }))} /></label>}
                <label>Description<textarea rows={3} value={el.description ?? ''} maxLength={1000} onFocus={typingStart} onChange={(e) => typing((p) => updateElement(p, el.id, { description: e.target.value }))} /></label>
                <label>Documentation<textarea rows={5} value={el.documentation ?? ''} maxLength={20000} onFocus={typingStart} onChange={(e) => typing((p) => updateElement(p, el.id, { documentation: e.target.value }))} /></label>
                <p className="muted">Shown in {whereUsed(project, el.id).map((v) => v.name).join(', ') || 'no views'}.</p>

                {onView.has(el.id) && (
                  <fieldset className="sd-connect">
                    <legend>Connect to</legend>
                    <select aria-label="Element to connect to" value={connectTo} onChange={(e) => { setConnectTo(e.target.value); setConnectType('') }}>
                      <option value="">Choose an element…</option>
                      {view.nodes.filter((n) => n.element !== el.id).map((n) => <option key={n.element} value={n.element}>{nameOf(n.element)}</option>)}
                    </select>
                    {connectTo && (connectOptions.length ? (
                      <>
                        <select aria-label="Relationship" value={connectType || connectOptions[0]!.type} onChange={(e) => setConnectType(e.target.value)}>
                          {connectOptions.map((o) => <option key={o.type} value={o.type}>{o.label}</option>)}
                        </select>
                        <button type="button" className="btn sm" onClick={() => finishConnect(el.id, connectTo, connectType || connectOptions[0]!.type)}>Connect</button>
                      </>
                    ) : <p className="muted">ArchiMate doesn’t allow a relationship from {typeLabel(el)} to that element.</p>)}
                  </fieldset>
                )}

                <div className="sd-actions">
                  {onView.has(el.id) && <button type="button" className="btn ghost sm" onClick={() => { change((p) => removeFromView(p, view.id, [el.id])); select([]) }}>Remove from view</button>}
                  <button type="button" className="btn ghost sm sd-danger" onClick={() => { if (confirm(`Delete “${el.name}” from the whole project, with its relationships?`)) { change((p) => removeFromModel(p, [el.id])); select([]) } }}>Delete from model</button>
                </div>
                </fieldset>
              </form>
            ) : rel ? (
              <form onSubmit={(e) => e.preventDefault()}>
                <fieldset className="sd-fs" disabled={readOnly}>
                <p className="muted">{rel.notation === 'archimate' ? `ArchiMate · ${RELATION[rel.type]?.label ?? rel.type}` : 'Relationship'}</p>
                <p>{nameOf(rel.source)} → {nameOf(rel.target)}</p>
                {rel.notation === 'archimate' && RELATION[rel.type]?.note && <p className="muted">{RELATION[rel.type]!.note}</p>}
                <label>{rel.notation === 'archimate' ? 'Name' : 'Description'}<input value={rel.name ?? ''} maxLength={200} onFocus={typingStart} onChange={(e) => typing((p) => updateRelationship(p, rel.id, { name: e.target.value }))} /></label>
                {rel.notation !== 'archimate' && <label>Technology<input value={rel.technology ?? ''} maxLength={120} onFocus={typingStart} onChange={(e) => typing((p) => updateRelationship(p, rel.id, { technology: e.target.value }))} /></label>}
                <div className="sd-actions">
                  <button type="button" className="btn ghost sm" onClick={() => { change((p) => removeFromView(p, view.id, [rel.id])); select([]) }}>Remove from view</button>
                  <button type="button" className="btn ghost sm sd-danger" onClick={() => { change((p) => removeFromModel(p, [rel.id])); select([]) }}>Delete from model</button>
                </div>
                </fieldset>
              </form>
            ) : selected.length > 1 ? (
              <div>
                <p>{selected.length} elements selected.</p>
                <div className="sd-actions">
                  <button type="button" className="btn ghost sm" onClick={() => { change((p) => removeFromView(p, view.id, selected)); select([]) }}>Remove from view</button>
                </div>
              </div>
            ) : <p className="muted">Select a shape or a line to see its properties.</p>}
            {snapshots && (
              <div className="sd-history">
                <h2 className="sd-h">History</h2>
                {snapshots.length ? (
                  <ul>
                    {snapshots.map((s) => (
                      <li key={s.at}>
                        <span>{new Date(s.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })} · {s.label}</span>
                        <button type="button" className="btn ghost sm" onClick={() => { if (confirm('Restore this version? Your current version is saved to history first.')) { void saveSnapshot(project, 'Before restore').then(() => { change(() => ({ ...structuredClone(s.project), id: project.id })); setViewId(s.project.views[0]?.id ?? ''); select([]) }) } }}>Restore</button>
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

      {exportAsk && project && view && (
        <div className="sd-dialog-back" onClick={() => setExportAsk(null)}>
          <form className="sd-dialog" role="dialog" aria-modal="true" aria-label={`Export ${EXPORT_LABEL[exportAsk]}`} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === 'Escape') setExportAsk(null) }} onSubmit={(e) => { e.preventDefault(); void doExport(exportAsk) }}>
            <h2 className="sd-h">Export {EXPORT_LABEL[exportAsk]}</h2>
            {exportAsk === 'pdf' ? (
              <>
                <fieldset><legend>Views</legend>
                  <label><input type="radio" name="pv" checked={!exportOpts.allViews} onChange={() => setExportOpts({ ...exportOpts, allViews: false })} /> This view ({view.name})</label>
                  <label><input type="radio" name="pv" checked={exportOpts.allViews} onChange={() => setExportOpts({ ...exportOpts, allViews: true })} /> All {project.views.length} view{project.views.length === 1 ? '' : 's'}, one per page</label>
                </fieldset>
                <fieldset><legend>Paper</legend>
                  {(['A4', 'A3'] as const).map((z) => <label key={z}><input type="radio" name="ps" checked={exportOpts.size === z} onChange={() => setExportOpts({ ...exportOpts, size: z })} /> {z}</label>)}
                  {(['landscape', 'portrait'] as const).map((z) => <label key={z}><input type="radio" name="po" checked={exportOpts.orientation === z} onChange={() => setExportOpts({ ...exportOpts, orientation: z })} /> {z === 'landscape' ? 'Landscape' : 'Portrait'}</label>)}
                </fieldset>
              </>
            ) : (
              <>
                <fieldset><legend>What</legend>
                  <label><input type="radio" name="pa" checked={!exportOpts.selectionOnly || !selected.length} onChange={() => setExportOpts({ ...exportOpts, selectionOnly: false })} /> This view ({view.name})</label>
                  <label className={selected.length ? '' : 'muted'}><input type="radio" name="pa" disabled={!selected.length} checked={exportOpts.selectionOnly && selected.length > 0} onChange={() => setExportOpts({ ...exportOpts, selectionOnly: true })} /> The selection{selected.length ? ` (${selected.length})` : ' (select shapes first)'}</label>
                </fieldset>
                {exportAsk === 'png' && (
                  <fieldset><legend>Size</legend>
                    {[1, 2, 4].map((k) => <label key={k}><input type="radio" name="pk" checked={exportOpts.scale === k} onChange={() => setExportOpts({ ...exportOpts, scale: k })} /> {k}×</label>)}
                  </fieldset>
                )}
                <label className="sd-check"><input type="checkbox" checked={exportOpts.transparent} onChange={(e) => setExportOpts({ ...exportOpts, transparent: e.target.checked })} /> Transparent background</label>
                <label className="sd-check"><input type="checkbox" checked={exportOpts.source} onChange={(e) => setExportOpts({ ...exportOpts, source: e.target.checked })} /> Add “Techies Help · techieshelp.com” underneath</label>
              </>
            )}
            <p className="muted sd-tip">Built in your browser. Your diagram isn’t uploaded anywhere.</p>
            <div className="sd-actions">
              <button type="submit" className="btn primary sm" disabled={exporting !== null}>{exporting ? 'Building…' : `Download ${EXPORT_LABEL[exportAsk]}`}</button>
              <button type="button" className="btn ghost sm" onClick={() => setExportAsk(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {menu && (
        <div className="sd-relmenu" role="dialog" aria-label={`Connect ${nameOf(menu.from)} to ${nameOf(menu.to)}`} style={{ left: menu.x, top: menu.y }} onKeyDown={(e) => { if (e.key === 'Escape') setMenu(null) }}>
          <p className="sd-relmenu-h">{nameOf(menu.from)} → {nameOf(menu.to)}</p>
          {menu.options.map((o, i) => <button key={o.type} ref={i === 0 ? menuFirst : undefined} type="button" onClick={() => finishConnect(menu.from, menu.to, o.type)}>{o.label}</button>)}
          {project?.notation === 'archimate' && version === '4' && <p className="muted sd-relmenu-note">ArchiMate 4 checks are guidance, not the official relationship table.</p>}
          <button type="button" className="sd-relmenu-cancel" onClick={() => setMenu(null)}>Cancel</button>
        </div>
      )}

      {picker && <NewProjectPicker enabled={enabled} onCreate={(p) => void create(p)} onClose={project ? () => setPicker(false) : undefined} />}
    </div>
  )
}
