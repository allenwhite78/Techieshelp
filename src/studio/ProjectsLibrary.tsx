'use client'

import SiteLinks from '@/studio/platform/SiteLinks'
import Link from '../components/Link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import NewProjectPicker, { type EnabledNotations } from './NewProjectPicker'
import { copyProject, NOTATION_LABELS, parseProjectFile, projectFileName, type StudioProject } from './model'
import { deleteProject, getProject, isPersistent, listProjects, saveProject, saveSnapshot, setBackupMeta, type ProjectSummary } from './store'
import { listAllProjects, type LibraryEntry } from './platform/library'
import '@/itcal/ui/lister'
import '@/cost/ui/lister'
import '@/docstudio/ui/lister'
import { STUDIOS, projectStudios, type StudioId } from './platform/studios'
import { NOT_PERSISTED_NOTE, persistState, requestPersistence, type PersistState } from './platform/safeguards'

/**
 * /studio/projects: the project library in this browser (D2). Diagram Studio's projects come with their full
 * actions; projects from other studios (registered in platform/library) are listed alongside with a type filter,
 * which only appears once there's more than one type (premium studios handoff §0.7).
 */
const STUDIO_NAME = Object.fromEntries(STUDIOS.map((s) => [s.id, s.name])) as Record<StudioId, string>

export default function ProjectsLibrary({ enabled }: { enabled: EnabledNotations }) {
  const [list, setList] = useState<ProjectSummary[] | null>(null)
  const [memoryOnly, setMemoryOnly] = useState(false)
  const [persist, setPersist] = useState<PersistState>('unsupported')
  const [picker, setPicker] = useState(false)
  const [msg, setMsg] = useState('')
  const [others, setOthers] = useState<LibraryEntry[]>([])
  const [type, setType] = useState<StudioId | 'all'>('all')
  const file = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const refresh = () => { void listProjects().then(setList); void listAllProjects().then(setOthers) }

  useEffect(() => { void isPersistent().then((p) => setMemoryOnly(!p)); void persistState().then(setPersist); refresh() }, [])
  const go = (id: string) => router.push(`/studio?project=${encodeURIComponent(id)}`)
  const create = async (p: StudioProject) => { void requestPersistence(); await saveProject(p); await saveSnapshot(p, 'Created'); go(p.id) }

  const types: StudioId[] = [...new Set<StudioId>([...(list && list.length ? ['diagram' as const] : []), ...others.map((o) => o.studio)])]

  return (
    <div className="sd-library">
      <header className="sd-bar">
        <SiteLinks />
        <span className="sd-name">Diagram Studio · Projects</span>
        <span className="sd-spacer" />
        <button type="button" className="btn primary sm" onClick={() => setPicker(true)}>New diagram</button>
        <button type="button" className="btn ghost sm" onClick={() => file.current?.click()}>Import project file</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          const r = parseProjectFile(await f.text())
          if (r.error || !r.project) { setMsg(r.error ?? 'Couldn’t read that file.'); return }
          void requestPersistence().then(setPersist)
          await saveProject(r.project); await saveSnapshot(r.project, 'Imported')
          setMsg(`Imported “${r.project.name}”.`); refresh()
        }} />
        <Link href="/" className="btn ghost sm sd-back">Back to Techies Help</Link>
      </header>
      <main className="sd-lib-main">
        <h1>Your projects</h1>
        <p className="muted">Projects are kept in this browser only. Nothing is uploaded. Download a project file to back it up or move it to another device.</p>
        {memoryOnly && <p className="sd-banner" role="alert">This browser isn’t letting us save projects, so they only last until you close this tab.</p>}
        {!memoryOnly && persist === 'not-persisted' && list !== null && list.length > 0 && <p className="sd-banner" role="status">{NOT_PERSISTED_NOTE}</p>}
        {msg && <p role="status">{msg}</p>}
        {types.length > 1 && (
          <p className="sd-type-filter">
            <label htmlFor="sd-type">Show </label>
            <select id="sd-type" value={type} onChange={(e) => setType(e.target.value as StudioId | 'all')}>
              <option value="all">All studios</option>
              {types.filter((t) => projectStudios().some((p) => p.id === t)).map((t) => <option key={t} value={t}>{STUDIO_NAME[t]}</option>)}
            </select>
          </p>
        )}
        {list === null ? <p>Loading…</p> : list.length === 0 && others.length === 0 ? (
          <div className="sd-empty"><p>No projects yet.</p><button type="button" className="btn primary" onClick={() => setPicker(true)}>Start your first diagram</button></div>
        ) : (
          <table className="sd-table">
            <thead><tr><th scope="col">Name</th>{others.length > 0 && <th scope="col">Studio</th>}<th scope="col">Notation</th><th scope="col">Elements</th><th scope="col">Last edited</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {(type === 'all' || type === 'diagram') && list.map((p) => (
                <tr key={p.id}>
                  <td><a href={`/studio?project=${encodeURIComponent(p.id)}`}>{p.name}</a></td>
                  {others.length > 0 && <td>{STUDIO_NAME.diagram}</td>}
                  <td>{NOTATION_LABELS[p.notation]}</td>
                  <td>{p.elements} in {p.views} view{p.views === 1 ? '' : 's'}</td>
                  <td>{new Date(p.updatedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td className="sd-actions">
                    <a className="btn ghost sm" href={`/studio?project=${encodeURIComponent(p.id)}`} target="_blank" rel="noopener">Open in new tab ↗</a>
                    <button type="button" className="btn ghost sm" onClick={async () => { const full = await getProject(p.id); if (full) { const c = copyProject(full); await saveProject(c); refresh() } }}>Duplicate</button>
                    <button type="button" className="btn ghost sm" onClick={async () => { const full = await getProject(p.id); const name = full && prompt('Rename project', full.name); if (full && name) { await saveProject({ ...full, name: name.slice(0, 200), updatedAt: new Date().toISOString() }); refresh() } }}>Rename</button>
                    <button type="button" className="btn ghost sm" onClick={async () => { const full = await getProject(p.id); if (full) { const url = URL.createObjectURL(new Blob([JSON.stringify(full, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = projectFileName(full); a.click(); setTimeout(() => URL.revokeObjectURL(url), 1500); void setBackupMeta(full.id, { lastBackupAt: new Date().toISOString() }) } }}>Download</button>
                    <button type="button" className="btn ghost sm danger" onClick={async () => { if (confirm(`Delete “${p.name}” and its history from this browser? This can’t be undone.`)) { await deleteProject(p.id); refresh() } }}>Delete</button>
                  </td>
                </tr>
              ))}
              {others.filter((o) => type === 'all' || o.studio === type).map((o) => (
                <tr key={`${o.studio}:${o.id}`}>
                  <td><a href={o.href}>{o.name}</a></td>
                  <td>{STUDIO_NAME[o.studio]}</td>
                  <td colSpan={2}>{o.detail}</td>
                  <td>{new Date(o.updatedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td className="sd-actions"><a className="btn ghost sm" href={o.href}>Open</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
      {picker && <NewProjectPicker enabled={enabled} onCreate={(p) => void create(p)} onClose={() => setPicker(false)} />}
    </div>
  )
}
