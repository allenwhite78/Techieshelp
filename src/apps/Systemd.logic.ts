/** systemd service + timer unit file generator. */

export type Opts = {
  name: string
  description: string
  execStart: string
  type: 'simple' | 'exec' | 'oneshot' | 'notify' | 'forking'
  user: string
  group: string
  workingDirectory: string
  environment: string // KEY=value per line
  environmentFile: string
  restart: 'no' | 'on-failure' | 'always' | 'on-abnormal'
  restartSec: number
  afterNetwork: boolean
  hardening: 'none' | 'basic' | 'strict'
  readWritePaths: string // one per line
  timer: boolean
  onCalendar: string
  persistent: boolean
  randomDelay: string
}

export const DEFAULTS: Opts = {
  name: 'myapp', description: 'My application', execStart: '/opt/myapp/bin/myapp --port 8080', type: 'simple',
  user: 'myapp', group: '', workingDirectory: '/opt/myapp', environment: 'NODE_ENV=production', environmentFile: '',
  restart: 'on-failure', restartSec: 5, afterNetwork: true, hardening: 'basic', readWritePaths: '/var/lib/myapp',
  timer: false, onCalendar: '*-*-* 02:30:00', persistent: true, randomDelay: '10m',
}

export const CALENDAR_PRESETS = [
  { label: 'Every 15 minutes', value: '*:0/15' },
  { label: 'Hourly', value: 'hourly' },
  { label: 'Daily at 02:30', value: '*-*-* 02:30:00' },
  { label: 'Weekdays at 08:00', value: 'Mon..Fri *-*-* 08:00:00' },
  { label: 'Sundays at 03:00', value: 'Sun *-*-* 03:00:00' },
  { label: 'First of the month', value: '*-*-01 04:00:00' },
]

export const unitName = (n: string) => (n.trim().toLowerCase().replace(/\.service$/, '').replace(/[^a-z0-9@._-]+/g, '-').replace(/^-+|-+$/g, '') || 'myapp')

export function validate(o: Opts): Record<string, string> {
  const e: Record<string, string> = {}
  if (!o.execStart.trim()) e.execStart = 'Required'
  else if (!/^[-@:+!]*\//.test(o.execStart.trim())) e.execStart = 'Use an absolute path, e.g. /usr/bin/python3 /opt/app/run.py'
  if (o.workingDirectory && !o.workingDirectory.startsWith('/') && o.workingDirectory !== '~') e.workingDirectory = 'Must be an absolute path'
  if (o.user && !/^[a-z_][a-z0-9_-]*\$?$/i.test(o.user)) e.user = 'Not a valid user name'
  for (const l of o.environment.split('\n').filter((x) => x.trim())) if (!/^[A-Za-z_][A-Za-z0-9_]*=/.test(l.trim())) { e.environment = `“${l.trim()}” isn’t KEY=value`; break }
  if (o.timer && !o.onCalendar.trim()) e.onCalendar = 'Required for a timer'
  return e
}

const quoteEnv = (l: string) => { const t = l.trim(); return /\s/.test(t) ? `"${t.replace(/(["\\])/g, '\\$1')}"` : t }

export function service(o: Opts): string {
  const L: string[] = ['[Unit]', `Description=${o.description.trim() || unitName(o.name)}`]
  if (o.afterNetwork) L.push('Wants=network-online.target', 'After=network-online.target')
  L.push('', '[Service]', `Type=${o.timer && o.type === 'simple' ? 'oneshot' : o.type}`)
  if (o.user.trim()) L.push(`User=${o.user.trim()}`)
  if (o.group.trim()) L.push(`Group=${o.group.trim()}`)
  if (o.workingDirectory.trim()) L.push(`WorkingDirectory=${o.workingDirectory.trim()}`)
  for (const l of o.environment.split('\n').filter((x) => x.trim())) L.push(`Environment=${quoteEnv(l)}`)
  if (o.environmentFile.trim()) L.push(`EnvironmentFile=-${o.environmentFile.trim().replace(/^-/, '')}`)
  L.push(`ExecStart=${o.execStart.trim()}`)
  if (!o.timer && o.type !== 'oneshot') {
    L.push(`Restart=${o.restart}`)
    if (o.restart !== 'no') L.push(`RestartSec=${Math.max(0, Math.floor(o.restartSec))}`)
  }
  if (o.hardening !== 'none') {
    L.push('', '# Sandboxing (check with: systemd-analyze security ' + unitName(o.name) + '.service)')
    L.push('NoNewPrivileges=true', 'PrivateTmp=true', 'ProtectSystem=' + (o.hardening === 'strict' ? 'strict' : 'full'), 'ProtectHome=true')
    if (o.hardening === 'strict') {
      L.push('ProtectKernelTunables=true', 'ProtectKernelModules=true', 'ProtectControlGroups=true', 'RestrictSUIDSGID=true', 'LockPersonality=true', 'RestrictRealtime=true', 'RestrictNamespaces=true', 'MemoryDenyWriteExecute=true', 'SystemCallArchitectures=native', 'CapabilityBoundingSet=')
      const rw = o.readWritePaths.split('\n').map((x) => x.trim()).filter(Boolean)
      if (rw.length) L.push(`ReadWritePaths=${rw.join(' ')}`)
    }
  }
  if (!o.timer) L.push('', '[Install]', 'WantedBy=multi-user.target')
  return L.join('\n') + '\n'
}

export function timer(o: Opts): string {
  const L = ['[Unit]', `Description=Run ${unitName(o.name)} on a schedule`, '', '[Timer]', `OnCalendar=${o.onCalendar.trim()}`]
  if (o.persistent) L.push('Persistent=true')
  if (o.randomDelay.trim()) L.push(`RandomizedDelaySec=${o.randomDelay.trim()}`)
  L.push(`Unit=${unitName(o.name)}.service`, '', '[Install]', 'WantedBy=timers.target')
  return L.join('\n') + '\n'
}

export function install(o: Opts): string {
  const n = unitName(o.name)
  const L = [
    ...(o.user.trim() && o.user !== 'root' ? [`sudo useradd --system --no-create-home --shell /usr/sbin/nologin ${o.user.trim()}  # if it doesn't exist`] : []),
    `sudo tee /etc/systemd/system/${n}.service > /dev/null < ${n}.service`,
    ...(o.timer ? [`sudo tee /etc/systemd/system/${n}.timer > /dev/null < ${n}.timer`] : []),
    'sudo systemctl daemon-reload',
    o.timer ? `sudo systemctl enable --now ${n}.timer` : `sudo systemctl enable --now ${n}.service`,
    o.timer ? `systemctl list-timers ${n}.timer` : `systemctl status ${n}.service`,
    `journalctl -u ${n}.service -f`,
  ]
  if (o.timer) L.splice(L.length - 1, 0, `systemd-analyze calendar '${o.onCalendar.trim().replace(/'/g, '')}'  # check the schedule`)
  return L.join('\n')
}
