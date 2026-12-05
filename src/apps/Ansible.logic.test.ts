import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { DEFAULTS, check, inventory, playbook, runCommands } from './Ansible.logic'

describe('Ansible playbook generator', () => {
  it('produces valid YAML with the expected tasks', () => {
    const doc = parse(playbook(DEFAULTS))
    expect(doc[0].hosts).toBe('webservers')
    expect(doc[0].become).toBe(true)
    const names = doc[0].tasks.map((t: { name: string }) => t.name)
    expect(names).toContain('Install packages')
    expect(names).toContain('Create user deploy')
    expect(names).toContain('Enable the firewall (deny incoming by default)')
    expect(names.at(-1)).toBe('Reboot if needed')
    expect(doc[0].handlers[0].loop).toEqual(['nginx'])
    const cron = doc[0].tasks.find((t: { name: string }) => t.name === 'Cron job 1')
    expect(cron['ansible.builtin.cron'].job).toBe('/usr/local/bin/backup.sh')
  })
  it('RHEL uses dnf and firewalld', () => {
    const p = playbook({ ...DEFAULTS, family: 'redhat' })
    expect(p).toContain('ansible.builtin.dnf:')
    expect(p).toContain('ansible.posix.firewalld:')
    expect(p).toContain('needs-restarting -r')
    expect(parse(p)).toBeTruthy()
  })
  it('a minimal playbook is still valid', () => {
    const p = playbook({ ...DEFAULTS, update: false, packages: '', users: '', services: '', ports: '', timezone: '', sysctl: '', cron: '', file: false, rebootIfNeeded: false })
    expect(parse(p)[0].tasks).toEqual([])
  })
  it('validates, including the SSH lock-out check', () => {
    expect(check(DEFAULTS)).toEqual([])
    expect(check({ ...DEFAULTS, ports: '80/tcp' })[0].msg).toMatch(/lock Ansible out/)
    expect(check({ ...DEFAULTS, users: 'Bad User' })[0].field).toBe('users')
    expect(check({ ...DEFAULTS, cron: '0 2 * *' })[0].field).toBe('cron')
    expect(inventory(DEFAULTS)).toContain('[webservers]')
    expect(runCommands(DEFAULTS)).toContain('--check --diff')
  })
})
