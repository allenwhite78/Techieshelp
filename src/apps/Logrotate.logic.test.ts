import { describe, expect, it } from 'vitest'
import { DEFAULTS, PRESETS, check, generate } from './Logrotate.logic'

describe('logrotate generator', () => {
  it('builds an Nginx config with sharedscripts and a reload', () => {
    const c = generate(DEFAULTS)
    expect(c).toMatch(/^# \/etc\/logrotate\.d\/nginx\n\/var\/log\/nginx\/\*\.log \{/)
    expect(c).toContain('    # rotate every day\n    daily\n')
    expect(generate(DEFAULTS, false)).not.toContain('#  ')
    expect(generate(DEFAULTS, false).split('\n').filter((l) => l.includes('#') && !l.startsWith('#'))).toEqual([])
    expect(c).toContain('create 0640 www-data adm')
    expect(c).toContain('sharedscripts')
    expect(c).toMatch(/postrotate\n {8}\[ -s \/run\/nginx\.pid \] && kill -USR1 "\$\(cat \/run\/nginx\.pid\)"\n {4}endscript\n\}/)
    expect(check(DEFAULTS).filter((x) => x.level === 'error')).toEqual([])
  })
  it('size-based and maxsize', () => {
    expect(generate({ ...DEFAULTS, frequency: 'size', size: '100M' })).toMatch(/size 100M/)
    expect(generate({ ...DEFAULTS, size: '1G' })).toMatch(/maxsize 1G/)
  })
  it('every preset is valid', () => {
    for (const [k, p] of Object.entries(PRESETS)) expect(check({ ...DEFAULTS, ...p.inputs }).filter((x) => x.level === 'error'), k).toEqual([])
  })
  it('flags common mistakes', () => {
    const msgs = check({ ...DEFAULTS, paths: 'var/log/x.log\n/var/log/app/*', size: '10MB', su: 'root' }).map((x) => x.msg).join('\n')
    expect(msgs).toMatch(/absolute path/)
    expect(msgs).toMatch(/already-rotated/)
    expect(msgs).toMatch(/Size like/)
    expect(msgs).toMatch(/user and a group/)
  })
  it('gives size-based rotations a name that can’t repeat within a day', () => {
    expect(generate({ ...DEFAULTS, size: '100M' })).toContain('dateformat -%Y%m%d-%s')
    expect(generate(DEFAULTS)).toMatch(/dateformat -%Y%m%d\n/)
  })
  it('warns when su can’t create the new file', () => {
    expect(check({ ...DEFAULTS, su: 'myapp myapp' }).some((x) => /can’t create/.test(x.msg))).toBe(true)
    expect(check({ ...DEFAULTS, su: 'www-data adm' }).some((x) => /can’t create/.test(x.msg))).toBe(false)
  })
})
