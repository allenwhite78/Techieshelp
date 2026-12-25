/**
 * POSIX ACLs: build setfacl commands, preview the resulting getfacl output with effective rights,
 * and explain pasted getfacl output.
 */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['POSIX ACLs (setfacl, getfacl)']
export const SOURCES: Source[] = [
  { label: 'acl(5)', url: 'https://man7.org/linux/man-pages/man5/acl.5.html' },
  { label: 'setfacl(1)', url: 'https://man7.org/linux/man-pages/man1/setfacl.1.html' },
  { label: 'getfacl(1)', url: 'https://man7.org/linux/man-pages/man1/getfacl.1.html' },
]

export type Perm = { r: boolean; w: boolean; x: boolean; X?: boolean }
export type Entry = { kind: 'user' | 'group' | 'mask' | 'other' | 'owner' | 'owning-group'; name: string; perm: Perm; isDefault: boolean }
export type Opts = { path: string; recursive: boolean; action: 'modify' | 'remove' | 'set'; withDefaults: boolean; dirs: boolean }

export const KINDS: Entry['kind'][] = ['user', 'group', 'mask', 'other', 'owner', 'owning-group']

/** Entries are stored compactly in the URL as kind:name:perm[:d]. */
export const decode = (s: string): Entry[] => s.split(',').filter(Boolean).map((x) => {
  const [kind, name = '', perm = '', d] = x.split(':')
  return { kind: (KINDS.includes(kind as Entry['kind']) ? kind : 'user') as Entry['kind'], name, perm: { r: perm.includes('r'), w: perm.includes('w'), x: perm.includes('x'), X: perm.includes('X') }, isDefault: d === 'd' }
})

const NAME = /^[a-z_][a-z0-9_.-]*\$?$/i
export const permStr = (p: Perm) => `${p.r ? 'r' : '-'}${p.w ? 'w' : '-'}${p.X ? 'X' : p.x ? 'x' : '-'}`
const and = (a: string, b: string) => [0, 1, 2].map((i) => (a[i] !== '-' && b[i] !== '-' ? a[i] : '-')).join('')

const tag = (e: Entry) => (e.kind === 'owner' ? 'u:' : e.kind === 'owning-group' ? 'g:' : e.kind === 'user' ? `u:${e.name}` : e.kind === 'group' ? `g:${e.name}` : e.kind === 'mask' ? 'm:' : 'o:')

/** The default entries to set: those marked default, plus copies of the named access entries when asked. */
const defaultEntries = (list: Entry[], o: Opts): Entry[] => {
  const defaults = list.filter((e) => e.isDefault)
  if (!o.withDefaults || !o.dirs) return defaults
  return [...defaults, ...list.filter((a) => !a.isDefault && (a.kind === 'user' || a.kind === 'group') && !defaults.some((d) => d.kind === a.kind && d.name === a.name)).map((a) => ({ ...a, isDefault: true }))]
}

export type Issue = { level: 'error' | 'warn'; msg: string }

export function check(entries: Entry[], o: Opts): Issue[] {
  const out: Issue[] = []
  if (!o.path.trim()) out.push({ level: 'error', msg: 'Enter the file or folder path.' })
  if (/\s/.test(o.path.trim()) && !/^["'].*["']$/.test(o.path.trim())) out.push({ level: 'warn', msg: 'The path has spaces: it is quoted in the commands.' })
  for (const e of entries) {
    if ((e.kind === 'user' || e.kind === 'group') && !NAME.test(e.name)) out.push({ level: 'error', msg: `“${e.name || '(empty)'}” isn’t a valid ${e.kind} name.` })
    if (e.isDefault && !o.dirs) out.push({ level: 'warn', msg: 'Default ACLs only apply to directories; they are ignored on files.' })
    if (e.perm.X && !o.recursive) out.push({ level: 'warn', msg: 'Capital X (execute only on folders) is most useful with -R.' })
  }
  if (o.action === 'set' && !['owner', 'owning-group', 'other'].every((k) => entries.some((e) => e.kind === k && !e.isDefault))) out.push({ level: 'error', msg: '--set replaces the whole ACL, so it must include the owner (u::), owning group (g::) and other (o::) entries.' })
  if (o.action === 'remove' && !entries.some((e) => e.kind === 'user' || e.kind === 'group')) out.push({ level: 'error', msg: 'Choose the named users or groups to remove. The owner, owning group and other entries always exist; to clear everything else, use setfacl -b.' })
  if (entries.some((e) => (e.kind === 'user' || e.kind === 'group') && e.perm.w) && !o.dirs) out.push({ level: 'warn', msg: 'Write on a file lets them change it but not delete or rename it; that needs write on the folder.' })
  return out
}

const q = (p: string) => (/^[\w./~-]+$/.test(p) ? p : `'${p.replace(/'/g, `'\\''`)}'`)

export function commands(entries: Entry[], o: Opts): string {
  const path = q(o.path.trim() || '/path')
  const R = o.recursive ? ' -R' : ''
  const named = entries.filter((e) => o.action !== 'remove' || e.kind === 'user' || e.kind === 'group')
  const access = named.filter((e) => !e.isDefault)
  const defaults = named.filter((e) => e.isDefault)
  const spec = (list: Entry[], withPerm: boolean) => list.map((e) => `${tag(e)}${withPerm ? `:${permStr(e.perm)}` : ''}`).join(',')
  const L: string[] = []
  if (o.action === 'remove') {
    if (access.length) L.push(`setfacl${R} -x ${spec(access, false)} ${path}`)
    if (defaults.length) L.push(`setfacl${R} -d -x ${spec(defaults, false)} ${path}`)
  } else {
    const flag = o.action === 'set' ? '--set' : '-m'
    if (access.length) L.push(`setfacl${R} ${flag} ${spec(access, true)} ${path}`)
    const defs = defaultEntries(named, o)
    if (defs.length) L.push(`setfacl${R} -d -m ${spec(defs, true)} ${path}       # inherited by new files and folders`)
  }
  L.push('', `getfacl ${path}              # check the result`,
    '', '# Useful extras',
    `setfacl${R} -b ${path}            # remove all ACL entries`,
    `setfacl${R} -k ${path}            # remove only the default ACL`,
    `getfacl -R -p ${path} > acl-backup.txt            # back up (-p keeps the full path, so it restores from any folder)`,
    'setfacl --restore=acl-backup.txt            # restore',
    'cp -a / rsync -aAX / tar --acls   # copy tools that keep ACLs')
  return L.join('\n')
}

type Row = { kind: Entry['kind']; name: string; perm: string }
type Acl = Row[]
const ORDER: Entry['kind'][] = ['owner', 'user', 'owning-group', 'group', 'mask', 'other']
const union = (list: string[]) => list.reduce((a, b) => [0, 1, 2].map((i) => (a[i] !== '-' ? a[i] : b[i])).join(''), '---')

/** Applies entries the way setfacl does: capital X only counts on a folder or where someone can already execute. */
function apply(acl: Acl, entries: Entry[], dir: boolean): Acl {
  const out = acl.map((r) => ({ ...r }))
  for (const e of entries) {
    const name = e.kind === 'user' || e.kind === 'group' ? e.name : ''
    const x = e.perm.x || (!!e.perm.X && (dir || out.some((r) => r.perm[2] === 'x')))
    const perm = permStr({ ...e.perm, X: false, x })
    const have = out.find((r) => r.kind === e.kind && r.name === name)
    if (have) have.perm = perm
    else out.push({ kind: e.kind, name, perm })
  }
  // Without an explicit mask, setfacl sets it to everything the named entries and owning group have.
  if (!entries.some((e) => e.kind === 'mask') && out.some((r) => r.kind === 'user' || r.kind === 'group' || r.kind === 'mask')) {
    const perm = union(out.filter((r) => r.kind === 'user' || r.kind === 'group' || r.kind === 'owning-group').map((r) => r.perm))
    const mask = out.find((r) => r.kind === 'mask')
    if (mask) mask.perm = perm
    else out.push({ kind: 'mask', name: '', perm })
  }
  return out
}

function show(acl: Acl, prefix = ''): string[] {
  const mask = acl.find((r) => r.kind === 'mask')?.perm
  const word = { owner: 'user', user: 'user', 'owning-group': 'group', group: 'group', mask: 'mask', other: 'other' } as const
  return ORDER.flatMap((k) => acl.filter((r) => r.kind === k)).map((r) => {
    const masked = mask && (r.kind === 'user' || r.kind === 'group' || r.kind === 'owning-group') ? and(r.perm, mask) : r.perm
    return `${prefix}${word[r.kind]}:${r.name}:${r.perm}${masked !== r.perm ? `\t#effective:${masked}` : ''}`
  })
}

/** What getfacl would show after the commands above, on an item with no ACL yet. Checked against setfacl 2.3. */
export function preview(entries: Entry[], base: { owner: string; group: string; mode: string }, o: Opts): string {
  const m = /^0?([0-7])([0-7])([0-7])$/.exec(base.mode)
  const oct = (d: string) => { const n = Number(d); return `${n & 4 ? 'r' : '-'}${n & 2 ? 'w' : '-'}${n & 1 ? 'x' : '-'}` }
  const [uo, go, oo] = m ? [oct(m[1]), oct(m[2]), oct(m[3])] : ['rwx', 'r-x', 'r-x']
  const start: Acl = [{ kind: 'owner', name: '', perm: uo }, { kind: 'owning-group', name: '', perm: go }, { kind: 'other', name: '', perm: oo }]
  const list = o.action === 'remove' ? [] : entries
  const access = list.filter((e) => !e.isDefault)
  const now = access.length ? apply(o.action === 'set' ? [] : start, access, o.dirs) : start
  const L = [`# file: ${o.path.replace(/^\//, '') || 'path'}`, `# owner: ${base.owner || 'root'}`, `# group: ${base.group || 'root'}`, ...show(now)]
  const defs = o.dirs ? defaultEntries(list, o) : []
  // A folder's first default ACL copies the owner, owning group and other entries from its access ACL.
  if (defs.length) L.push(...show(apply(now.filter((r) => r.kind === 'owner' || r.kind === 'owning-group' || r.kind === 'other'), defs, true), 'default:'))
  return L.join('\n')
}

/** Explain each line of pasted getfacl output. */
export function explainGetfacl(text: string): { line: string; meaning: string }[] {
  const out: { line: string; meaning: string }[] = []
  const words = (p: string) => {
    const r = [p[0] === 'r' && 'read', p[1] === 'w' && 'write', p[2] === 'x' && 'execute (enter, for folders)'].filter(Boolean)
    return r.length ? r.join(', ') : 'no access'
  }
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    let m: RegExpExecArray | null
    if ((m = /^# file: (.*)$/.exec(line))) out.push({ line, meaning: `ACL for ${m[1]}` })
    else if ((m = /^# owner: (.*)$/.exec(line))) out.push({ line, meaning: `Owned by user ${m[1]}` })
    else if ((m = /^# group: (.*)$/.exec(line))) out.push({ line, meaning: `Owning group ${m[1]}` })
    else if ((m = /^# flags: (.*)$/.exec(line))) out.push({ line, meaning: `Special bits: ${[m[1][0] === 's' && 'setuid', m[1][1] === 's' && 'setgid (new items get this group)', m[1][2] === 't' && 'sticky (only owners can delete their files)'].filter(Boolean).join(', ') || 'none'}` })
    else if ((m = /^(default:)?(user|group|mask|other):([^:]*):([rwx-]{3})(?:\s+#effective:([rwx-]{3}))?$/.exec(line))) {
      const [, def, kind, name, p, eff] = m
      const who = kind === 'user' ? (name ? `User ${name}` : 'The owner') : kind === 'group' ? (name ? `Group ${name}` : 'The owning group') : kind === 'mask' ? 'Mask (the most any named user or group can get)' : 'Everyone else'
      let meaning = `${who}: ${words(p)}`
      if (eff) meaning += `, but the mask limits it to ${words(eff)}`
      if (def) meaning = `Inherited by new items: ${meaning.charAt(0).toLowerCase()}${meaning.slice(1)}`
      out.push({ line, meaning })
    } else out.push({ line, meaning: 'Not recognised' })
  }
  return out
}
