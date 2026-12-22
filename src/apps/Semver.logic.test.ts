import { describe, expect, it } from 'vitest'
import { compare, desugared, explain, parseRange, parseVersion, satisfies } from './Semver.logic'

const v = (s: string) => parseVersion(s)!
const sat = (ver: string, r: string, inc = false) => satisfies(v(ver), parseRange(r), inc)
const de = (r: string) => desugared(parseRange(r))

describe('semver', () => {
  it('orders versions and pre-releases per semver 2.0', () => {
    const order = ['1.0.0-alpha', '1.0.0-alpha.1', '1.0.0-alpha.beta', '1.0.0-beta', '1.0.0-beta.2', '1.0.0-beta.11', '1.0.0-rc.1', '1.0.0']
    for (let i = 1; i < order.length; i++) expect(compare(v(order[i - 1]), v(order[i]))).toBe(-1)
    expect(parseVersion('1.2')).toBeNull()
    expect(parseVersion('v1.2.3+build.5')!.patch).toBe(3)
  })
  it('desugars caret ranges like npm', () => {
    expect(de('^1.2.3')).toBe('>=1.2.3 <2.0.0-0')
    expect(de('^0.2.3')).toBe('>=0.2.3 <0.3.0-0')
    expect(de('^0.0.3')).toBe('>=0.0.3 <0.0.4-0')
    expect(de('^1.2.x')).toBe('>=1.2.0 <2.0.0-0')
    expect(de('^0.0.x')).toBe('>=0.0.0 <0.1.0-0')
    expect(de('^0.x')).toBe('>=0.0.0 <1.0.0-0')
  })
  it('tilde, x-ranges, hyphens and operators', () => {
    expect(de('~1.2.3')).toBe('>=1.2.3 <1.3.0-0')
    expect(de('~1')).toBe('>=1.0.0 <2.0.0-0')
    expect(de('1.x')).toBe('>=1.0.0 <2.0.0-0')
    expect(de('*')).toBe('*')
    expect(de('1.2.3 - 2.3')).toBe('>=1.2.3 <2.4.0-0')
    expect(de('1.2 - 2.3.4')).toBe('>=1.2.0 <=2.3.4')
    expect(de('>1.2')).toBe('>=1.3.0')
    expect(de('<=1.2')).toBe('<1.3.0-0')
    expect(de('>= 1.0.0 < 2')).toBe('>=1.0.0 <2.0.0-0')
  })
  it('tests versions', () => {
    expect(sat('1.9.9', '^1.2.3')).toBe(true)
    expect(sat('2.0.0', '^1.2.3')).toBe(false)
    expect(sat('0.3.0', '^0.2.3')).toBe(false)
    expect(sat('1.2.9', '~1.2.3')).toBe(true)
    expect(sat('3.0.0', '^1.0.0 || ^3.0.0')).toBe(true)
  })
  it('pre-releases only match when opted in on the same tuple', () => {
    expect(sat('1.5.0-beta', '^1.2.3')).toBe(false)
    expect(sat('1.5.0-beta', '^1.2.3', true)).toBe(true)
    expect(sat('1.2.3-beta.4', '^1.2.3-beta.2')).toBe(true)
    expect(sat('2.0.0-rc.1', '^1.2.3')).toBe(false)
  })
  it('with pre-releases included, a partial version starts at its first pre-release, as npm does', () => {
    expect(sat('2.0.0-rc.1', '2.x', true)).toBe(true)
    expect(sat('2.0.0-rc.1', '^2.0.0', true)).toBe(false)
    expect(sat('2.0.0-rc.1', '1.x', true)).toBe(false)
  })
  it('refuses what npm refuses', () => {
    for (const bad of ['01.2.3', '1.2.3-01', '1.2.3-a..b']) expect(parseVersion(bad), bad).toBeNull()
    expect(parseVersion('1.2.3-01a')).not.toBeNull()
    expect('error' in parseRange('1.x.2')).toBe(true)
    expect(de('^1.x.2')).toBe('>=1.0.0 <2.0.0-0')
  })
  it('errors and explanations', () => {
    expect('error' in parseRange('^1.2.3.4')).toBe(true)
    expect('error' in parseRange('banana')).toBe(true)
    expect(explain(parseRange('^1.2.3'))).toMatch(/^at least 1\.2\.3 and below 2\.0\.0\./)
  })
})
