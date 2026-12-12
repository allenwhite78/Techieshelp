import { describe, expect, it } from 'vitest'
import { SIZES } from './VmSizes.data'
import { familyFor, matches, parseName } from './VmSizes.logic'

const q = { vcpu: 4, mem: 16, family: 'any' as const, arch: 'any' as const, burstable: false }

describe('VM size converter', () => {
  it('has unique, sensible sizes', () => {
    expect(new Set(SIZES.map((s) => s.name)).size).toBe(SIZES.length)
    expect(SIZES.find((s) => s.name === 'm7i.12xlarge')).toMatchObject({ vcpu: 48, mem: 192 })
    expect(SIZES.find((s) => s.name === 'Standard_F72s_v2')).toMatchObject({ vcpu: 72, mem: 144 })
    expect(SIZES.find((s) => s.name === 'n2-highcpu-8')).toMatchObject({ vcpu: 8, mem: 8 })
  })
  it('finds exact matches first, excluding burstable unless asked', () => {
    expect(matches(q, 'aws')[0].name).toBe('m7i.xlarge')
    expect(matches(q, 'azure')[0].name).toBe('Standard_D4s_v5')
    expect(matches(q, 'gcp')[0].name).toBe('e2-standard-4')
    expect(matches(q, 'aws').some((m) => m.family === 'burstable')).toBe(false)
    expect(matches({ ...q, burstable: true }, 'aws').some((m) => m.name === 't3.xlarge')).toBe(true)
    expect(matches({ ...q, arch: 'arm' }, 'aws')[0].name).toBe('m7g.xlarge')
  })
  it('rounds up rather than down', () => {
    const m = matches({ ...q, vcpu: 6, mem: 20 }, 'azure')[0]
    expect(m.name).toBe('Standard_D8s_v5')
    expect(m.fits).toBe(true)
    expect(m.delta).toBe('+2 vCPU, +12 GiB')
  })
  it('respects the workload family', () => {
    expect(matches({ ...q, mem: 32, family: 'memory' }, 'gcp')[0].name).toBe('n2-highmem-4')
    expect(familyFor(8, 16)).toBe('compute')
    expect(familyFor(4, 32)).toBe('memory')
  })
  it('parses instance names', () => {
    expect(parseName('m7i.xlarge')).toMatchObject({ exact: true, vcpu: 4 })
    expect(parseName('D4s_v5')).toMatchObject({ exact: true, name: 'Standard_D4s_v5' })
    expect(parseName('m5.2xlarge')).toMatchObject({ vcpu: 8, mem: 32, family: 'general', cloud: 'aws', exact: false })
    expect(parseName('r6g.large')).toMatchObject({ vcpu: 2, mem: 16, arch: 'arm' })
    expect(parseName('Standard_E16ds_v4')).toMatchObject({ vcpu: 16, mem: 128, family: 'memory' })
    expect(parseName('n1-standard-4')).toMatchObject({ vcpu: 4, mem: 15, cloud: 'gcp' })
    expect(parseName('banana')).toBeNull()
  })
})

describe('size table corrections (tool audit, 11 Dec 2026)', () => {
  it('n2-highmem-128 has 864 GB, as Google lists it, not 8 GB per vCPU', async () => {
    const { SIZES } = await import('./VmSizes.data')
    expect(SIZES.find((s) => s.name === 'n2-highmem-128')).toMatchObject({ vcpu: 128, mem: 864 })
    expect(SIZES.find((s) => s.name === 'n2-highmem-96')).toMatchObject({ vcpu: 96, mem: 768 })
  })
})
