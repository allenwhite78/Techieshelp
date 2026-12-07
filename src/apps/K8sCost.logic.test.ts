import { describe, expect, it } from 'vitest'
import { HOURS_PER_MONTH, KUBECTL, SAMPLE, allocate, parseCpu, parseMem, parseNamespaces, toCsv, type Spec } from './K8sCost.logic'

const simple: Spec = {
  currency: 'GBP', cpuShare: 50, idle: 'separate', spreadShared: false, controlPlane: 0,
  pools: [{ name: 'p', nodes: 1, vcpu: 10, memGiB: 10, hourly: 1000 / HOURS_PER_MONTH }],
  namespaces: [{ name: 'a', cpu: 4, memGiB: 2, shared: false }, { name: 'b', cpu: 1, memGiB: 3, shared: false }, { name: 'kube-system', cpu: 1, memGiB: 1, shared: true }],
}

describe('Kubernetes cost per namespace', () => {
  it('parses Kubernetes quantities', () => {
    expect(parseCpu('500m')).toBe(0.5)
    expect(parseCpu('2')).toBe(2)
    expect(parseMem('512Mi')).toBe(0.5)
    expect(parseMem('2Gi')).toBe(2)
    expect(parseMem('1073741824')).toBe(1)
    expect(parseMem('1G')).toBeCloseTo(0.931, 3)
  })
  it('parses pasted output, quoted or not', () => {
    const ns = parseNamespaces('"shop",8,16\nkube-system 500m 512Mi\nnamespace,cpu,mem\n\nbad')
    expect(ns).toEqual([{ name: 'shop', cpu: 8, memGiB: 16, shared: false }, { name: 'kube-system', cpu: 0.5, memGiB: 0.5, shared: true }])
  })
  it('prices CPU and memory from capacity and leaves idle separate', () => {
    const r = allocate(simple)
    expect(r.monthly).toBeCloseTo(1000)
    expect(r.perCore).toBeCloseTo(50)
    expect(r.perGiB).toBeCloseTo(50)
    expect(r.rows.find((x) => x.name === 'a')!.total).toBeCloseTo(300)
    expect(r.idle).toBeCloseTo(1000 - 300 - 200 - 100)
  })
  it('spreads shared services and idle capacity in proportion', () => {
    const r = allocate({ ...simple, spreadShared: true, idle: 'spread' })
    const a = r.rows.find((x) => x.name === 'a')!
    expect(a.sharedCost).toBeCloseTo(100 * 300 / 500)
    expect(r.rows.find((x) => x.name === 'kube-system')!.total).toBe(0)
    expect(r.rows.reduce((t, x) => t + x.total, 0)).toBeCloseTo(1000)
    expect(r.idle).toBe(0)
  })
  it('flags over-commitment, exports CSV and builds the kubectl command', () => {
    expect(allocate({ ...simple, namespaces: [{ name: 'x', cpu: 20, memGiB: 1, shared: false }] }).overcommitted).toBe(true)
    const sample = allocate(SAMPLE)
    expect(sample.overcommitted).toBe(false)
    expect(toCsv(SAMPLE).split('\r\n')[0]).toContain('Total per month (GBP)')
    expect(toCsv(SAMPLE)).toContain('(idle capacity)')
    expect(KUBECTL).toContain('group_by(.ns)')
  })
})
