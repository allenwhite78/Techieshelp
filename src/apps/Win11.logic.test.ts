import { describe, expect, it } from 'vitest'
import { FLEET_SAMPLE, checkDevice, cpuSupport, parseFleet } from './Win11.logic'

describe('Windows 11 readiness', () => {
  it('Intel generations', () => {
    expect(cpuSupport('Intel(R) Core(TM) i5-7500 CPU @ 3.40GHz').ok).toBe(false)
    expect(cpuSupport('Intel Core i7-8650U').ok).toBe(true)
    expect(cpuSupport('11th Gen Intel(R) Core(TM) i5-1135G7 @ 2.40GHz').ok).toBe(true)
    expect(cpuSupport('Intel Core i7-7820HQ').ok).toBe(true)
    expect(cpuSupport('Intel Core Ultra 7 155H').ok).toBe(true)
    expect(cpuSupport('Intel Celeron J1900').ok).not.toBe(true)
  })
  it('AMD generations', () => {
    expect(cpuSupport('AMD Ryzen 5 1600').ok).toBe(false)
    expect(cpuSupport('AMD Ryzen 5 2500U').ok).toBe(false)
    expect(cpuSupport('AMD Ryzen 7 2700X').ok).toBe(true)
    expect(cpuSupport('AMD Ryzen 7 PRO 5850U').ok).toBe(true)
    expect(cpuSupport('Something odd').ok).toBeNull()
  })
  it('device verdicts', () => {
    expect(checkDevice({ name: 'a', cpu: 'Intel Core i5-10400', tpm: '2.0', secureBoot: 'Yes', ramGB: 8, diskGB: 256 }).verdict).toBe('ready')
    expect(checkDevice({ name: 'b', cpu: 'Intel Core i5-10400', tpm: '1.2', secureBoot: 'Yes', ramGB: 8, diskGB: 256 }).verdict).toBe('not-ready')
    expect(checkDevice({ name: 'c', cpu: 'Intel Core i5-10400', tpm: '2.0', secureBoot: 'No', ramGB: 8, diskGB: 256 }).verdict).toBe('check')
  })
  it('parses the fleet CSV', () => {
    const f = parseFleet(FLEET_SAMPLE)
    expect(f.devices).toHaveLength(7)
    expect(f.devices.map((d) => checkDevice(d).verdict)).toEqual(['not-ready', 'ready', 'check', 'not-ready', 'ready', 'not-ready', 'ready'])
    expect(parseFleet('Name,Foo\nx,y').error).toMatch(/CPU/)
    expect(parseFleet('Name,"CPU"\n"PC, 1","Intel Core i5-8400"').devices[0].name).toBe('PC, 1')
  })
  it('knows the Intel N-series on Microsoft’s 25H2 list', () => {
    expect(cpuSupport('Intel(R) Processor N100').ok).toBe(true)
    expect(cpuSupport('Intel(R) Celeron(R) N3350').ok).not.toBe(true)
  })
})
