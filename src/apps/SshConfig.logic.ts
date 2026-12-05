/** ~/.ssh/config entries, ssh-keygen commands and authorized_keys restrictions. Pure functions. */

export type Host = { alias: string; hostname: string; user: string; port: number; identity: string; jump: string; forwardAgent: boolean; localForward: string }
export type Inputs = {
  hosts: Host[]
  keepAlive: boolean
  identitiesOnly: boolean
  addKeysToAgent: boolean
  keyType: 'ed25519' | 'ed25519-sk' | 'rsa' | 'ecdsa'
  keyComment: string
  keyFile: string
  // authorized_keys restrictions
  akFrom: string
  akCommand: string
  akRestrict: boolean
  akPty: boolean
  akPortForward: string
  akExpiry: string // YYYYMMDD
}

export const DEFAULTS: Inputs = {
  hosts: [
    { alias: 'bastion', hostname: 'bastion.example.com', user: 'alice', port: 22, identity: '~/.ssh/id_ed25519', jump: '', forwardAgent: false, localForward: '' },
    { alias: 'web1', hostname: '10.0.1.10', user: 'alice', port: 22, identity: '~/.ssh/id_ed25519', jump: 'bastion', forwardAgent: false, localForward: '' },
    { alias: 'db1', hostname: '10.0.2.20', user: 'alice', port: 22, identity: '~/.ssh/id_ed25519', jump: 'bastion', forwardAgent: false, localForward: '5432:localhost:5432' },
  ],
  keepAlive: true, identitiesOnly: true, addKeysToAgent: true,
  keyType: 'ed25519', keyComment: 'alice@laptop-2026', keyFile: '~/.ssh/id_ed25519',
  akFrom: '192.0.2.0/24', akCommand: '', akRestrict: true, akPty: true, akPortForward: '', akExpiry: '',
}

export type Issue = { field: string; msg: string }
const TOKEN = /^[\w.@:~/%*?-]+$/

export function check(i: Inputs): Issue[] {
  const out: Issue[] = []
  const aliases = new Set<string>()
  i.hosts.forEach((h, k) => {
    const n = `Host ${k + 1}`
    if (!/^[\w.*?-]+$/.test(h.alias)) out.push({ field: `alias${k}`, msg: `${n}: the alias is a short name without spaces` })
    if (aliases.has(h.alias)) out.push({ field: `alias${k}`, msg: `${n}: alias “${h.alias}” is used twice; SSH uses the first match` })
    aliases.add(h.alias)
    if (h.hostname && !TOKEN.test(h.hostname)) out.push({ field: `hostname${k}`, msg: `${n}: host names and IPs can’t contain spaces` })
    if (h.user && !/^[a-z_][\w.-]*\$?$/i.test(h.user)) out.push({ field: `user${k}`, msg: `${n}: not a valid user name` })
    if (!(h.port >= 1 && h.port <= 65535)) out.push({ field: `port${k}`, msg: `${n}: port must be 1–65535` })
    if (h.identity && !TOKEN.test(h.identity)) out.push({ field: `identity${k}`, msg: `${n}: key paths can’t contain spaces` })
    if (h.jump && !h.jump.split(',').every((j) => TOKEN.test(j.trim()))) out.push({ field: `jump${k}`, msg: `${n}: jump hosts are aliases or user@host, comma separated` })
    if (h.jump && h.jump.split(',').map((x) => x.trim()).includes(h.alias)) out.push({ field: `jump${k}`, msg: `${n}: a host can’t jump through itself` })
    if (h.localForward && !/^\d{1,5}:[\w.-]+:\d{1,5}$/.test(h.localForward.trim())) out.push({ field: `lf${k}`, msg: `${n}: use localport:host:remoteport, e.g. 5432:localhost:5432` })
  })
  if (i.akFrom && !i.akFrom.split(',').every((x) => /^!?[\w.*:/?-]+$/.test(x.trim()))) out.push({ field: 'akFrom', msg: 'from= takes addresses, CIDRs or host patterns, comma separated' })
  if (i.akExpiry && !/^\d{8}(\d{4})?$/.test(i.akExpiry)) out.push({ field: 'akExpiry', msg: 'Use YYYYMMDD, e.g. 20271231' })
  if (i.akCommand.includes('"')) out.push({ field: 'akCommand', msg: 'The forced command can’t contain double quotes' })
  if (i.akPortForward && !/^[\w.*-]+:\d{1,5}$/.test(i.akPortForward)) out.push({ field: 'akPortForward', msg: 'permitopen takes host:port' })
  return out
}

export function config(i: Inputs): string {
  const out: string[] = ['# ~/.ssh/config']
  for (const h of i.hosts) {
    out.push('', `Host ${h.alias}`)
    if (h.hostname) out.push(`    HostName ${h.hostname}`)
    if (h.user) out.push(`    User ${h.user}`)
    if (h.port !== 22) out.push(`    Port ${h.port}`)
    if (h.identity) out.push(`    IdentityFile ${h.identity}`)
    if (h.jump) out.push(`    ProxyJump ${h.jump.split(',').map((x) => x.trim()).join(',')}`)
    if (h.forwardAgent) out.push('    ForwardAgent yes')
    if (h.localForward) { const [lp, ...rest] = h.localForward.trim().split(':'); out.push(`    LocalForward ${lp} ${rest.join(':')}`) }
  }
  // defaults last: SSH uses the first value it finds, so Host * must come after specific hosts
  const defaults = [
    ...(i.addKeysToAgent ? ['    AddKeysToAgent yes'] : []),
    ...(i.identitiesOnly ? ['    IdentitiesOnly yes'] : []),
    ...(i.keepAlive ? ['    ServerAliveInterval 60', '    ServerAliveCountMax 3'] : []),
    '    HashKnownHosts yes',
  ]
  out.push('', 'Host *', ...defaults)
  return out.join('\n') + '\n'
}

export function keygen(i: Inputs): string {
  const c = i.keyComment.replace(/"/g, '')
  const f = i.keyFile || '~/.ssh/id_ed25519'
  const lines: Record<Inputs['keyType'], string> = {
    ed25519: `ssh-keygen -t ed25519 -a 100 -C "${c}" -f ${f}`,
    'ed25519-sk': `ssh-keygen -t ed25519-sk -O resident -O verify-required -C "${c}" -f ${f}_sk   # FIDO2 security key`,
    rsa: `ssh-keygen -t rsa -b 4096 -a 100 -C "${c}" -f ${f.replace(/ed25519/, 'rsa')}   # only for systems without Ed25519 support`,
    ecdsa: `ssh-keygen -t ecdsa -b 521 -a 100 -C "${c}" -f ${f.replace(/ed25519/, 'ecdsa')}`,
  }
  const pub = (i.keyType === 'ed25519-sk' ? `${f}_sk` : i.keyType === 'rsa' ? f.replace(/ed25519/, 'rsa') : i.keyType === 'ecdsa' ? f.replace(/ed25519/, 'ecdsa') : f) + '.pub'
  const first = i.hosts[0]
  return [lines[i.keyType], `ssh-copy-id -i ${pub} ${first ? first.alias : 'user@host'}`, 'chmod 700 ~/.ssh && chmod 600 ~/.ssh/config'].join('\n')
}

export function authorizedKey(i: Inputs): string {
  const opts: string[] = []
  if (i.akRestrict) opts.push('restrict')
  if (i.akRestrict && i.akPty && !i.akCommand) opts.push('pty')
  if (i.akPortForward) opts.push('port-forwarding', `permitopen="${i.akPortForward}"`)
  if (i.akFrom) opts.push(`from="${i.akFrom.split(',').map((x) => x.trim()).join(',')}"`)
  if (i.akCommand) opts.push(`command="${i.akCommand}"`)
  if (i.akExpiry) opts.push(`expiry-time="${i.akExpiry}"`)
  const type = i.keyType === 'ed25519-sk' ? 'sk-ssh-ed25519@openssh.com' : i.keyType === 'rsa' ? 'ssh-rsa' : i.keyType === 'ecdsa' ? 'ecdsa-sha2-nistp521' : 'ssh-ed25519'
  return `${opts.length ? opts.join(',') + ' ' : ''}${type} AAAA…your-public-key… ${i.keyComment}`
}

export function explainAk(i: Inputs): string[] {
  const out: string[] = []
  if (i.akRestrict) out.push('restrict: turns off port, agent and X11 forwarding and PTY allocation, now and in future OpenSSH versions.')
  if (i.akRestrict && i.akPty && !i.akCommand) out.push('pty: gives back an interactive terminal.')
  if (i.akPortForward) out.push(`permitopen: forwarding allowed only to ${i.akPortForward}.`)
  if (i.akFrom) out.push(`from: the key only works from ${i.akFrom}.`)
  if (i.akCommand) out.push('command: whatever the client asks for, only this command runs (ideal for backups and automation).')
  if (i.akExpiry) out.push(`expiry-time: the key stops working after ${i.akExpiry}.`)
  return out
}
