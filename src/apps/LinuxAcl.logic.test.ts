import { describe, expect, it } from 'vitest'
import { check, commands, decode, explainGetfacl, preview, type Entry, type Opts } from './LinuxAcl.logic'

const p = (s: string) => ({ r: s.includes('r'), w: s.includes('w'), x: s.includes('x'), X: s.includes('X') })
const o: Opts = { path: '/srv/projects', recursive: true, action: 'modify', withDefaults: true, dirs: true }
const entries: Entry[] = [
  { kind: 'user', name: 'alice', perm: p('rwX'), isDefault: false },
  { kind: 'group', name: 'auditors', perm: p('rX'), isDefault: false },
]

describe('Linux ACL builder', () => {
  it('builds setfacl with matching defaults', () => {
    const c = commands(entries, o)
    expect(c).toContain('setfacl -R -m u:alice:rwX,g:auditors:r-X /srv/projects')
    expect(c).toContain('setfacl -R -d -m u:alice:rwX,g:auditors:r-X /srv/projects')
  })
  it('removes entries without permissions', () => {
    expect(commands(entries, { ...o, action: 'remove' })).toContain('setfacl -R -x u:alice,g:auditors /srv/projects')
  })
  it('previews getfacl with the recalculated mask and effective rights', () => {
    const pv = preview(entries, { owner: 'root', group: 'staff', mode: '750' }, o)
    expect(pv).toContain('user:alice:rwx')
    expect(pv).toContain('group:auditors:r-x')
    expect(pv).toContain('mask::rwx')
    expect(pv).toContain('default:user:alice:rwx')
    const limited = preview([...entries, { kind: 'mask', name: '', perm: p('r'), isDefault: false }], { owner: 'root', group: 'staff', mode: '750' }, o)
    expect(limited).toContain('user:alice:rwx\t#effective:r--')
  })
  it('quotes paths with spaces and validates', () => {
    expect(commands(entries, { ...o, path: '/srv/My Files' })).toContain("'/srv/My Files'")
    expect(check([{ kind: 'user', name: 'bad name', perm: p('r'), isDefault: false }], o).map((i) => i.msg).join()).toMatch(/isn’t a valid user/)
    expect(check(entries, { ...o, action: 'set' })[0].msg).toMatch(/--set replaces/)
  })
  it('explains getfacl output', () => {
    const e = explainGetfacl('# file: srv/projects\nuser:alice:rwx\t#effective:r-x\nmask::r-x\ndefault:group:auditors:r-x\nother::---')
    expect(e[1].meaning).toBe('User alice: read, write, execute (enter, for folders), but the mask limits it to read, execute (enter, for folders)')
    expect(e[3].meaning).toMatch(/^Inherited by new items: group auditors/)
    expect(e[4].meaning).toBe('Everyone else: no access')
  })
})

describe('checked against setfacl 2.3', () => {
  const o = { path: '/srv/x', recursive: false, action: 'modify' as const, withDefaults: false, dirs: false }
  const base = { owner: 'root', group: 'root', mode: '750' }
  const lines = (e: string, p = {}, b = {}) => preview(decode(e), { ...base, ...b }, { ...o, ...p }).split('\n').slice(3)
  it('gives capital X where someone can already execute', () => {
    expect(lines('user:amy:rX')).toEqual(['user::rwx', 'user:amy:r-x', 'group::r-x', 'mask::r-x', 'other::---'])
    expect(lines('user:amy:rX', {}, { mode: '640' })).toContain('user:amy:r--')
  })
  it('copies the changed owner, group and other entries into a first default ACL', () => {
    expect(lines('owning-group::rwx,user:amy:r:d', { dirs: true })).toEqual(['user::rwx', 'group::rwx', 'other::---', 'default:user::rwx', 'default:user:amy:r--', 'default:group::rwx', 'default:mask::rwx', 'default:other::---'])
  })
  it('shows what a mask leaves the owning group, and no mask without named entries', () => {
    expect(lines('mask::r')).toContain('group::r-x\t#effective:r--')
    expect(lines('other::r:d', { dirs: true }).some((l) => l.includes('mask'))).toBe(false)
  })
  it('refuses to remove entries that always exist, and restores with full paths', () => {
    expect(check(decode('owner::'), { ...o, action: 'remove' }).some((x) => x.level === 'error')).toBe(true)
    expect(commands(decode('user:amy:r'), o)).toContain('getfacl -R -p /srv/x')
    expect(explainGetfacl('# flags: -s-')[0].meaning).toBe('Special bits: setgid (new items get this group)')
  })
})
