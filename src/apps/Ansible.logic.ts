/** An idempotent Ansible playbook from common tasks. Pure functions. */

export type Inputs = {
  name: string
  hosts: string
  become: boolean
  family: 'debian' | 'redhat'
  update: boolean
  packages: string
  users: string // "alice:wheel,docker" per line
  sshKeys: boolean
  services: string // enabled + started
  ports: string // "80/tcp 443/tcp"
  timezone: string
  sysctl: string // "vm.swappiness=10"
  cron: string // "0 2 * * * /usr/local/bin/backup.sh"
  file: boolean // deploy a templated config file
  rebootIfNeeded: boolean
}

export const DEFAULTS: Inputs = {
  name: 'Baseline web servers', hosts: 'webservers', become: true, family: 'debian', update: true,
  packages: 'nginx curl unattended-upgrades', users: 'deploy:www-data\nalice:sudo', sshKeys: true, services: 'nginx', ports: '22/tcp 80/tcp 443/tcp',
  timezone: 'Europe/London', sysctl: 'vm.swappiness=10\nnet.core.somaxconn=1024', cron: '30 2 * * * /usr/local/bin/backup.sh', file: true, rebootIfNeeded: true,
}

export type Issue = { field: keyof Inputs; msg: string }
const words = (s: string) => s.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean)
const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)
const q = (s: string) => (/^[\w./@:-]+$/.test(s) ? s : JSON.stringify(s))

export function check(i: Inputs): Issue[] {
  const out: Issue[] = []
  if (!/^[\w.:,*-]+$/.test(i.hosts)) out.push({ field: 'hosts', msg: 'Use an inventory group or host pattern, e.g. webservers or all' })
  if (words(i.packages).some((p) => !/^[a-z0-9][\w.+:=-]*$/i.test(p))) out.push({ field: 'packages', msg: 'Package names are letters, numbers and . + - _' })
  for (const l of lines(i.users)) if (!/^[a-z_][\w-]*(:[\w,-]+)?$/.test(l)) out.push({ field: 'users', msg: `“${l}” should be user or user:group1,group2` })
  if (words(i.services).some((s) => !/^[\w@.-]+$/.test(s))) out.push({ field: 'services', msg: 'Service names are letters, numbers and @ . - _' })
  if (words(i.ports).some((p) => !/^\d{1,5}(\/(tcp|udp))?$/.test(p))) out.push({ field: 'ports', msg: 'Ports look like 443/tcp or 53/udp' })
  if (!words(i.ports).some((p) => p.startsWith('22')) && words(i.ports).length) out.push({ field: 'ports', msg: 'Port 22 isn’t open: enabling the firewall would lock Ansible out' })
  for (const l of lines(i.sysctl)) if (!/^[\w.-]+\s*=\s*\S+$/.test(l)) out.push({ field: 'sysctl', msg: `“${l}” should be key=value` })
  for (const l of lines(i.cron)) if (l.split(/\s+/).length < 6) out.push({ field: 'cron', msg: `“${l}” needs five schedule fields and a command` })
  if (i.timezone && !/^[A-Za-z_]+(\/[A-Za-z_+-]+)*$/.test(i.timezone)) out.push({ field: 'timezone', msg: 'Use an IANA time zone such as Europe/London' })
  return out
}

export function playbook(i: Inputs): string {
  const t: string[] = []
  const task = (name: string, body: string[], extra: string[] = []) => t.push(`    - name: ${name}`, ...body.map((b) => `      ${b}`), ...extra.map((e) => `      ${e}`), '')
  const pkg = i.family === 'debian' ? 'ansible.builtin.apt' : 'ansible.builtin.dnf'
  if (i.update) task(i.family === 'debian' ? 'Update the apt cache and upgrade packages' : 'Upgrade all packages', i.family === 'debian' ? [`${pkg}:`, '  update_cache: true', '  cache_valid_time: 3600', '  upgrade: safe'] : [`${pkg}:`, '  name: "*"', '  state: latest'])
  if (words(i.packages).length) task('Install packages', [`${pkg}:`, '  name:', ...words(i.packages).map((p) => `    - ${q(p)}`), '  state: present'])
  if (i.timezone) task('Set the time zone', ['community.general.timezone:', `  name: ${i.timezone}`])
  const users = lines(i.users).map((l) => { const [u, g] = l.split(':'); return { u, groups: g ? g.split(',').filter(Boolean) : [] } })
  for (const u of users) {
    task(`Create user ${u.u}`, ['ansible.builtin.user:', `  name: ${u.u}`, '  shell: /bin/bash', ...(u.groups.length ? [`  groups: ${u.groups.join(',')}`, '  append: true'] : []), '  state: present'])
    if (i.sshKeys) task(`Authorised SSH key for ${u.u}`, ['ansible.posix.authorized_key:', `  user: ${u.u}`, `  key: "{{ lookup('ansible.builtin.file', 'files/keys/${u.u}.pub') }}"`, '  state: present'])
  }
  for (const l of lines(i.sysctl)) { const [k, v] = l.split('=').map((x) => x.trim()); task(`sysctl ${k}`, ['ansible.posix.sysctl:', `  name: ${k}`, `  value: ${q(v)}`, '  sysctl_set: true', '  state: present']) }
  if (i.file) task('Deploy the application config', ['ansible.builtin.template:', '  src: templates/app.conf.j2', '  dest: /etc/myapp/app.conf', '  owner: root', '  group: root', '  mode: "0644"', '  backup: true'], ['notify: Restart services'])
  const ports = words(i.ports)
  if (ports.length) {
    if (i.family === 'debian') {
      for (const p of ports) { const [n, proto] = p.split('/'); task(`Allow ${p}`, ['community.general.ufw:', '  rule: allow', `  port: "${n}"`, `  proto: ${proto ?? 'tcp'}`]) }
      task('Enable the firewall (deny incoming by default)', ['community.general.ufw:', '  state: enabled', '  policy: deny', '  direction: incoming'])
    } else {
      for (const p of ports) task(`Allow ${p}`, ['ansible.posix.firewalld:', `  port: ${p.includes('/') ? p : `${p}/tcp`}`, '  permanent: true', '  immediate: true', '  state: enabled'])
    }
  }
  lines(i.cron).forEach((l, k) => {
    const f = l.split(/\s+/)
    task(`Cron job ${k + 1}`, ['ansible.builtin.cron:', `  name: ${JSON.stringify(f.slice(5).join(' ').slice(0, 60))}`, `  minute: "${f[0]}"`, `  hour: "${f[1]}"`, `  day: "${f[2]}"`, `  month: "${f[3]}"`, `  weekday: "${f[4]}"`, `  job: ${JSON.stringify(f.slice(5).join(' '))}`, '  user: root'])
  })
  for (const s of words(i.services)) task(`Enable and start ${s}`, ['ansible.builtin.systemd_service:', `  name: ${s}`, '  enabled: true', '  state: started'])
  if (i.rebootIfNeeded) {
    if (i.family === 'debian') {
      task('Check whether a reboot is needed', ['ansible.builtin.stat:', '  path: /var/run/reboot-required'], ['register: reboot_required'])
      task('Reboot if needed', ['ansible.builtin.reboot:', '  reboot_timeout: 600'], ['when: reboot_required.stat.exists'])
    } else {
      task('Check whether a reboot is needed', ['ansible.builtin.command: needs-restarting -r'], ['register: reboot_required', 'changed_when: false', 'failed_when: reboot_required.rc not in [0, 1]'])
      task('Reboot if needed', ['ansible.builtin.reboot:', '  reboot_timeout: 600'], ['when: reboot_required.rc == 1'])
    }
  }
  const handlers = i.file && words(i.services).length ? ['', '  handlers:', '    - name: Restart services', '      ansible.builtin.systemd_service:', '        name: "{{ item }}"', '        state: restarted', `      loop: [${words(i.services).join(', ')}]`] : []
  return ['---', `- name: ${i.name || 'Configure servers'}`, `  hosts: ${i.hosts}`, ...(i.become ? ['  become: true'] : []), '', t.length ? '  tasks:' : '  tasks: []', ...t.slice(0, -1), ...handlers, ''].join('\n')
}

export function inventory(i: Inputs): string {
  return [`[${i.hosts.replace(/[^\w-]/g, '') || 'servers'}]`, 'web01.example.com', 'web02.example.com ansible_host=192.0.2.12', '', `[${i.hosts.replace(/[^\w-]/g, '') || 'servers'}:vars]`, 'ansible_user=ansible', 'ansible_python_interpreter=/usr/bin/python3'].join('\n')
}

export function runCommands(i: Inputs): string {
  const cols = ['community.general', 'ansible.posix'].filter((c) => (c === 'ansible.posix' ? i.sshKeys || lines(i.sysctl).length || i.family === 'redhat' : !!i.timezone || i.family === 'debian'))
  return [
    ...(cols.length ? [`ansible-galaxy collection install ${cols.join(' ')}`] : []),
    'ansible-playbook -i inventory.ini site.yml --check --diff   # dry run first',
    'ansible-playbook -i inventory.ini site.yml',
  ].join('\n')
}
