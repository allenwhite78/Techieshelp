import { describe, expect, it } from 'vitest'
import { DEFAULTS, check, commands, describe as say, generate } from './Sudoers.logic'

const msgs = (i = DEFAULTS) => check(i).map((x) => `${x.level}: ${x.msg}`)
const rule = (p: Partial<(typeof DEFAULTS.rules)[0]>) => ({ ...DEFAULTS, rules: [{ ...DEFAULTS.rules[0], ...p }] })

describe('sudoers builder', () => {
  it('generates escaped, explained rules', () => {
    const g = generate(DEFAULTS)
    expect(g).toContain('%webops ALL=(root) NOPASSWD: /usr/bin/systemctl restart nginx, \\\n    /usr/bin/systemctl reload nginx')
    expect(g).toContain('# members of the webops group may run 3 specific commands as root on any host, without a password')
    expect(generate(DEFAULTS, false)).not.toContain('# members')
  })
  it('only the journalctl pager is flagged in the sample', () => {
    expect(msgs().filter((m) => m.startsWith('error'))).toEqual([])
    expect(msgs()).toEqual(['warn: Rule 1: journalctl can be used to get a root shell or overwrite files unless the arguments are fixed.'])
  })
  it('flags shell escapes, ALL, wildcards and relative paths', () => {
    expect(msgs(rule({ commands: '/usr/bin/vim /etc/hosts' }))[0]).toMatch(/vim can be used/)
    expect(msgs(rule({ commands: 'ALL' }))[0]).toMatch(/full root access without a password/)
    expect(msgs(rule({ commands: '/usr/bin/cat /var/log/*' }))[0]).toMatch(/wildcards/)
    expect(msgs(rule({ commands: 'systemctl restart nginx' }))[0]).toMatch(/^error: .*needs a full path/)
    expect(msgs(rule({ commands: '/home/bob/fix.sh' }))[0]).toMatch(/user-writable/)
  })
  it('validates names and the file name', () => {
    expect(msgs(rule({ who: 'bad user' }))[0]).toMatch(/^error/)
    expect(msgs({ ...DEFAULTS, file: 'web.ops' })[0]).toMatch(/file name/)
  })
  it('defaults lines and commands', () => {
    expect(generate({ ...DEFAULTS, timeout: 0, logInput: true })).toContain('Defaults:%webops, deploy timestamp_timeout=0')
    expect(commands(DEFAULTS)).toContain('visudo -cf ./webops && sudo install')
    expect(commands(DEFAULTS)).toContain('sudo -l -U deploy')
    expect(say({ ...DEFAULTS.rules[1], nopasswd: false })).toBe('user deploy may run /usr/local/bin/deploy-app (with any arguments) as www-data on any host, after entering their own password')
  })
})

describe('checked against sudo 1.9', () => {
  const rule = (commands: string, p = {}) => ({ who: 'alice', hosts: 'ALL', runas: 'root', commands, nopasswd: false, ...p })
  const one = (commands: string, p = {}) => ({ ...DEFAULTS, rules: [rule(commands, p)] })
  it('escapes #, which would otherwise start a comment and allow any arguments', () => {
    expect(generate(one('/usr/bin/foo #tag'), false)).toContain('/usr/bin/foo \\#tag')
    expect(generate(one('/usr/bin/foo a\\=b'), false)).toContain('/usr/bin/foo a\\=b')
  })
  it('always writes the timeout, as the default is 15 minutes on Debian and Ubuntu', () => {
    expect(generate(DEFAULTS)).toContain('timestamp_timeout=5')
  })
  it('needs commas between hosts, refuses ! and says when any arguments are allowed', () => {
    expect(check(one('/usr/bin/id', { hosts: 'web1 web2' })).some((x) => x.level === 'error')).toBe(true)
    expect(check(one('/usr/bin/id', { hosts: 'web1, web2' })).some((x) => x.level === 'error')).toBe(false)
    expect(check(one('!/usr/bin/su'))[0].msg).toContain('blocking a command with !')
    expect(say(rule('/usr/bin/id'))).toContain('with any arguments')
  })
})
