/** logrotate configuration from a form, with each directive explained. */

import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['logrotate']
export const SOURCES: Source[] = [
  { label: 'logrotate(8)', url: 'https://man7.org/linux/man-pages/man8/logrotate.8.html' },
]

export type Inputs = {
  name: string
  paths: string // one per line, globs allowed
  frequency: 'daily' | 'weekly' | 'monthly' | 'size'
  rotate: number
  size: string // e.g. 100M; with frequency 'size' it is the trigger, otherwise maxsize
  compress: boolean
  delaycompress: boolean
  missingok: boolean
  notifempty: boolean
  mode: 'create' | 'copytruncate'
  createMode: string
  createOwner: string
  createGroup: string
  dateext: boolean
  maxage: number
  su: string // "user group", needed when the log directory is writable by non-root
  postrotate: string
}

export const PRESETS: Record<string, { label: string; inputs: Partial<Inputs> }> = {
  nginx: { label: 'Nginx', inputs: { name: 'nginx', paths: '/var/log/nginx/*.log', frequency: 'daily', rotate: 14, mode: 'create', createMode: '0640', createOwner: 'www-data', createGroup: 'adm', postrotate: '[ -s /run/nginx.pid ] && kill -USR1 "$(cat /run/nginx.pid)"' } },
  apache: { label: 'Apache', inputs: { name: 'apache2', paths: '/var/log/apache2/*.log', frequency: 'daily', rotate: 14, mode: 'create', createMode: '0640', createOwner: 'root', createGroup: 'adm', postrotate: 'systemctl reload apache2 > /dev/null 2>&1 || true' } },
  app: { label: 'Your app (no reload signal)', inputs: { name: 'myapp', paths: '/var/log/myapp/*.log', frequency: 'daily', rotate: 30, mode: 'copytruncate', size: '100M', su: 'myapp myapp', postrotate: '' } },
  docker: { label: 'Docker json-file logs', inputs: { name: 'docker-containers', paths: '/var/lib/docker/containers/*/*.log', frequency: 'daily', rotate: 7, mode: 'copytruncate', size: '50M', postrotate: '' } },
  syslog: { label: 'Custom syslog file', inputs: { name: 'custom-syslog', paths: '/var/log/custom.log', frequency: 'weekly', rotate: 8, mode: 'create', createMode: '0640', createOwner: 'syslog', createGroup: 'adm', postrotate: '/usr/lib/rsyslog/rsyslog-rotate' } },
}

export const DEFAULTS: Inputs = {
  name: 'nginx', paths: '/var/log/nginx/*.log', frequency: 'daily', rotate: 14, size: '', compress: true, delaycompress: true, missingok: true, notifempty: true,
  mode: 'create', createMode: '0640', createOwner: 'www-data', createGroup: 'adm', dateext: true, maxage: 0, su: '', postrotate: '[ -s /run/nginx.pid ] && kill -USR1 "$(cat /run/nginx.pid)"',
}

export type Issue = { level: 'error' | 'warn'; field?: keyof Inputs; msg: string }
const SIZE = /^\d+(k|M|G)?$/

export function check(i: Inputs): Issue[] {
  const out: Issue[] = []
  const paths = i.paths.split('\n').map((x) => x.trim()).filter(Boolean)
  if (!/^[a-zA-Z0-9_.-]+$/.test(i.name)) out.push({ level: 'error', field: 'name', msg: 'File name: letters, numbers, dot, dash and underscore (no dots at the end; logrotate skips names with some extensions such as .bak).' })
  if (!paths.length) out.push({ level: 'error', field: 'paths', msg: 'Add at least one log path.' })
  for (const p of paths) {
    if (!p.startsWith('/')) out.push({ level: 'error', field: 'paths', msg: `“${p}” must be an absolute path.` })
    if (/\s/.test(p) && !/^".*"$/.test(p)) out.push({ level: 'error', field: 'paths', msg: `“${p}” contains spaces: wrap it in double quotes.` })
    if (/\/\*$/.test(p)) out.push({ level: 'warn', field: 'paths', msg: `“${p}” also matches already-rotated files (.1, .gz). Use *.log.` })
  }
  if (!(i.rotate >= 0 && i.rotate <= 1000)) out.push({ level: 'error', field: 'rotate', msg: 'Keep 0–1000 old files.' })
  if (i.frequency === 'size' && !i.size) out.push({ level: 'error', field: 'size', msg: 'Size-based rotation needs a size, e.g. 100M.' })
  if (i.size && !SIZE.test(i.size)) out.push({ level: 'error', field: 'size', msg: 'Size like 500k, 100M or 1G.' })
  if (i.mode === 'create' && !/^0?[0-7]{3}$/.test(i.createMode)) out.push({ level: 'error', field: 'createMode', msg: 'Permissions like 0640.' })
  if (i.su && !/^[a-z_][a-z0-9_-]*\s+[a-z_][a-z0-9_-]*$/i.test(i.su.trim())) out.push({ level: 'error', field: 'su', msg: 'su takes a user and a group: “myapp myapp”.' })
  const [suUser] = i.su.trim().split(/\s+/)
  if (suUser && suUser !== 'root' && i.mode === 'create' && (i.createOwner || 'root') !== suUser) out.push({ level: 'warn', field: 'su', msg: `Rotating as ${suUser}, logrotate can’t create a file owned by ${i.createOwner || 'root'}, so rotation will fail. Use the same user in both.` })
  if (i.mode === 'copytruncate' && i.postrotate.trim()) out.push({ level: 'warn', field: 'postrotate', msg: 'With copytruncate the app keeps writing to the same file, so a reload is usually unnecessary.' })
  if (i.mode === 'copytruncate') out.push({ level: 'warn', field: 'mode', msg: 'copytruncate can lose lines written between the copy and the truncate. Prefer create plus a reload signal if the app supports one.' })
  if (i.delaycompress && !i.compress) out.push({ level: 'warn', field: 'delaycompress', msg: 'delaycompress only matters with compress.' })
  return out
}

export function generate(i: Inputs, explain = true): string {
  const paths = i.paths.split('\n').map((x) => x.trim()).filter(Boolean)
  const multi = paths.length > 1 || paths.some((p) => p.includes('*'))
  const L: string[] = [`# /etc/logrotate.d/${i.name}`, `${paths.join(' ')} {`]
  // logrotate only treats # as a comment at the start of a line, so explanations go above each directive.
  const d = (s: string, why: string) => L.push(explain ? `    # ${why}\n    ${s}` : `    ${s}`)
  if (i.su.trim()) d(`su ${i.su.trim()}`, 'rotate as this user and group')
  if (i.frequency === 'size') d(`size ${i.size}`, 'rotate when bigger than this, whenever logrotate runs')
  else {
    d(i.frequency, `rotate every ${i.frequency.replace('ly', '').replace('dai', 'day')}`)
    if (i.size) d(`maxsize ${i.size}`, 'or sooner if it grows past this')
  }
  d(`rotate ${i.rotate}`, `keep ${i.rotate} old files`)
  if (i.maxage > 0) d(`maxage ${i.maxage}`, `delete rotated files older than ${i.maxage} days`)
  if (i.missingok) d('missingok', 'no error if the log is missing')
  if (i.notifempty) d('notifempty', 'skip empty logs')
  if (i.compress) d('compress', 'gzip old files')
  if (i.compress && i.delaycompress) d('delaycompress', 'leave the newest old file uncompressed')
  if (i.dateext) {
    d('dateext', 'name old files by date')
    // Rotating by size can happen twice in a day, and the same dated name can't be used twice.
    if (i.size) d('dateformat -%Y%m%d-%s', 'date, then time in seconds, as size can rotate it twice a day')
    else d('dateformat -%Y%m%d', 'e.g. access.log-20261205')
  }
  if (i.mode === 'copytruncate') d('copytruncate', 'copy then empty the file, for apps that can’t reopen logs')
  else d(`create ${i.createMode.padStart(4, '0')} ${i.createOwner || 'root'} ${i.createGroup || 'root'}`, 'new empty log with these permissions')
  if (i.postrotate.trim()) {
    if (multi) d('sharedscripts', 'run the script once, not once per file')
    L.push('    postrotate', ...i.postrotate.trim().split('\n').map((x) => `        ${x}`), '    endscript')
  }
  L.push('}')
  return L.join('\n') + '\n'
}

export const commands = (i: Inputs) => [
  `sudo tee /etc/logrotate.d/${i.name} > /dev/null < ${i.name}.conf`,
  `sudo logrotate --debug /etc/logrotate.d/${i.name}     # dry run: shows what would happen`,
  `sudo logrotate --force --verbose /etc/logrotate.d/${i.name}   # rotate now to test`,
  'systemctl list-timers logrotate.timer     # when it runs (cron.daily on older systems)',
].join('\n')
