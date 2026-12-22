import { describe, expect, it } from 'vitest'
import { DEFAULTS, PROXMOX_EUR, WS_DATACENTER_16, calculate, cheapest, vmwareCores, windowsCoresPerHost } from './VmwareExit.logic'

describe('VMware exit calculator', () => {
  it('leaves the withdrawn 72-core minimum off unless asked', () => {
    // One 16-core host is billed for 16 cores, not 72.
    expect(vmwareCores({ ...DEFAULTS, hosts: 1, cpusPerHost: 1, coresPerCpu: 16 })).toMatchObject({ billable: 16, reason: '' })
  })
  it('applies the 16-core-per-CPU and 72-core minimums', () => {
    expect(vmwareCores({ ...DEFAULTS, hosts: 2, cpusPerHost: 1, coresPerCpu: 8, min72: false })).toMatchObject({ physical: 16, billable: 32, reason: '16-core minimum per CPU' })
    expect(vmwareCores({ ...DEFAULTS, hosts: 2, cpusPerHost: 1, coresPerCpu: 8, min72: true })).toMatchObject({ billable: 72, reason: '72-core minimum order' })
    expect(vmwareCores({ ...DEFAULTS, hosts: 6, cpusPerHost: 2, coresPerCpu: 24 })).toMatchObject({ physical: 288, billable: 288, reason: '' })
  })
  it('prices VMware from list, quote and discount', () => {
    const base = { ...DEFAULTS, hosts: 4, cpusPerHost: 2, coresPerCpu: 16, years: 3 } // 128 cores
    expect(calculate({ ...base, bundle: 'vcf' })[0].lines[0].amount).toBe(128 * 350 * 3)
    expect(calculate({ ...base, bundle: 'vvf', vmwareDiscount: 20 })[0].lines[0].amount).toBeCloseTo(128 * 135 * 0.8 * 3, 6)
    expect(calculate({ ...base, vmwarePrice: 200 })[0].lines[0].amount).toBe(128 * 200 * 3)
  })
  it('licenses Windows Server by core with 8-per-CPU and 16-per-host minimums', () => {
    expect(windowsCoresPerHost({ ...DEFAULTS, cpusPerHost: 1, coresPerCpu: 4 })).toBe(16)
    expect(windowsCoresPerHost({ ...DEFAULTS, cpusPerHost: 2, coresPerCpu: 6 })).toBe(16)
    expect(windowsCoresPerHost({ ...DEFAULTS, cpusPerHost: 2, coresPerCpu: 24 })).toBe(48)
    const hv = calculate({ ...DEFAULTS, windowsOwned: false, hosts: 1, cpusPerHost: 2, coresPerCpu: 16, saPct: 0 })[1]
    expect(hv.lines[0].amount).toBeCloseTo(2 * WS_DATACENTER_16, 6)
    expect(calculate({ ...DEFAULTS, windowsOwned: true })[1].lines[0].amount).toBe(0)
  })
  it('prices Proxmox per socket in euros converted to USD', () => {
    const px = calculate({ ...DEFAULTS, hosts: 3, cpusPerHost: 2, years: 1, proxmoxTier: 'basic', eurToUsd: 1 })[2]
    expect(px.lines[0].amount).toBe(6 * PROXMOX_EUR.basic)
  })
  it('right-sizes cloud vCPUs and skips hardware costs', () => {
    const cl = calculate({ ...DEFAULTS, vcpus: 100, rightsizePct: 50, cloudVcpuMonth: 10, years: 1, storageTb: 0 })[3]
    expect(cl.lines[0].amount).toBe(50 * 10 * 12)
    expect(cl.lines.some((l) => l.label.startsWith('Hardware'))).toBe(false)
  })
  it('separates one-off from yearly costs and finds the cheapest', () => {
    const opts = calculate(DEFAULTS)
    const vm = opts[0]
    expect(vm.oneOff).toBe(0)
    expect(vm.perYear).toBeCloseTo(vm.total / DEFAULTS.years, 6)
    expect(opts[2].oneOff).toBeGreaterThan(0)
    expect(cheapest(opts).total).toBe(Math.min(...opts.map((o) => o.total)))
  })
})
