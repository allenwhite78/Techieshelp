import { describe, expect, it } from 'vitest'
import { audienceSentence, mapAudienceText } from './audiences'

describe('mapAudienceText', () => {
  it('maps common phrases', () => {
    expect(mapAudienceText('Sysadmins, cloud engineers').audiences).toEqual(['administrator', 'engineer'])
    expect(mapAudienceText('enterprise & solution architects').audiences).toEqual(['architect'])
    expect(mapAudienceText('security analysts & sysadmins').audiences).toEqual(['administrator', 'security'])
    expect(mapAudienceText('developers & DBAs').audiences).toEqual(['administrator', 'developer'])
    expect(mapAudienceText('IT leads').audiences).toEqual(['manager'])
    expect(mapAudienceText('sysadmins & support engineers').audiences).toEqual(['administrator'])
    expect(mapAudienceText('SREs & ops').audiences).toEqual(['engineer'])
  })
  it('reports what it cannot map instead of guessing', () => {
    expect(mapAudienceText('makers & smart home builders')).toEqual({ audiences: [], unmapped: ['makers', 'smart home builders'] })
    expect(mapAudienceText('everyone in IT').unmapped).toEqual(['everyone in it'])
    expect(mapAudienceText('hiring managers & candidates')).toEqual({ audiences: ['manager'], unmapped: ['candidates'] })
  })
})

describe('audienceSentence', () => {
  it('lists in the fixed order', () => {
    expect(audienceSentence(['security', 'architect'])).toBe('Architects and security teams')
    expect(audienceSentence(['manager'])).toBe('IT managers')
    expect(audienceSentence([])).toBe('')
  })
})

describe('mapAudienceText carries the noun forward', () => {
  it('reads "network & cloud engineers" as two kinds of engineer', () => {
    expect(mapAudienceText('network & cloud engineers')).toEqual({ audiences: ['engineer'], unmapped: [] })
    expect(mapAudienceText('M365 & identity admins')).toEqual({ audiences: ['administrator'], unmapped: [] })
    expect(mapAudienceText('SOC analysts').audiences).toEqual(['security'])
  })
})

import { audienceChip } from './audiences'
describe('audienceChip', () => {
  it('reads naturally', () => {
    expect(audienceChip(['architect', 'manager'])).toBe('For architects and IT managers')
    expect(audienceChip(['manager'])).toBe('For IT managers')
    expect(audienceChip([])).toBe('')
  })
})
