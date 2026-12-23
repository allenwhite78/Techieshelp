'use client'
/**
 * Document Studio (DS1, handoff §1): the studio home, projects, the shared file tray and the document viewer. Files
 * are read in this tab and never uploaded; their bytes are kept in this browser only when the project's "Store data
 * in this browser" switch is on. The modules (Redact, Clean before sharing) open from here in DS2–DS4.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from '@/components/Link'
import { track } from '@/lib/track'
import SiteLinks from '@/studio/platform/SiteLinks'
import StoreDataSwitch from '@/studio/platform/StoreDataSwitch'
import { requestPersistence } from '@/studio/platform/safeguards'
import { storesData } from '@/studio/platform/storeData'
import { ACCEPT, intake, LIMITS, TYPE_LABEL } from '../intake'
import { describeFile, forStorage, MODULES, modulesFor, newProject, toRef, type DocProject, type DocSettings } from '../project'
import type { Policy } from '../policy'
import { DEFAULT_REDACT, EMPTY_LISTS, type RedactLists, type RedactSettings } from '../redact'
import type { ModuleId, TrayFile } from '../types'
import { clearAll, deleteFile, deleteProject, deleteProjectFiles, listProjects, loadFile, saveFile, saveProject } from './store'
import Batch, { BATCH_TYPES } from './Batch'
import Clean from './Clean'
import Redact from './Redact'
import Viewer from './Viewer'
import Workbench from './Workbench'
import Bundle from './Bundle'
import Compare from './Compare'
import Images from './Images'
import Sign from './Sign'
import Sheet from './Sheet'
import Merge from './Merge'
import type { Recipe } from '../sheet/recipe'
import type { AnswerSet } from '../forms'
import { StepBar, WorkflowsPanel, type WorkflowRun } from './Workflows'
import { STEPS, toWorkflow, type PdfTool, type Workflow } from '../workflows'
import { BUILT_IN } from '../policy'
import './docs.css'

const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`)
const now = () => new Date().toISOString()
const pad = (n: number) => String(n).padStart(2, '0')
const stamp = (d = new Date()) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`

export default function DocumentStudioApp() {
  const [projects, setProjects] = useState<DocProject[] | null>(null)
  const [project, setProject] = useState<DocProject | null>(null)
  const [tray, setTray] = useState<TrayFile[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [problems, setProblems] = useState<string[]>([])
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [module, setModule] = useState<ModuleId | null>(null)
  const [batch, setBatch] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const projectRef = useRef<DocProject | null>(null)
  useEffect(() => { projectRef.current = project }, [project])

  const persist = useCallback(async (p: DocProject) => {
    const next = { ...p, updatedAt: now() }
    projectRef.current = next
    setProject(next)
    setProjects((list) => [next, ...(list ?? []).filter((x) => x.id !== next.id)])
    await saveProject(forStorage(next))
    return next
  }, [])

  /** Open a project: its settings and file list always; its files' bytes when it stores data. */
  const open = useCallback(async (p: DocProject) => {
    projectRef.current = p
    setProject(p); setSelected(null); setProblems([])
    const files: TrayFile[] = []
    if (storesData('documents', p)) for (const ref of p.files) { const bytes = await loadFile(p.id, ref.id); if (bytes) files.push({ ...ref, bytes }) }
    setTray(files)
    setSelected(files[0]?.id ?? null)
  }, [])

  useEffect(() => {
    void listProjects().then(async (list) => {
      setProjects(list)
      const want = new URLSearchParams(window.location.search).get('project')
      const p = list.find((x) => x.id === want) ?? list[0]
      if (p) await open(p)
    })
  }, [open])

  const ensureProject = useCallback(async (): Promise<DocProject> => projectRef.current ?? persist(newProject(uid(), now())), [persist])

  const addFiles = useCallback(async (files: File[], opts: { steps?: string[]; select?: boolean } = {}): Promise<TrayFile[]> => {
    setBusy(true); setProblems([]); setStatus('')
    const p = await ensureProject()
    const added: TrayFile[] = []
    const restored = new Set<string>()
    const bad: string[] = []
    const inTray = new Set(tray.map((f) => f.id))
    for (const f of files) {
      if (f.size > LIMITS.maxBytes) { bad.push(`${f.name}: this file is ${(f.size / 1048576).toFixed(0)} MB; the limit is ${LIMITS.maxBytes / 1048576} MB.`); continue }
      const bytes = new Uint8Array(await f.arrayBuffer())
      const r = await intake(f.name, bytes)
      if (!r.ok) { bad.push(`${f.name}: ${r.reason}`); continue }
      // A project that doesn't store files lists them as "drop these in again": the same file takes its old place.
      const back = p.files.find((ref) => !inTray.has(ref.id) && !restored.has(ref.id) && ref.name === f.name && ref.size === bytes.length)
      const tf: TrayFile = back ? { ...back, bytes, info: r.info } : { id: uid(), name: f.name || `file-${stamp()}`, type: r.type, size: bytes.length, bytes, info: r.info, steps: opts.steps ?? [], addedAt: now() }
      if (back) restored.add(back.id)
      added.push(tf)
      track('docstudio_file_loaded', { module: 'tray', type: r.type })
      if (storesData('documents', p)) await saveFile(p.id, tf.id, bytes)
    }
    if (added.length) {
      setTray((t) => [...t, ...added])
      if (opts.select !== false) setSelected(added[0].id)
      await persist({ ...p, files: [...p.files.filter((ref) => !restored.has(ref.id)), ...added.map(toRef)] })
      void requestPersistence()
      setStatus(`Added ${added.length} file${added.length === 1 ? '' : 's'}.`)
    }
    setProblems(bad)
    setBusy(false)
    return added
  }, [ensureProject, persist, tray])

  // Paste screenshots straight from the clipboard (handoff §2.1).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.closest('input, textarea, [contenteditable="true"]'))) return
      const images = [...(e.clipboardData?.items ?? [])].filter((i) => i.kind === 'file' && i.type.startsWith('image/')).map((i) => i.getAsFile()).filter((f): f is File => !!f)
      if (!images.length) return
      e.preventDefault()
      void addFiles(images.map((f, k) => new File([f], `screenshot-${stamp()}${images.length > 1 ? `-${k + 1}` : ''}.${f.type.split('/')[1] === 'jpeg' ? 'jpg' : f.type.split('/')[1] || 'png'}`, { type: f.type })))
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [addFiles])

  const removeFromTray = async (id: string) => {
    const p = projectRef.current
    setTray((t) => t.filter((f) => f.id !== id))
    if (selected === id) setSelected(tray.find((f) => f.id !== id)?.id ?? null)
    if (p) { await deleteFile(p.id, id); await persist({ ...p, files: p.files.filter((f) => f.id !== id) }) }
  }

  const setStore = async (on: boolean) => {
    const p = await ensureProject()
    if (on) for (const f of tray) await saveFile(p.id, f.id, f.bytes)
    else await deleteProjectFiles(p.id)
    await persist({ ...p, storeData: on })
    setStatus(on ? 'Files in this project are now kept in this browser.' : 'Files are no longer kept in this browser. They stay in this tab until you close it.')
  }

  const setSettings = async (s: Partial<DocSettings>) => { const p = await ensureProject(); await persist({ ...p, settings: { ...p.settings, ...s } }) }
  const setRedact = async (s: Partial<RedactSettings>) => { const p = await ensureProject(); await persist({ ...p, redact: { ...DEFAULT_REDACT, ...p.redact, ...s } }) }
  const setRedactLists = async (l: Partial<RedactLists>) => { const p = await ensureProject(); await persist({ ...p, redactLists: { ...EMPTY_LISTS, ...p.redactLists, ...l } }) }
  const [run, setRun] = useState<WorkflowRun | null>(null)
  const [tool, setTool] = useState<PdfTool | undefined>(undefined)
  /** A module's result: added to the tray, and remembered by a running workflow. */
  const onOutput = async (f: File | File[], steps: string[]) => {
    const added = await addFiles(Array.isArray(f) ? f : [f], { steps, select: false })
    if (added.length) setRun((r) => (r ? { ...r, made: [...r.made, ...added.map((a) => a.id)] } : r))
  }
  const openStep = async (wf: Workflow, i: number, fileId: string, made: string[]) => {
    const st = wf.steps[i]
    const def = STEPS[st.step]
    if (st.policy) {
      const pol = [...BUILT_IN, ...(projectRef.current?.policies ?? [])].find((x) => x.name === st.policy)
      if (pol) await applyPolicy(pol)
    }
    setBatch(false)
    setSelected(fileId)
    setTool(def.tool)
    setModule(def.module)
    setRun({ wf, step: i, made, file: fileId, from: made.length })
    track('docstudio_workflow_step', { workflow: wf.builtIn ? wf.id : 'own', step: i + 1, of: wf.steps.length })
  }
  const madeNow = run ? tray.find((f) => f.id === run.made.slice(run.from).at(-1)) ?? null : null
  const nextStep = () => { if (run) void openStep(run.wf, run.step + 1, madeNow?.id ?? run.file, run.made) }
  const stopRun = () => { setRun(null); setTool(undefined); setModule(null) }
  const saveWorkflow = async (w: Workflow) => { const ok = toWorkflow(w); if (!ok) return; const p = await ensureProject(); await persist({ ...p, workflows: [...(p.workflows ?? []).filter((x) => x.id !== ok.id), ok] }) }
  const deleteWorkflow = async (id: string) => { const p = await ensureProject(); await persist({ ...p, workflows: (p.workflows ?? []).filter((x) => x.id !== id) }) }
  const applyPolicy = async (pol: Policy) => { const p = await ensureProject(); await persist({ ...p, redact: pol.settings, redactLists: pol.lists }) }
  const savePolicy = async (pol: Policy) => { const p = await ensureProject(); await persist({ ...p, policies: [...(p.policies ?? []).filter((x) => x.name !== pol.name), pol] }) }
  const deletePolicy = async (name: string) => { const p = await ensureProject(); await persist({ ...p, policies: (p.policies ?? []).filter((x) => x.name !== name) }) }

  const saveAnswers = async (a: AnswerSet) => { const p = await ensureProject(); await persist({ ...p, formAnswers: [...(p.formAnswers ?? []).filter((x) => x.name !== a.name), a] }) }
  const deleteAnswers = async (name: string) => { const p = await ensureProject(); await persist({ ...p, formAnswers: (p.formAnswers ?? []).filter((x) => x.name !== name) }) }

  const saveRecipe = async (r: Recipe) => { const p = await ensureProject(); await persist({ ...p, recipes: [...(p.recipes ?? []).filter((x) => x.name !== r.name), r] }) }
  const deleteRecipe = async (name: string) => { const p = await ensureProject(); await persist({ ...p, recipes: (p.recipes ?? []).filter((x) => x.name !== name) }) }

  const newOne = async () => { await persist(newProject(uid(), now())); setTray([]); setSelected(null) }
  const rename = async () => { const p = projectRef.current; if (!p) return; const name = window.prompt('Project name', p.name)?.trim(); if (name) await persist({ ...p, name }) }
  const removeProject = async () => {
    const p = projectRef.current
    if (!p || !window.confirm(`Delete “${p.name}” and any files it keeps in this browser?`)) return
    await deleteProject(p.id)
    const rest = (projects ?? []).filter((x) => x.id !== p.id)
    setProjects(rest)
    if (rest[0]) await open(rest[0]); else { setProject(null); setTray([]); setSelected(null) }
  }
  const wipe = async () => {
    if (!window.confirm('Clear everything Document Studio keeps in this browser: every project and every stored file?')) return
    await clearAll()
    setProjects([]); setProject(null); setTray([]); setSelected(null); setStatus('Everything Document Studio kept in this browser has been removed.')
  }

  const current = tray.find((f) => f.id === selected) ?? null
  const redactSettings = useMemo(() => ({ ...DEFAULT_REDACT, ...project?.redact }), [project?.redact])
  const redactLists = useMemo(() => ({ ...EMPTY_LISTS, ...project?.redactLists }), [project?.redactLists])
  const redacting = batch || (!!module && !!current && modulesFor(current.type).some((m) => m.id === module))
  const batchable = tray.filter((f) => BATCH_TYPES.has(f.type))
  const missing = useMemo(() => (project?.files ?? []).filter((r) => !tray.some((f) => f.id === r.id)), [project, tray])
  const onScanned = useCallback((pages: number[]) => {
    if (!pages.length || !selected) return
    const note = pages.length === 1 ? `Page ${pages[0]} has no text: probably scanned. Draw boxes by hand to redact it.` : `${pages.length} pages have no text: probably scanned. Draw boxes by hand to redact them.`
    setTray((t) => t.map((f) => (f.id === selected && !f.info.notes.includes(note) ? { ...f, info: { ...f.info, scannedPages: pages.length, notes: [...f.info.notes, note] } } : f)))
  }, [selected])

  const onDrop = (ev: React.DragEvent) => {
    ev.preventDefault(); setDragging(false)
    const files = [...ev.dataTransfer.files]
    if (files.length) void addFiles(files)
  }

  if (!projects) return <div className="ds-app" aria-busy="true"><p className="ds-pad">Loading Document Studio…</p></div>

  return (
    <div className="ds-app" onDragOver={(e) => { e.preventDefault(); setDragging(true) }} onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false) }} onDrop={onDrop}>
      <header className="sd-bar ds-bar">
        <SiteLinks />
        <span className="sd-name">Document Studio</span>
        {projects.length > 0 && (
          <label>
            <span className="sr-only">Project</span>
            <select value={project?.id ?? ''} onChange={(e) => { const p = projects.find((x) => x.id === e.target.value); if (p) void open(p) }}>
              {!project && <option value="">Choose a project</option>}
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        )}
        <button type="button" className="btn ghost sm" onClick={() => void newOne()}>New project</button>
        <span className="sd-spacer" />
        <button type="button" className="btn primary sm" onClick={() => fileInput.current?.click()} disabled={busy}>Add files</button>
        <details className="ds-more">
          <summary className="btn ghost sm">More</summary>
          <div className="ds-menu">
            {project && <button type="button" className="btn ghost sm" onClick={() => void rename()}>Rename project</button>}
            {project && <button type="button" className="btn ghost sm" onClick={() => void removeProject()}>Delete project</button>}
            <Link href="/studio/projects" className="btn ghost sm">All projects</Link>
            <button type="button" className="btn ghost sm" onClick={() => void wipe()}>Clear everything</button>
          </div>
        </details>
        <input ref={fileInput} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { const fs = [...(e.target.files ?? [])]; e.target.value = ''; if (fs.length) void addFiles(fs) }} />
      </header>
      <p className="ds-privacy">Runs in your browser. Your files never leave this device, and there’s no AI.</p>

      {busy && <p className="ds-status" role="status">Reading files…</p>}
      {status && !busy && <p className="ds-status" role="status">{status} <button type="button" className="linkish" onClick={() => setStatus('')}>Dismiss</button></p>}
      {problems.length > 0 && (
        <div className="sd-banner" role="alert">
          <b>{problems.length === 1 ? 'One file wasn’t added:' : `${problems.length} files weren’t added:`}</b>
          <ul>{problems.map((p, i) => <li key={i}>{p}</li>)}</ul>
          <button type="button" className="linkish" onClick={() => setProblems([])}>Dismiss</button>
        </div>
      )}

      <div className={`ds-main${dragging ? ' dragging' : ''}${redacting ? ' ds-main-module' : ''}`}>
        <aside className="ds-side" aria-label="Files and settings" hidden={redacting}>
          <section aria-labelledby="ds-tray-h" className="ds-card">
            <h2 id="ds-tray-h">Files</h2>
            {missing.length > 0 && (
              <p className="ds-missing" role="status">Drop these in again to work on them: {missing.map((f) => f.name).join(', ')}. This project keeps your settings and steps, not your files.</p>
            )}
            {tray.length === 0 ? (
              <div className="ds-drop" onClick={() => fileInput.current?.click()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.current?.click() } }} role="button" tabIndex={0}>
                <b>Drop files here</b>, choose files, or paste a screenshot
              </div>
            ) : (
              <ul className="ds-tray">
                {tray.map((f) => (
                  <li key={f.id} className={f.id === selected ? 'on' : undefined}>
                    <button type="button" className="ds-tray-open" aria-current={f.id === selected ? 'true' : undefined} onClick={() => { setSelected(f.id); if (module && !modulesFor(f.type).some((m) => m.id === module)) setModule(null) }}>
                      <span className="ds-tray-name">{f.name}</span>
                      <span className="ds-tray-meta">{describeFile(f)}</span>
                    </button>
                    {f.steps.length > 0 && <span className="ds-tray-steps">{f.steps.join(' → ')}</span>}
                    <button type="button" className="linkish small" onClick={() => void removeFromTray(f.id)} aria-label={`Remove ${f.name}`}>Remove</button>
                  </li>
                ))}
              </ul>
            )}
            <p className="muted small">PDF, Word, Excel, PowerPoint, CSV, PNG, JPEG, WebP, text and logs, .eml, JSON and Markdown. Up to {LIMITS.maxBytes / 1048576} MB and {LIMITS.maxPages} pages per file.</p>
          </section>

          <section aria-labelledby="ds-settings-h" className="ds-card">
            <h2 id="ds-settings-h">Settings</h2>
            <label className="ds-field">PDF output quality
              <select value={project?.settings.quality ?? 200} onChange={(e) => void setSettings({ quality: Number(e.target.value) as DocSettings['quality'] })}>
                <option value={150}>150 dpi (smaller files)</option>
                <option value={200}>200 dpi (recommended)</option>
                <option value={300}>300 dpi (sharpest, largest)</option>
              </select>
            </label>
            <label className="ds-field">Default page size
              <select value={project?.settings.pageSize ?? 'A4'} onChange={(e) => void setSettings({ pageSize: e.target.value as DocSettings['pageSize'] })}>
                <option value="A4">A4</option>
                <option value="Letter">US Letter</option>
              </select>
            </label>
            <StoreDataSwitch id="ds-store" checked={project ? storesData('documents', project) : false} onChange={(v) => void setStore(v)} />
          </section>
        </aside>

        <div className="ds-work">
          {run && redacting && !batch && <StepBar run={run} made={madeNow} onNext={nextStep} onStop={stopRun} />}
          {batch ? (
            <Batch files={tray} settings={redactSettings} lists={redactLists} dpi={project?.settings.quality ?? 200} onReview={(id) => { setBatch(false); setSelected(id); setModule('redact') }} onOutput={(f, steps) => void addFiles([f], { steps, select: false })} onClose={() => setBatch(false)} />
          ) : redacting && current && module === 'compare' ? (
            <Compare key={current.id} file={current} tray={tray} onAdd={(fs) => void addFiles(fs, { select: false })} onClose={stopRun} />
          ) : redacting && current && module === 'images' ? (
            <Images file={current} tray={tray} pageSize={project?.settings.pageSize ?? 'A4'} onSelectFile={setSelected} onOutput={(f, steps) => void onOutput(f, steps)} onClose={stopRun} />
          ) : redacting && current && module === 'sheet' ? (
            <Sheet key={current.id} file={current} tray={tray} onAdd={(fs) => void addFiles(fs, { select: false })} recipes={project?.recipes ?? []} onSaveRecipe={(r) => void saveRecipe(r)} onDeleteRecipe={(n) => void deleteRecipe(n)} onOutput={(f, steps) => void onOutput(f, steps)} onClose={stopRun} />
          ) : redacting && current && module === 'merge' ? (
            <Merge file={current} tray={tray} onAdd={(fs) => void addFiles(fs, { select: false })} onOutput={(f, steps) => void onOutput(f, steps)} onClose={stopRun} />
          ) : redacting && current && module === 'sign' ? (
            <Sign key={current.id} file={current} sets={project?.formAnswers ?? []} keeps={project ? storesData('documents', project) : false} onSaveSet={(s) => void saveAnswers(s)} onDeleteSet={(n) => void deleteAnswers(n)} onOutput={(f, steps) => void onOutput(f, steps)} onClose={stopRun} />
          ) : redacting && current && module === 'bundle' ? (
            <Bundle key={current.id} file={current} tray={tray} only={!!run} pageSize={project?.settings.pageSize ?? 'A4'} onOutput={(f, steps) => void onOutput(f, steps)} onAdd={(fs) => void addFiles(fs, { select: false })} onClose={stopRun} />
          ) : redacting && current && module === 'pdf' ? (
            <Workbench key={`${current.id}-${tool ?? ''}-${run?.step ?? ''}`} initialTool={tool} file={current} tray={tray} pageSize={project?.settings.pageSize ?? 'A4'} onOutput={(f, steps) => void onOutput(f, steps)} onAdd={(fs) => void addFiles(fs, { select: false })} onClose={stopRun} />
          ) : redacting && current && module === 'clean' ? (
            <Clean key={current.id} file={current} onOutput={(f, steps) => void onOutput(f, steps)} onClose={stopRun} />
          ) : redacting && current ? (
            <Redact key={current.id} file={current} settings={redactSettings} lists={redactLists} onSettings={(s) => void setRedact(s)} onLists={(l) => void setRedactLists(l)} policies={project?.policies ?? []} onUsePolicy={(pol) => void applyPolicy(pol)} onSavePolicy={(pol) => void savePolicy(pol)} onDeletePolicy={(n) => void deletePolicy(n)} dpi={project?.settings.quality ?? 200} onOutput={(f, steps) => void onOutput(f, steps)} onClose={stopRun} />
          ) : <>
          <section aria-labelledby="ds-modules-h" className="ds-modules">
            <h2 id="ds-modules-h" className="sr-only">Modules</h2>
            {MODULES.map((m) => {
              const fits = current ? modulesFor(current.type).some((x) => x.id === m.id) : true
              return (
                <article key={m.id} className={`ds-module${current && fits ? ' suggested' : ''}`}>
                  <h3>{m.name}</h3>
                  <p>{m.summary}</p>
                  <p className="ds-module-foot">
                    {current && !fits ? <span className="muted small">Doesn’t open {TYPE_LABEL[current.type]} files.</span>
                      : m.id === 'redact' ? (current ? <>
                        <button type="button" className="btn primary sm" onClick={() => setModule('redact')}>Redact {current.name.length > 28 ? 'this file' : current.name}</button>
                        {batchable.length > 1 && <button type="button" className="btn ghost sm" onClick={() => setBatch(true)}>Redact {batchable.length} files at once</button>}
                      </> : <span className="muted small">Add a file to start.</span>)
                      : m.id === 'clean' ? (current ? <button type="button" className="btn primary sm" onClick={() => setModule('clean')}>Clean {current.name.length > 28 ? 'this file' : current.name}</button> : <span className="muted small">Add a file to start.</span>)
                      : m.id === 'compare' ? (current ? <button type="button" className="btn primary sm" onClick={() => setModule('compare')}>Compare {current.name.length > 28 ? 'this file' : current.name} with another version</button> : <span className="muted small">Add two versions to start.</span>)
                      : m.id === 'images' ? (current ? <button type="button" className="btn primary sm" onClick={() => setModule('images')}>Annotate or tidy pictures</button> : <span className="muted small">Add or paste a screenshot to start.</span>)
                      : m.id === 'sheet' ? (current ? <button type="button" className="btn primary sm" onClick={() => setModule('sheet')}>Open {current.name.length > 28 ? 'this spreadsheet' : current.name}</button> : <span className="muted small">Add a CSV or Excel file to start.</span>)
                      : m.id === 'merge' ? (current ? <button type="button" className="btn primary sm" onClick={() => setModule('merge')}>Start a mail merge</button> : <span className="muted small">Add a spreadsheet, and a Word template if you have one.</span>)
                      : m.id === 'sign' ? (current ? <button type="button" className="btn primary sm" onClick={() => setModule('sign')}>Fill or sign {current.name.length > 28 ? 'this PDF' : current.name}</button> : <span className="muted small">Add a PDF to start.</span>)
                      : m.id === 'bundle' ? (current ? <button type="button" className="btn primary sm" onClick={() => setModule('bundle')}>Start a bundle</button> : <span className="muted small">Add documents to start.</span>)
                      : m.id === 'pdf' ? (current ? <button type="button" className="btn primary sm" onClick={() => setModule('pdf')}>{current.type === 'pdf' ? `Open ${current.name.length > 28 ? 'this PDF' : current.name}` : 'Make a PDF from pictures'}</button> : <span className="muted small">Add a PDF or pictures to start.</span>)
                      : <span className="muted small">Coming in a later update.</span>}
                  </p>
                </article>
              )
            })}
          </section>

          <WorkflowsPanel current={current} saved={project?.workflows ?? []} onStart={(w) => current && void openStep(w, 0, current.id, [])} onSave={(w) => void saveWorkflow(w)} onDelete={(id) => void deleteWorkflow(id)} />

          {current ? (
            <section aria-labelledby="ds-view-h" className="ds-card ds-view">
              <div className="ds-view-head">
                <h2 id="ds-view-h">{current.name}</h2>
                <span className="muted small">{describeFile(current)}</span>
              </div>
              {current.info.notes.length > 0 && <ul className="ds-notes">{current.info.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
              <Viewer key={current.id} file={current} onScanned={current.type === 'pdf' ? onScanned : undefined} />
            </section>
          ) : (
            <section className="ds-card ds-welcome" aria-labelledby="ds-welcome-h">
              <h2 id="ds-welcome-h">Redact and clean documents without uploading them</h2>
              <p>Drop in a PDF, Word or Excel file, a CSV, a log, an email or a screenshot. Document Studio reads it in this browser tab: nothing is sent anywhere, and there’s no AI and nothing to download.</p>
              <div className="ds-drop" onClick={() => fileInput.current?.click()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.current?.click() } }} role="button" tabIndex={0}>
                <b>Drop files here</b> or choose files
              </div>
              <p className="muted small">You can also paste a screenshot (Ctrl+V or ⌘V) anywhere on this page.</p>
            </section>
          )}
          </>}
        </div>
      </div>
    </div>
  )
}
