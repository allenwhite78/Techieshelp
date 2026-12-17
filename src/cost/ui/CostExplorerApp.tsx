'use client'
/**
 * Cloud Cost Explorer (C1): projects, importing bills, the reconciliation line, and this month against last.
 * Bills are read by the SQL engine in this tab; nothing is uploaded. The cockpit, waterfall and other views
 * arrive in C2 on top of the same `costs` table.
 */
import SiteLinks from '@/studio/platform/SiteLinks'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from '@/components/Link'
import { track } from '@/lib/track'
import { requestPersistence } from '@/studio/platform/safeguards'
import StoreDataSwitch from '@/studio/platform/StoreDataSwitch'
import { storesData } from '@/studio/platform/storeData'
import { loadEngine, type LoadProgress } from '@/engines/sql/browser'
import type { SqlEngine } from '@/engines/sql/engine'
import { lit } from '@/engines/sql/engine'
import { combineAzure, ensureCostsTable, importFile, removeFile } from '../import/import'
import { FORMAT_LABEL } from '../model'
import { compare, periodTotals, type PeriodTotal } from '../months'
import { currentAndPrevious, fileId, gaps, newProject, projectPeriods, replacedBy, touch, type CostProject, type ProjectFile } from '../project'
import { sampleCsv } from '../sample'
import { bytes as fmtBytes, money, monthName, percent } from './format'
import { clearAll, deleteFile, deleteProject, deleteProjectFiles, listProjects, loadFile, saveFile, saveProject } from './store'
import Analysis, { TABS, type Tab } from './Analysis'
import './cost.css'

const SAMPLE_NAME = 'contoso-sample-focus.csv'

export default function CostExplorerApp() {
  const [projects, setProjects] = useState<CostProject[] | null>(null)
  const [project, setProject] = useState<CostProject | null>(null)
  const [loaded, setLoaded] = useState<Set<string>>(new Set())
  const [totals, setTotals] = useState<PeriodTotal[]>([])
  const [engineState, setEngineState] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle')
  const [progress, setProgress] = useState<LoadProgress | null>(null)
  const [busy, setBusy] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [tab, setTab] = useState<Tab>('overview')
  const [version, setVersion] = useState(0)
  const engineRef = useRef<SqlEngine | null>(null)
  const [engineObj, setEngineObj] = useState<SqlEngine | null>(null)
  /** Bills read in this tab, so turning on "Store data" can keep the ones already open. Never leaves the tab. */
  const openBytes = useRef(new Map<string, Uint8Array>())
  const fileInput = useRef<HTMLInputElement>(null)

  const engine = useCallback(async () => {
    if (engineRef.current) return engineRef.current
    setEngineState('loading')
    try {
      const e = await loadEngine(setProgress)
      await ensureCostsTable(e)
      engineRef.current = e
      setEngineObj(e)
      setEngineState('ready')
      return e
    } catch {
      setEngineState('failed')
      throw new Error('The analysis engine couldn’t start in this browser. Try a recent version of Chrome, Edge, Firefox or Safari.')
    }
  }, [])

  const refresh = useCallback(async (p: CostProject | null) => {
    const e = engineRef.current
    setTotals(e && p ? await periodTotals(e, p.settings) : [])
    setVersion((v) => v + 1)
  }, [])

  /** Load a project's bills into a fresh table: stored files and the sample come back by themselves. */
  const open = useCallback(async (p: CostProject) => {
    setProject(p)
    setError('')
    const back = new Set<string>()
    const e = engineRef.current
    if (e) { await e.exec('DELETE FROM costs'); await e.exec('DROP TABLE IF EXISTS costs_set_aside') }
    const keep = storesData('cloud-costs', p)
    const toLoad: { f: ProjectFile; bytes: Uint8Array }[] = []
    for (const f of p.files) {
      if (f.sample) toLoad.push({ f, bytes: new TextEncoder().encode(sampleCsv(new Date(f.importedAt))) })
      else if (keep) { const b = await loadFile(p.id, f.id); if (b) toLoad.push({ f, bytes: b }) }
      else { const b = openBytes.current.get(`${p.id}/${f.id}`); if (b) toLoad.push({ f, bytes: b }) }
    }
    if (toLoad.length) {
      setBusy('Reading your bills…')
      try {
        const eng = await engine()
        for (const { f, bytes } of toLoad) {
          const r = await importFile(eng, f.id, bytes, azureOpt(f))
          if (r.ok) back.add(f.id)
        }
        await combineAzure(eng)
      } catch (x) { setError((x as Error).message) } finally { setBusy('') }
    }
    setLoaded(back)
    await refresh(p)
  }, [engine, refresh])

  /** The landing page's one-click sample (`#sample`): set after each render, so the mount effect calls the current one. */
  const sampleRef = useRef<() => Promise<void>>(async () => {})
  useEffect(() => { sampleRef.current = trySample })

  useEffect(() => {
    void (async () => {
      const list = await listProjects()
      setProjects(list)
      if (window.location.hash === '#sample') {
        window.history.replaceState(null, '', window.location.pathname + window.location.search)
        // Reuse a sample project already in this browser rather than adding another each visit.
        const existing = list.find((p) => p.files.length > 0 && p.files.every((f) => f.sample))
        if (existing) await open(existing)
        else await sampleRef.current()
        return
      }
      const want = new URLSearchParams(window.location.search).get('project')
      const first = list.find((p) => p.id === want) ?? list[0]
      if (first) await open(first)
    })()
  }, [open])

  const persist = useCallback(async (p: CostProject) => {
    const next = touch(p)
    await saveProject(next)
    setProject(next)
    setProjects((l) => [next, ...(l ?? []).filter((x) => x.id !== next.id)])
    return next
  }, [])

  const missing = useMemo(() => (project ? project.files.filter((f) => !loaded.has(f.id)) : []), [project, loaded])

  type Incoming = File | { name: string; size: number; bytes: Uint8Array; sample?: boolean }
  async function addFiles(list: Incoming[], base?: CostProject) {
    setError(''); setStatus('')
    let p = base ?? project ?? newProject('My cloud costs')
    const before = projectPeriods(p)
    try {
      const e = await engine()
      void requestPersistence()
      for (const item of list) {
        const name = item.name
        const data = item instanceof File ? new Uint8Array(await item.arrayBuffer()) : item.bytes
        const sample = !(item instanceof File) && !!item.sample
        setBusy(`Reading ${name}…`)
        // A file dropped in again for a project that doesn't keep bills: put it back under its old id.
        const again = p.files.find((f) => !loaded.has(f.id) && f.name === name && f.size === data.byteLength)
        const id = again?.id ?? fileId(p.files)
        const r = await importFile(e, id, data)
        if (!r.ok) { setError(`${name}: ${r.error}`); continue }
        const accounts = (await e.query<{ a: string }>(`SELECT DISTINCT BillingAccountId a FROM costs WHERE x_SourceFile = ${lit(id)} AND BillingAccountId IS NOT NULL`)).map((x) => x.a)
        const meta: ProjectFile = { id, name, size: data.byteLength, format: r.format, version: r.version, periods: r.periods, accounts, importedAt: new Date().toISOString(), reconciliation: r.reconciliation, sample: sample || undefined }
        let files = p.files.filter((f) => f.id !== id)
        if (!again) {
          const replaced = replacedBy(files, meta)
          for (const old of replaced) { await removeFile(e, old.id); await deleteFile(p.id, old.id); openBytes.current.delete(`${p.id}/${old.id}`) }
          files = files.filter((f) => !replaced.includes(f))
          if (replaced.length) setStatus(`${name} replaces the earlier copy of ${replaced.map((x) => x.name).join(', ')} (a newer export of the same month).`)
        }
        p = { ...p, files: [...files, meta] }
        if (!sample) openBytes.current.set(`${p.id}/${id}`, data)
        if (storesData('cloud-costs', p) && !sample) await saveFile(p.id, id, data)
        setLoaded((s) => new Set(s).add(id))
        track('cost_file_imported', { format: r.format })
      }
      await combineAzure(e)
      p = await persist(p)
      const after = projectPeriods(p)
      if (before.length && after.at(-1)! > before.at(-1)!) track('cost_new_month_imported', {})
    } catch (x) {
      setError((x as Error).message)
    } finally {
      setBusy('')
      await refresh(p)
    }
  }

  async function trySample() {
    const csv = sampleCsv(new Date())
    const p = await persist(newProject('Contoso sample (fictional)'))
    setProject(p); setLoaded(new Set())
    if (engineRef.current) await engineRef.current.exec('DELETE FROM costs')
    setProjects(await listProjects())
    const bytes = new TextEncoder().encode(csv)
    track('cost_sample_opened', {})
    await addFiles([{ name: SAMPLE_NAME, size: bytes.byteLength, bytes, sample: true }], p)
  }

  const [answered, setAnswered] = useState<Record<string, boolean>>({})
  function answer(f: ProjectFile, matched: boolean) {
    track('cost_bill_matched', { format: f.format, matched: matched ? 'yes' : 'no' })
    setAnswered((a) => ({ ...a, [f.id]: true }))
  }

  async function removeOne(f: ProjectFile) {
    if (!project || !window.confirm(`Remove ${f.name} from this project?`)) return
    const e = engineRef.current
    if (e) { await removeFile(e, f.id); await combineAzure(e) }
    await deleteFile(project.id, f.id)
    openBytes.current.delete(`${project.id}/${f.id}`)
    const p = await persist({ ...project, files: project.files.filter((x) => x.id !== f.id) })
    await refresh(p)
  }

  async function newOne() {
    const name = window.prompt('Name the project (for example, the company or team)', 'My cloud costs')
    if (name === null) return
    const p = await persist(newProject(name))
    if (engineRef.current) await engineRef.current.exec('DELETE FROM costs')
    setLoaded(new Set()); setTotals([])
    setProject(p)
  }

  async function rename() {
    if (!project) return
    const name = window.prompt('Rename the project', project.name)
    if (name?.trim()) await persist({ ...project, name: name.trim() })
  }

  async function removeProject() {
    if (!project || !window.confirm(`Delete “${project.name}” and anything stored with it in this browser?`)) return
    await deleteProject(project.id)
    const rest = (projects ?? []).filter((p) => p.id !== project.id)
    setProjects(rest)
    if (rest[0]) await open(rest[0]); else { setProject(null); setTotals([]); setLoaded(new Set()); if (engineRef.current) await engineRef.current.exec('DELETE FROM costs') }
  }

  async function wipe() {
    if (!window.confirm('Delete every Cloud Cost Explorer project and stored bill in this browser? This can’t be undone.')) return
    await clearAll()
    openBytes.current.clear()
    if (engineRef.current) await engineRef.current.exec('DELETE FROM costs')
    setProjects([]); setProject(null); setTotals([]); setLoaded(new Set())
    setStatus('All Cloud Cost Explorer data in this browser is deleted.')
  }

  async function setStore(next: boolean) {
    if (!project) return
    if (!next) await deleteProjectFiles(project.id)
    else for (const f of project.files) { const b = openBytes.current.get(`${project.id}/${f.id}`); if (b) await saveFile(project.id, f.id, b) }
    await persist({ ...project, storeData: next })
    setStatus(next ? 'This project’s bills are now kept in this browser (never uploaded), so they’re here next time.' : 'Stored bills for this project are deleted from this browser. Your settings are kept; drop the bills in again next time.')
  }

  async function setSetting<K extends keyof CostProject['settings']>(k: K, v: CostProject['settings'][K]) {
    if (!project) return
    const p = await persist({ ...project, settings: { ...project.settings, [k]: v } })
    await refresh(p)
  }

  const periods = useMemo(() => [...new Set(totals.map((t) => t.period))].sort(), [totals])
  const { current, previous } = currentAndPrevious(periods)
  const basis = project?.settings.costBasis ?? 'effective'
  const holes = project ? gaps(projectPeriods(project)) : []

  function onDrop(ev: React.DragEvent) {
    ev.preventDefault(); setDragging(false)
    const files = [...ev.dataTransfer.files]
    if (files.length) void addFiles(files)
  }

  if (!projects) return <div className="ce-app" aria-busy="true"><p className="ce-pad">Loading Cloud Cost Explorer…</p></div>

  return (
    <div className="ce-app" onDragOver={(e) => { e.preventDefault(); setDragging(true) }} onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false) }} onDrop={onDrop}>
      <header className="sd-bar ce-bar">
        <SiteLinks />
        <span className="sd-name">Cloud Cost Explorer <span className="ce-beta">Beta</span></span>
        {projects.length > 0 && (
          <label>
            <span className="sr-only">Project</span>
            <select value={project?.id ?? ''} onChange={(e) => { const p = projects.find((x) => x.id === e.target.value); if (p) void open(p) }}>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        )}
        <button type="button" className="btn ghost sm" onClick={() => void newOne()}>New project</button>
        <span className="sd-spacer" />
        <button type="button" className="btn primary sm" onClick={() => fileInput.current?.click()} disabled={!!busy}>Add bills</button>
        <details className="ce-more">
          <summary className="btn ghost sm">More</summary>
          <div className="ce-menu">
            {project && <button type="button" className="btn ghost sm" onClick={() => void rename()}>Rename project</button>}
            {project && <button type="button" className="btn ghost sm" onClick={() => void removeProject()}>Delete project</button>}
            <Link href="/studio/projects" className="btn ghost sm">All projects</Link>
            <button type="button" className="btn ghost sm" onClick={() => void wipe()}>Clear all data</button>
          </div>
        </details>
        <input ref={fileInput} type="file" multiple accept=".csv,.gz,.parquet,.json,.jsonl,text/csv,application/gzip,application/json" hidden onChange={(e) => { const fs = [...(e.target.files ?? [])]; e.target.value = ''; if (fs.length) void addFiles(fs) }} />
      </header>
      <p className="ce-privacy">Your bills are read by this browser tab and never uploaded. Totals are checked against each file to the penny.</p>

      {engineState === 'loading' && (
        <div className="ce-progress" role="status">
          Starting the analysis engine (first time only, about 8 MB)…
          <progress max={progress?.total || 1} value={progress?.loaded ?? 0} />
        </div>
      )}
      {busy && <p className="ce-status" role="status">{busy}</p>}
      {status && <p className="ce-status" role="status">{status} <button type="button" className="linkish" onClick={() => setStatus('')}>Dismiss</button></p>}
      {error && <p className="sd-banner" role="alert">{error} <button type="button" className="linkish" onClick={() => setError('')}>Dismiss</button></p>}

      <div className={`ce-main${dragging ? ' dragging' : ''}`}>
        {(!project || project.files.length === 0) && (
          <section className="ce-welcome" aria-labelledby="ce-welcome-h">
            <h2 id="ce-welcome-h">{project ? `Add bills to “${project.name}”` : 'See what your cloud bill is made of'}</h2>
            <p>Drop in a cost export, or several months of them. Supported: <b>FOCUS</b> exports (any version, from AWS, Azure, Google Cloud, Oracle or others), <b>AWS Cost and Usage Report 2.0</b>, <b>Azure cost details</b> (actual or amortized), Google Cloud’s <b>BigQuery billing export</b> (exported as JSON or Parquet), and <b>OCI cost reports</b>. CSV, CSV.gz, JSON or Parquet.</p>
            <div className="ce-drop" onClick={() => fileInput.current?.click()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.current?.click() } }} role="button" tabIndex={0}>
              <b>Drop bill files here</b> or choose files
            </div>
            <p><button type="button" className="btn ghost sm" onClick={() => void trySample()} disabled={!!busy}>Try it with sample data</button> <span className="muted small">Six months of a fictional company on AWS and Azure.</span></p>
          </section>
        )}

        {project && project.files.length > 0 && (
          <>
            {missing.length > 0 && (
              <section className="sd-banner ce-missing" role="status">
                <b>Drop these files in again to continue:</b> {missing.map((f) => f.name).join(', ')}. This project keeps your settings but not your bills (you can change that below).
              </section>
            )}

            <nav className="ce-tabs" role="tablist" aria-label="Views">
              {TABS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.label}</button>)}
            </nav>
            {engineObj && totals.length > 0 && tab !== 'bills' && (
              <Analysis onTab={setTab} engine={engineObj} project={project} totals={totals} version={version} tab={tab} onProject={(np) => void persist(np)} undatedRows={project.files.reduce((a, f) => a + (loaded.has(f.id) ? f.reconciliation.undatedRows : 0), 0)} />
            )}
            {tab === 'overview' && <section className="ce-card" aria-labelledby="ce-months-h">
              <div className="ce-card-head">
                <h2 id="ce-months-h">Month by month</h2>
                <div className="ce-controls" role="group" aria-label="What to count">
                  <label>Cost <select value={basis} onChange={(e) => void setSetting('costBasis', e.target.value as 'billed' | 'effective')}><option value="effective">Amortized (effective)</option><option value="billed">Invoiced (billed)</option></select></label>
                  <label><input type="checkbox" checked={project.settings.includeCredits} onChange={(e) => void setSetting('includeCredits', e.target.checked)} /> Credits</label>
                  <label><input type="checkbox" checked={project.settings.includeRefunds} onChange={(e) => void setSetting('includeRefunds', e.target.checked)} /> Refunds</label>
                  <label><input type="checkbox" checked={project.settings.includeTax} onChange={(e) => void setSetting('includeTax', e.target.checked)} /> Tax</label>
                </div>
              </div>
              {current && (
                <p className="ce-headline">
                  {monthName(current)}: <b>{totals.filter((t) => t.period === current).map((t) => money(t[basis], t.currency)).join(' + ')}</b>
                  {previous && totals.filter((t) => t.period === current).map((t) => {
                    const prev = totals.find((x) => x.period === previous && x.currency === t.currency)
                    const c = compare(t[basis], prev?.[basis])
                    return c.change ? <span key={t.currency} className={`ce-change ${c.change.startsWith('-') ? 'down' : 'up'}`}> {c.change.startsWith('-') ? '▼' : '▲'} {money(c.change.replace('-', ''), t.currency)} ({percent(c.percent)}) compared with {monthName(previous)}</span> : null
                  })}
                </p>
              )}
              {holes.length > 0 && <p className="muted small">Missing months: {holes.map(monthName).join(', ')}. Add them for a fair comparison.</p>}
              <div className="ce-table-wrap" tabIndex={0} role="region" aria-label="Totals by month">
                <table className="ce-table">
                  <thead><tr><th scope="col">Month</th><th scope="col">Currency</th><th scope="col" className="num">Invoiced (billed)</th><th scope="col" className="num">Amortized (effective)</th><th scope="col" className="num">Change ({basis === 'billed' ? 'billed' : 'amortized'})</th></tr></thead>
                  <tbody>
                    {[...totals].reverse().map((t) => {
                      const i = periods.indexOf(t.period)
                      const prev = i > 0 ? totals.find((x) => x.period === periods[i - 1] && x.currency === t.currency) : undefined
                      const c = compare(t[basis], prev?.[basis])
                      return (
                        <tr key={`${t.period}-${t.currency}`}>
                          <th scope="row">{monthName(t.period)}</th>
                          <td>{t.currency}</td>
                          <td className="num">{money(t.billed, t.currency)}</td>
                          <td className="num">{money(t.effective, t.currency)}</td>
                          <td className="num">{c.change ? `${c.change.startsWith('-') ? '−' : '+'}${money(c.change.replace('-', ''), t.currency)} (${percent(c.percent)})` : '–'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <p className="muted small">Next month, drop in the new bill and every view updates, compared with this month.</p>
            </section>}

            {tab === 'bills' && <section className="ce-card" aria-labelledby="ce-files-h">
              <div className="ce-card-head">
                <h2 id="ce-files-h">Bills in this project</h2>
                <button type="button" className="btn ghost sm" onClick={() => fileInput.current?.click()} disabled={!!busy}>Add next month’s bill</button>
              </div>
              <ul className="ce-files">
                {project.files.map((f) => {
                  const r = f.reconciliation
                  return (
                    <li key={f.id} className={loaded.has(f.id) ? '' : 'missing'}>
                      <div className="ce-file-head">
                        <b>{f.name}</b>
                        <span className="muted small">{FORMAT_LABEL[f.format]}{f.version ? ` ${f.version}` : ''} · {f.periods.map(monthName).join(', ') || 'no dates'} · {fmtBytes(f.size)}{f.sample ? ' · fictional sample' : ''}</span>
                        {!f.sample && <button type="button" className="linkish" onClick={() => void removeOne(f)}>Remove</button>}
                      </div>
                      <p className="ce-recon">
                        Total in this file: <b>{money(r.fileTotal, r.currency, { exact: true })}</b>. Imported: <b>{money(r.importedTotal, r.currency, { exact: true })}</b> <span className="ce-ok" aria-label="matches">✓</span>
                        {' '}{r.rows.toLocaleString('en-GB')} rows.
                        {r.undatedRows > 0 && <> {r.undatedRows.toLocaleString('en-GB')} without a readable date, worth {money(r.undatedValue, r.currency)}: in totals, not in daily charts.</>}
                        {r.unreadableCostRows > 0 && <> {r.unreadableCostRows.toLocaleString('en-GB')} with a cost we couldn’t read.</>}
                        {!loaded.has(f.id) && <> <b>Not open now.</b></>}
                      </p>
                      {r.notes.map((n) => <p key={n} className="muted small">{n}</p>)}
                      {!f.sample && (
                        // The Beta check (premium studios handoff, amendment C): only the format and yes or no are sent, never a figure.
                        <p className="ce-beta-check small">
                          {answered[f.id] ? <span className="muted">Thanks: that helps us take the Beta label off.</span> : <>
                            <span>Does the total match your invoice for {f.periods.length === 1 ? 'that month' : 'those months'}?</span>{' '}
                            <button type="button" className="linkish" onClick={() => answer(f, true)}>Yes</button>{' · '}
                            <button type="button" className="linkish" onClick={() => answer(f, false)}>No</button>
                          </>}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ul>
              {!project.files.every((f) => f.sample) && <StoreDataSwitch id="ce-store" checked={storesData('cloud-costs', project)} onChange={(v) => void setStore(v)} />}
            </section>}
          </>
        )}
      </div>
      <footer className="ce-foot muted small">Beta: totals are checked against every file, but we haven’t yet seen a real bill of every kind. Under each of your bills you can tell us whether its total matched your invoice; only the format and your answer are sent, never a figure.</footer>
    </div>
  )
}

/** Re-imports keep the dataset the file was first read as. */
const azureOpt = (f: ProjectFile) => (f.format === 'azure-actual' ? { azureDataset: 'actual' as const } : f.format === 'azure-amortized' ? { azureDataset: 'amortized' as const } : {})
