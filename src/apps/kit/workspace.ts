/**
 * Save and share for builder tools (smart home handoff §1.9 and §2.8), shared by every tool that uses it:
 * - Named projects are kept in this browser only.
 * - A workspace file (.json) holds everything, for backup or moving to another browser.
 * - A share link puts the workspace in the URL fragment (#<hash>=…), which browsers never send to a server.
 *   Before it goes into a link, credentials and home coordinates are taken out, and the reader is told what was.
 */

/** What makes one tool's workspaces its own: the file's kind, the link's fragment key and the names used. */
export type WorkspaceSpec = {
  /** Written into workspace files and checked on open, e.g. "techieshelp-home-assistant-workspace". */
  kind: string
  /** The fragment key for share links: #<hash>=… Lower case letters only. */
  hash: string
  /** The tool's name, for messages ("That isn’t a … workspace file"). */
  toolName: string
  /** File name ending: <name>.<fileTag>-workspace.json */
  fileTag: string
}

export const WORKSPACE_VERSION = 1
/** Workspace files and share links bigger than this are refused (a sensible ceiling for one person's YAML). */
export const MAX_WORKSPACE_BYTES = 512 * 1024
/** Longer links break in some chat apps and email clients, so we offer the file instead. */
export const MAX_SHARE_LENGTH = 16000
/** How many named projects one browser keeps. */
export const MAX_PROJECTS = 50

export type Workspace<S> = { name: string; savedAt: string; state: S }
export type WorkspaceFile<S> = { kind: string; version: number; name: string; savedAt: string; state: S }

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const cleanName = (s: unknown, fallback = 'Untitled project') => (typeof s === 'string' && s.trim() ? s.trim().replace(/[\u0000-\u001f]/g, '').slice(0, 80) : fallback)

export function workspaceFile<S>(spec: WorkspaceSpec, name: string, state: S, now = new Date()): string {
  const f: WorkspaceFile<S> = { kind: spec.kind, version: WORKSPACE_VERSION, name: cleanName(name), savedAt: now.toISOString(), state }
  return `${JSON.stringify(f, null, 2)}\n`
}

export type ParseResult<S> = { ok: true; ws: Workspace<S> } | { ok: false; error: string }

/** Reads a workspace file. Only the tool's own state keys are kept; anything else in the file is ignored. */
export function parseWorkspaceFile<S extends Record<string, unknown>>(spec: WorkspaceSpec, text: string, keys: readonly (keyof S)[]): ParseResult<S> {
  if (new Blob([text]).size > MAX_WORKSPACE_BYTES) return { ok: false, error: 'That file is too big to be a workspace from this tool (over 512 KB).' }
  let raw: unknown
  try { raw = JSON.parse(text) } catch { return { ok: false, error: 'That file isn’t valid JSON.' } }
  if (!isObj(raw) || raw.kind !== spec.kind) return { ok: false, error: `That isn’t a ${spec.toolName} workspace file.` }
  if (typeof raw.version !== 'number' || raw.version > WORKSPACE_VERSION) return { ok: false, error: 'That workspace was saved by a newer version of this tool. Reload the page and try again.' }
  if (!isObj(raw.state)) return { ok: false, error: 'That workspace file has no saved state.' }
  const state = pick<S>(raw.state, keys)
  return { ok: true, ws: { name: cleanName(raw.name), savedAt: typeof raw.savedAt === 'string' ? raw.savedAt : '', state } }
}

function pick<S>(o: Record<string, unknown>, keys: readonly (keyof S)[]): S {
  const out: Record<string, unknown> = {}
  for (const k of keys) if (isObj(o[k as string])) out[k as string] = o[k as string]
  return out as S
}

// ---------- Share links ----------

const b64url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64url = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))

const SECRET_KEY = /pass(word)?|token|api[_-]?key|secret|authori[sz]ation|bearer|client_secret|cookie|credential|^pin$/i
const CRED_URL = /(\w+:\/\/)[^/@\s:]+:[^/@\s]+@/g

/** What scrub() took out: credential values, and zones whose coordinates were removed. */
export type Scrubbed = { credentials: number; coordinates: number }

/**
 * Takes credentials and home coordinates out of a workspace before it goes into a link:
 * header lines and fields named like a password, token, cookie or setup code (pin), user:password@ in URLs, and
 * latitude/longitude, including inside settings kept as JSON text.
 */
export function scrub<S>(state: S): { state: S; removed: Scrubbed } {
  const removed: Scrubbed = { credentials: 0, coordinates: 0 }
  const walk = (o: unknown, key = ''): unknown => {
    if (typeof o === 'string') {
      if (!o) return o
      // Settings kept as JSON text (a Homebridge block's settings): scrub inside it too.
      if (/^\s*[{[]/.test(o) && !SECRET_KEY.test(key)) {
        try {
          const inner = JSON.parse(o) as unknown
          if (inner && typeof inner === 'object') return JSON.stringify(walk(inner), null, 2)
        } catch { /* not JSON: treat as text */ }
      }
      if (key === 'latitude' || key === 'longitude') { if (key === 'latitude') removed.coordinates++; return '' }
      if (SECRET_KEY.test(key)) { removed.credentials++; return '' }
      let out = o
      if (CRED_URL.test(out)) { removed.credentials++; out = out.replace(CRED_URL, '$1') }
      CRED_URL.lastIndex = 0
      // Header-style lines: "Authorization: Bearer …" keeps the name and drops the value.
      if (key === 'headers') {
        out = out.split('\n').map((l) => {
          const i = l.indexOf(':')
          if (i > 0 && SECRET_KEY.test(l.slice(0, i))) { removed.credentials++; return `${l.slice(0, i)}: ` }
          return l
        }).join('\n')
      }
      return out
    }
    if (Array.isArray(o)) return o.map((x) => walk(x, key))
    if (isObj(o)) return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, walk(v, k)]))
    return o
  }
  return { state: walk(state) as S, removed }
}

export function scrubNote(r: Scrubbed): string {
  const parts: string[] = []
  if (r.credentials) parts.push(`${r.credentials} password, token or credential value${r.credentials === 1 ? '' : 's'}`)
  if (r.coordinates) parts.push(`${r.coordinates} zone location${r.coordinates === 1 ? '' : 's'}`)
  return parts.length ? `Left out of the link: ${parts.join(' and ')}. Whoever opens it fills those in themselves.` : ''
}

export type ShareLink = { ok: true; hash: string; note: string } | { ok: false; error: string }

/** #<hash>=… for the current workspace, or why it can't be a link. */
export function shareHash<S>(spec: WorkspaceSpec, name: string, state: S): ShareLink {
  const { state: safe, removed } = scrub(state)
  const hash = `#${spec.hash}=${b64url(JSON.stringify({ n: cleanName(name, ''), s: safe }))}`
  if (hash.length > MAX_SHARE_LENGTH) return { ok: false, error: 'This workspace is too big for a link. Download the workspace file and send that instead.' }
  return { ok: true, hash, note: scrubNote(removed) }
}

/** Reads #<hash>=… (or returns null for any other fragment, such as a plain #anchor). */
export function readShareHash<S extends Record<string, unknown>>(spec: WorkspaceSpec, hash: string, keys: readonly (keyof S)[]): Workspace<S> | null {
  const m = new RegExp(`^#${spec.hash}=([A-Za-z0-9_-]{1,20000})$`).exec(hash)
  if (!m) return null
  try {
    const raw = JSON.parse(unb64url(m[1]!)) as unknown
    if (!isObj(raw) || !isObj(raw.s)) return null
    return { name: cleanName(raw.n, 'Shared project'), savedAt: '', state: pick<S>(raw.s, keys) }
  } catch {
    return null
  }
}

// ---------- Named projects in this browser ----------

export type ProjectList<S> = Workspace<S>[]

export function parseProjects<S extends Record<string, unknown>>(raw: string | null, keys: readonly (keyof S)[]): ProjectList<S> {
  if (!raw) return []
  try {
    const list = JSON.parse(raw) as unknown
    if (!Array.isArray(list)) return []
    return list.filter(isObj).filter((p) => isObj(p.state)).slice(0, MAX_PROJECTS).map((p) => ({ name: cleanName(p.name), savedAt: typeof p.savedAt === 'string' ? p.savedAt : '', state: pick<S>(p.state as Record<string, unknown>, keys) }))
  } catch {
    return []
  }
}

/** Saves under a name, replacing a project with the same name (case-insensitive). Newest first. */
export function upsertProject<S>(list: ProjectList<S>, name: string, state: S, now = new Date()): ProjectList<S> {
  const n = cleanName(name)
  const rest = list.filter((p) => p.name.toLowerCase() !== n.toLowerCase())
  return [{ name: n, savedAt: now.toISOString(), state }, ...rest].slice(0, MAX_PROJECTS)
}

export const removeProject = <S>(list: ProjectList<S>, name: string): ProjectList<S> => list.filter((p) => p.name !== name)

export const fileNameFor = (spec: WorkspaceSpec, name: string) => `${cleanName(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled-project'}.${spec.fileTag}-workspace.json`
