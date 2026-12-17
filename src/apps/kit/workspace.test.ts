import { describe, expect, it } from 'vitest'
import { MAX_PROJECTS, fileNameFor, parseProjects, parseWorkspaceFile, readShareHash, removeProject, scrub, shareHash, upsertProject, workspaceFile } from './workspace'

const SPEC = { kind: 'techieshelp-home-assistant-workspace', hash: 'ha', toolName: 'Home Assistant YAML Generator', fileTag: 'ha' }
type S = { a?: { alias: string }; config?: { blocks: Record<string, unknown>[] } }
const KEYS = ['a', 'config'] as const
const state: S = {
  a: { alias: 'Hall light' },
  config: {
    blocks: [
      { kind: 'rest', resource: 'https://ops:hunter2@nas.contoso.example/api', headers: 'Authorization: Bearer abc123\nAccept: application/json' },
      { kind: 'zone', name: 'Home', latitude: '51.5', longitude: '-0.12' },
      { kind: 'mqtt_sensor', password: 's3cret', stateTopic: 'home/hall/temp' },
    ],
  },
}

describe('workspace file', () => {
  it('round-trips and keeps only the tool’s keys', () => {
    const text = workspaceFile(SPEC, 'Holiday home', { ...state, evil: { x: 1 } } as S, new Date('2026-12-16T12:00:00Z'))
    const r = parseWorkspaceFile<S>(SPEC, text, KEYS)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.ws.name).toBe('Holiday home')
    expect(r.ws.state).toEqual(state)
    expect('evil' in r.ws.state).toBe(false)
  })
  it('refuses other files with a plain reason', () => {
    expect(parseWorkspaceFile<S>(SPEC, 'not json', KEYS)).toMatchObject({ ok: false, error: expect.stringMatching(/valid JSON/) })
    expect(parseWorkspaceFile<S>(SPEC, '{"kind":"other"}', KEYS)).toMatchObject({ ok: false, error: expect.stringMatching(/isn’t a Home Assistant/) })
    expect(parseWorkspaceFile<S>(SPEC, JSON.stringify({ kind: 'techieshelp-home-assistant-workspace', version: 99, state: {} }), KEYS)).toMatchObject({ ok: false, error: expect.stringMatching(/newer version/) })
    expect(parseWorkspaceFile<S>(SPEC, 'x'.repeat(600 * 1024), KEYS)).toMatchObject({ ok: false, error: expect.stringMatching(/too big/) })
  })
  it('makes a safe file name', () => {
    expect(fileNameFor(SPEC, 'Holiday home / 2027!')).toBe('holiday-home-2027.ha-workspace.json')
    expect(fileNameFor(SPEC, '')).toBe('untitled-project.ha-workspace.json')
  })
})

describe('share link', () => {
  it('scrubs inside settings kept as JSON text (Homebridge blocks), and setup codes', () => {
    const hb = { hb: { bridge: { pin: '204-51-937', username: '0E:4A:2B:9C:11:7D' }, blocks: [{ json: JSON.stringify({ refreshToken: 'abc', cookie: 'SIDCC=x', host: '192.168.1.5', accounts: [{ password: 'p' }] }) }] } }
    const { state: safe, removed } = scrub(hb)
    const t = JSON.stringify(safe)
    expect(t).not.toMatch(/abc|SIDCC|"p"|204-51-937/)
    expect(t).toContain('192.168.1.5')
    expect(t).toContain('0E:4A:2B:9C:11:7D')
    expect(removed.credentials).toBe(4)
  })

  it('leaves out credentials and zone coordinates, and says so', () => {
    const { state: safe, removed } = scrub(state)
    const json = JSON.stringify(safe)
    expect(json).not.toMatch(/hunter2|abc123|s3cret|51\.5|-0\.12/)
    expect(json).toContain('https://nas.contoso.example/api')
    expect(json).toContain('Accept: application/json')
    expect(removed).toEqual({ credentials: 3, coordinates: 1 })
    const r = shareHash(SPEC, 'Holiday home', state)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.note).toMatch(/3 password, token or credential values and 1 zone location/)
  })
  it('round-trips through the fragment', () => {
    const r = shareHash(SPEC, 'Hall', { a: { alias: 'Hall light' } })
    if (!r.ok) throw new Error(r.error)
    expect(readShareHash<S>(SPEC, r.hash, KEYS)).toEqual({ name: 'Hall', savedAt: '', state: { a: { alias: 'Hall light' } } })
  })
  it('ignores other fragments and bad data', () => {
    expect(readShareHash<S>(SPEC, '#triggers', KEYS)).toBeNull()
    expect(readShareHash<S>({ ...SPEC, hash: 'hb' }, (shareHash(SPEC, 'x', {}) as { hash: string }).hash, KEYS)).toBeNull()
    expect(readShareHash<S>(SPEC, '#ha=!!!', KEYS)).toBeNull()
    expect(readShareHash<S>(SPEC, `#ha=${btoa('[1,2]')}`, KEYS)).toBeNull()
  })
  it('refuses a workspace too big for a link', () => {
    const big = { a: { alias: 'x'.repeat(20000) } }
    expect(shareHash(SPEC, 'Big', big)).toMatchObject({ ok: false })
  })
})

describe('projects in this browser', () => {
  it('saves newest first, replaces by name and deletes', () => {
    let l = upsertProject<S>([], 'One', { a: { alias: '1' } })
    l = upsertProject(l, 'Two', { a: { alias: '2' } })
    l = upsertProject(l, 'one', { a: { alias: '1b' } })
    expect(l.map((p) => p.name)).toEqual(['one', 'Two'])
    expect(removeProject(l, 'Two').map((p) => p.name)).toEqual(['one'])
  })
  it('caps the list and survives bad storage', () => {
    let l: ReturnType<typeof parseProjects<S>> = []
    for (let i = 0; i < MAX_PROJECTS + 5; i++) l = upsertProject(l, `P${i}`, {})
    expect(l).toHaveLength(MAX_PROJECTS)
    expect(parseProjects<S>('{oops', KEYS)).toEqual([])
    expect(parseProjects<S>(JSON.stringify([{ name: 'ok', state: { a: { alias: 'x' } } }, 'junk', { name: 'nostate' }]), KEYS)).toHaveLength(1)
  })
})
