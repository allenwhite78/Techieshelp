'use client'
import { useEffect, useRef, useState } from 'react'
import { track } from '@/lib/track'
import { downloadText } from './download'
import { fileNameFor, parseProjects, parseWorkspaceFile, readShareHash, removeProject, shareHash, upsertProject, workspaceFile, type ProjectList, type Workspace, type WorkspaceSpec } from './workspace'

/** Named projects, kept in this browser only: th:<tool>:projects (registered as th:<tool or guide> in storageRegistry.ts). */
function load<S extends Record<string, unknown>>(tool: string, keys: readonly (keyof S)[]): ProjectList<S> {
  try { return parseProjects<S>(window.localStorage.getItem(`th:${tool}:projects`), keys) } catch { return [] }
}
function store<S>(tool: string, list: ProjectList<S>) {
  try { window.localStorage.setItem(`th:${tool}:projects`, JSON.stringify(list)) } catch { /* storage unavailable */ }
}
async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true } catch { return false }
}

/**
 * Save, open, export and share the whole workspace (every tab). `state` and `onOpen` are the tool's own;
 * `keys` lists the state keys a file or link may set, so nothing else is read in. `tool` is the tool's slug
 * (storage key and analytics); `spec` names its files and links; `secretsNote` says what the file may hold.
 */
export function ProjectsPanel<S extends Record<string, unknown>>({ tool, spec, state, onOpen, keys, secretsNote }: { tool: string; spec: WorkspaceSpec; state: S; onOpen: (s: S) => void; keys: readonly (keyof S)[]; secretsNote: string }) {
  const [list, setList] = useState<ProjectList<S>>([])
  const [name, setName] = useState('')
  const [msg, setMsg] = useState<{ level: 'ok' | 'warn'; text: string } | null>(null)
  const [shared, setShared] = useState<Workspace<S> | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setList(load<S>(tool, keys)) // eslint-disable-line react-hooks/set-state-in-effect -- read once from browser storage
    const ws = readShareHash<S>(spec, window.location.hash, keys)
    if (ws) setShared(ws)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once on mount

  const say = (level: 'ok' | 'warn', text: string) => setMsg({ level, text })
  const save = (n = name) => {
    const next = upsertProject(list, n || 'Untitled project', state)
    setList(next); store(tool, next); setName(next[0]!.name)
    say('ok', `Saved “${next[0]!.name}” in this browser.`)
    track('app_use', { app: tool, action: 'project_save' })
  }
  const open = (ws: Workspace<S>, how: string) => {
    onOpen(ws.state); setName(ws.name)
    say('ok', `Opened “${ws.name}”.`)
    track('app_use', { app: tool, action: how })
  }
  const openShared = () => {
    if (!shared) return
    // Keep what was on screen, in case the link replaced something the reader wanted.
    const backup = upsertProject(list, 'Before opening a shared link', state)
    setList(backup); store(tool, backup)
    open(shared, 'project_open_link')
    setShared(null)
    window.history.replaceState(window.history.state, '', window.location.pathname)
  }
  const del = (n: string) => {
    const next = removeProject(list, n)
    setList(next); store(tool, next)
    say('ok', `Deleted “${n}”.`)
  }
  const exportFile = () => {
    downloadText(fileNameFor(spec, name || 'project'), workspaceFile(spec, name || `${spec.toolName} project`, state), 'application/json')
    track('app_use', { app: tool, action: 'project_export' })
  }
  const importFile = async (f: File | undefined) => {
    if (!f) return
    const r = parseWorkspaceFile<S>(spec, await f.text(), keys)
    if (!r.ok) return say('warn', r.error)
    open(r.ws, 'project_import')
  }
  const link = async () => {
    const r = shareHash(spec, name, state)
    if (!r.ok) return say('warn', r.error)
    const url = `${window.location.origin}${window.location.pathname}${r.hash}`
    if (await copy(url)) {
      say('ok', `Link copied. Everything is in the link itself; nothing is stored on our server.${r.note ? ` ${r.note}` : ''}`)
      track('app_use', { app: tool, action: 'share_link' })
    } else say('warn', 'Couldn’t copy to the clipboard. Download the workspace file instead.')
  }

  return (
    <>
      {shared && (
        <div className="callout info ws-shared" role="status">
          <strong>Shared project</strong>
          <p>Someone shared “{shared.name}” with you. Opening it replaces what’s on every tab; what you have now is saved first as “Before opening a shared link”.</p>
          <p><button type="button" className="btn sm" onClick={openShared}>Open the shared project</button> <button type="button" className="btn ghost sm" onClick={() => setShared(null)}>Not now</button></p>
        </div>
      )}
      <details className="ws-projects">
        <summary>Projects: save, open and share{name ? ` (${name})` : ''}</summary>
        <p className="muted small">A project is everything on every tab. Projects are kept only in this browser; download the workspace file to back one up or move it to another computer.</p>
        <div className="tool-grid">
          <label>Project name <input value={name} maxLength={80} placeholder="Holiday home" onChange={(e) => setName(e.target.value)} /></label>
        </div>
        <p className="ws-actions">
          <button type="button" className="btn sm" onClick={() => save()}>Save in this browser</button>
          <button type="button" className="btn ghost sm" onClick={exportFile}>Download workspace file (.json)</button>
          <button type="button" className="btn ghost sm" onClick={() => fileRef.current?.click()}>Open a workspace file…</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = '' }} />
          <button type="button" className="btn ghost sm" onClick={() => void link()}>🔗 Copy share link</button>
        </p>
        <p className="muted small">{secretsNote}</p>
        {msg && <p className={`ws-msg ${msg.level}`} role="status">{msg.text}</p>}
        {list.length > 0 && (
          <table className="ws-table">
            <caption className="sr-only">Projects saved in this browser</caption>
            <thead><tr><th scope="col">Saved project</th><th scope="col">Saved</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.name}>
                  <td>{p.name}</td>
                  <td className="muted small">{p.savedAt ? new Date(p.savedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : ''}</td>
                  <td className="ws-acts">
                    <button type="button" className="btn ghost sm" onClick={() => open(p, 'project_open')} aria-label={`Open ${p.name}`}>Open</button>
                    <button type="button" className="btn ghost sm" onClick={() => del(p.name)} aria-label={`Delete ${p.name}`}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </details>
    </>
  )
}
