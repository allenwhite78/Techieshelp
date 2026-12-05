/** sudoers rules from a form, with risk checks and a plain-English explanation. Pure functions. */

export type Rule = { who: string; hosts: string; runas: string; commands: string; nopasswd: boolean }
export type Inputs = { file: string; rules: Rule[]; logInput: boolean; timeout: number }

export const DEFAULTS: Inputs = {
  file: 'webops',
  rules: [
    { who: '%webops', hosts: 'ALL', runas: 'root', commands: '/usr/bin/systemctl restart nginx\n/usr/bin/systemctl reload nginx\n/usr/bin/journalctl -u nginx', nopasswd: true },
    { who: 'deploy', hosts: 'ALL', runas: 'www-data', commands: '/usr/local/bin/deploy-app', nopasswd: true },
  ],
  logInput: false,
  timeout: 5,
}

export type Issue = { level: 'error' | 'warn'; rule?: number; msg: string }

/** Programs that can spawn a shell or write any file, so allowing them is close to giving full root. */
export const ESCAPES = ['bash', 'sh', 'zsh', 'dash', 'ksh', 'csh', 'fish', 'su', 'sudo', 'vi', 'vim', 'nvim', 'nano', 'emacs', 'less', 'more', 'man', 'find', 'awk', 'gawk', 'sed', 'perl', 'python', 'python3', 'ruby', 'node', 'php', 'lua', 'tee', 'cp', 'mv', 'dd', 'chmod', 'chown', 'tar', 'zip', 'rsync', 'scp', 'ssh', 'git', 'docker', 'podman', 'kubectl', 'env', 'xargs', 'nmap', 'ftp', 'mount', 'crontab', 'apt', 'apt-get', 'yum', 'dnf', 'pip', 'npm', 'make', 'gdb', 'strace', 'script', 'expect', 'openssl', 'busybox', 'socat', 'nc', 'ncat', 'journalctl', 'systemctl']
const SAFE_ARGS: Record<string, RegExp> = {
  // a fixed systemctl or journalctl command line is fine; it's the pager or editing that escapes
  systemctl: /^systemctl\s+(?:restart|reload|start|stop|enable|disable|is-active)\s+[\w@.-]+(?:\.service)?$/,
  journalctl: /^journalctl\s+-u\s+[\w@.-]+\s+--no-pager$/,
}

const NAME = /^(?:%[a-z_][\w.-]*|[a-z_][\w.-]*\$?|#\d+|%#\d+|ALL)$/i
const cmdList = (s: string) => s.split(/\n|,(?![^"]*")/).map((x) => x.trim()).filter(Boolean)

export function check(i: Inputs): Issue[] {
  const out: Issue[] = []
  if (!/^[A-Za-z0-9_-]+$/.test(i.file)) out.push({ level: 'error', msg: 'The file name may only contain letters, numbers, - and _ (sudo ignores files with dots or ~ in /etc/sudoers.d).' })
  i.rules.forEach((r, k) => {
    const n = k + 1
    if (!NAME.test(r.who.trim())) out.push({ level: 'error', rule: k, msg: `Rule ${n}: “${r.who}” isn’t a user, %group or ALL.` })
    if (r.who.trim() === 'ALL') out.push({ level: 'warn', rule: k, msg: `Rule ${n}: applies to every user on the system.` })
    if (!/^[\w.,\s-]+$|^ALL$/.test(r.hosts.trim())) out.push({ level: 'error', rule: k, msg: `Rule ${n}: hosts must be ALL or host names.` })
    if (!/^[\w.%-]+(?::[\w.%-]+)?$/.test(r.runas.trim())) out.push({ level: 'error', rule: k, msg: `Rule ${n}: run-as must be a user (optionally user:group).` })
    const cmds = cmdList(r.commands)
    if (!cmds.length) out.push({ level: 'error', rule: k, msg: `Rule ${n}: add at least one command.` })
    for (const c of cmds) {
      if (c === 'ALL') { out.push({ level: 'warn', rule: k, msg: `Rule ${n}: ALL commands means full ${r.runas || 'root'} access${r.nopasswd ? ' without a password' : ''}.` }); continue }
      if (!c.startsWith('/')) out.push({ level: 'error', rule: k, msg: `Rule ${n}: “${c}” needs a full path (e.g. /usr/bin/${c.split(/\s/)[0]}), otherwise sudo rejects it.` })
      const bin = c.split(/\s+/)[0].split('/').pop() ?? ''
      const line = c.replace(/^\S*\//, '')
      if (ESCAPES.includes(bin) && !(SAFE_ARGS[bin]?.test(line))) out.push({ level: 'warn', rule: k, msg: `Rule ${n}: ${bin} can be used to get a root shell or overwrite files${SAFE_ARGS[bin] ? ' unless the arguments are fixed' : ''}.` })
      if (/\*/.test(c)) out.push({ level: 'warn', rule: k, msg: `Rule ${n}: wildcards in “${c}” match more than you think (including extra arguments and ../ paths).` })
      if (/^\/(?:home|tmp|var\/tmp)\//.test(c)) out.push({ level: 'warn', rule: k, msg: `Rule ${n}: ${c.split(/\s/)[0]} is in a user-writable location; anyone who can edit it gets ${r.runas || 'root'}.` })
    }
  })
  return out
}

const line = (r: Rule) => {
  const cmds = cmdList(r.commands).map((c) => c.replace(/([,:=\\])/g, '\\$1'))
  return `${r.who.trim()} ${r.hosts.trim() || 'ALL'}=(${r.runas.trim() || 'root'}) ${r.nopasswd ? 'NOPASSWD: ' : ''}${cmds.join(', \\\n    ')}`
}

export function generate(i: Inputs, explain = true): string {
  const out = [`# /etc/sudoers.d/${i.file}`, '# Edit only with: sudo visudo -f /etc/sudoers.d/' + i.file, '']
  if (i.timeout !== 5 || i.logInput) {
    const who = [...new Set(i.rules.map((r) => r.who.trim()))].join(', ')
    if (i.timeout !== 5) { if (explain) out.push(`# ask for the password again after ${i.timeout} minute(s) of not using sudo`); out.push(`Defaults:${who} timestamp_timeout=${i.timeout}`) }
    if (i.logInput) { if (explain) out.push('# record what was typed and shown during sudo sessions (sudoreplay)'); out.push(`Defaults:${who} log_input, log_output`) }
    out.push('')
  }
  i.rules.forEach((r) => {
    if (explain) out.push(`# ${describe(r)}`)
    out.push(line(r), '')
  })
  return out.join('\n').trimEnd() + '\n'
}

export function describe(r: Rule): string {
  const who = r.who.startsWith('%') ? `members of the ${r.who.slice(1)} group` : r.who === 'ALL' ? 'every user' : `user ${r.who}`
  const cmds = cmdList(r.commands)
  const what = cmds.includes('ALL') ? 'any command' : cmds.length === 1 ? cmds[0] : `${cmds.length} specific commands`
  return `${who} may run ${what} as ${r.runas || 'root'} on ${r.hosts === 'ALL' ? 'any host' : r.hosts}${r.nopasswd ? ', without a password' : ', after entering their own password'}`
}

export function commands(i: Inputs): string {
  return [
    `sudo install -m 0440 -o root -g root ${i.file} /etc/sudoers.d/${i.file}`,
    `sudo visudo -cf /etc/sudoers.d/${i.file}   # syntax check; fix any error before logging out`,
    ...[...new Set(i.rules.map((r) => r.who.trim()).filter((w) => w !== 'ALL' && !w.startsWith('%')))].map((u) => `sudo -l -U ${u}   # what ${u} can now run`),
  ].join('\n')
}
