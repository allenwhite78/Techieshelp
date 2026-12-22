/** chmod / umask conversions. A mode is a 12-bit number: special (suid, sgid, sticky) + user/group/other rwx. */

import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['GNU coreutils chmod']
export const SOURCES: Source[] = [
  { label: 'chmod(1), GNU coreutils', url: 'https://man7.org/linux/man-pages/man1/chmod.1.html' },
  { label: 'Directories and the setgid bit, GNU coreutils', url: 'https://www.gnu.org/software/coreutils/manual/html_node/Directory-Setuid-and-Setgid.html' },
]

export const SUID = 0o4000, SGID = 0o2000, STICKY = 0o1000

export function toOctal(mode: number): string {
  const m = mode & 0o7777
  return (m >> 9 ? (m >> 9).toString(8) : '') + (m & 0o777).toString(8).padStart(3, '0')
}

/** rwxr-xr-x, with s/S, t/T for special bits (as `ls -l` shows them). */
export function toSymbolic(mode: number): string {
  const bit = (b: number, c: string) => (mode & b ? c : '-')
  const x = (exec: number, special: number, on: string, off: string) => (mode & special ? (mode & exec ? on : off) : mode & exec ? 'x' : '-')
  return [
    bit(0o400, 'r'), bit(0o200, 'w'), x(0o100, SUID, 's', 'S'),
    bit(0o40, 'r'), bit(0o20, 'w'), x(0o10, SGID, 's', 'S'),
    bit(0o4, 'r'), bit(0o2, 'w'), x(0o1, STICKY, 't', 'T'),
  ].join('')
}

/** chmod's symbolic form, e.g. u=rwx,g=rx,o=rx (with +s / +t where set). */
export function toChmodSymbolic(mode: number): string {
  const part = (who: string, shift: number, special: number, sc: string) => {
    const r = (mode >> shift) & 4 ? 'r' : '', w = (mode >> shift) & 2 ? 'w' : '', x = (mode >> shift) & 1 ? 'x' : ''
    return `${who}=${r}${w}${x}${mode & special ? sc : ''}`
  }
  return [part('u', 6, SUID, 's'), part('g', 3, SGID, 's'), part('o', 0, STICKY, 't')].join(',')
}

/** Parse 755, 0755, 4755, rwxr-xr-x, -rwsr-xr-x or drwxrwxrwt. Returns null if it isn't a mode. */
export function parseMode(input: string): number | null {
  const s = input.trim().replace(/^([-dlbcps][rwxsStT-]{9})[+.@]$/, '$1') // ls adds +, . or @ for ACLs and SELinux
  if (/^0?[0-7]{3,4}$/.test(s)) return parseInt(s, 8) & 0o7777
  const sym = s.length === 10 ? s.slice(1) : s
  if (!/^[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(sym)) return null
  let m = 0
  const set = (i: number, b: number) => { if (sym[i] !== '-') m |= b }
  set(0, 0o400); set(1, 0o200); set(3, 0o40); set(4, 0o20); set(6, 0o4); set(7, 0o2)
  if (sym[2] === 'x' || sym[2] === 's') m |= 0o100
  if (sym[5] === 'x' || sym[5] === 's') m |= 0o10
  if (sym[8] === 'x' || sym[8] === 't') m |= 0o1
  if (sym[2] === 's' || sym[2] === 'S') m |= SUID
  if (sym[5] === 's' || sym[5] === 'S') m |= SGID
  if (sym[8] === 't' || sym[8] === 'T') m |= STICKY
  return m
}

export function parseUmask(input: string): number | null {
  const s = input.trim()
  return /^0?[0-7]{3}$/.test(s) ? parseInt(s, 8) & 0o777 : null
}

/** Default permissions for new files (from 666) and directories (from 777) under a umask. */
export function umaskDefaults(umask: number): { file: number; dir: number } {
  return { file: 0o666 & ~umask, dir: 0o777 & ~umask }
}

export function warnings(mode: number): string[] {
  const w: string[] = []
  if (mode & 0o2) w.push('World-writable: any user on the system can change it.')
  if (mode & SUID) w.push('setuid: runs with the owner’s privileges. Dangerous on scripts and anything owned by root.')
  if (mode & SGID) w.push('setgid: on a directory, new files inherit its group; on a program, it runs with the group’s privileges.')
  if (mode & STICKY) w.push('Sticky bit: in a shared directory (like /tmp), users can only delete their own files.')
  if ((mode & SUID && !(mode & 0o100)) || (mode & SGID && !(mode & 0o10))) w.push('Capital S/T means the special bit is set without execute, which is usually a mistake.')
  return w
}

export const PRESETS: { mode: number; label: string }[] = [
  { mode: 0o644, label: 'Regular file' },
  { mode: 0o755, label: 'Script or directory' },
  { mode: 0o600, label: 'Private file (SSH key)' },
  { mode: 0o700, label: 'Private directory (~/.ssh)' },
  { mode: 0o640, label: 'Config readable by group' },
  { mode: 0o2775, label: 'Shared team directory' },
  { mode: 0o1777, label: '/tmp-style directory' },
]
