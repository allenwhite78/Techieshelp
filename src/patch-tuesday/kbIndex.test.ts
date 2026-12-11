import { describe, expect, it } from 'vitest'
import { kbIndex, productName } from './view'
import type { PatchRelease, Update } from './types'

const u = (o: Partial<Update>): Update => ({
  family: 'windows-11', version: 'Windows 11, version 24H2', kb: 'KB5136059', kind: 'Security update', build: '10.0.26100.1', restart: 'Yes',
  kbUrl: 'https://support.microsoft.com/help/5136059', catalogUrl: null, cveCount: 50, exploitedCount: 1, releaseTitle: null,
  prerequisites: [], channels: ['Windows Update'], knownIssueIds: [], lifecycle: null, sharedKb: false, ...o,
}) as Update

describe('Patch Tuesday KB index', () => {
  it('lists each KB once, merging the versions that share it', () => {
    const r = { updates: [
      u({}),
      u({ version: 'Windows 11, version 25H2', build: '10.0.26200.1', knownIssueIds: ['ki1'] }),
      u({ family: 'windows-server', version: 'Windows Server 2025', kb: 'KB5136060' }),
      u({ kb: null, version: 'Windows 11, version 23H2' }),
    ] } as unknown as PatchRelease
    const k = kbIndex(r)
    expect(k.map((x) => x.kb)).toEqual(['KB5136059', 'KB5136060'])
    expect(k[0].id).toBe('kb5136059')
    expect(k[0].products).toHaveLength(2)
    expect(k[0].knownIssueIds).toEqual(['ki1'])
  })

  it("doesn't repeat the product name", () => {
    expect(productName({ label: 'Windows 11', version: 'Windows 11, version 24H2' })).toBe('Windows 11, version 24H2')
    expect(productName({ label: 'Office', version: '2021' })).toBe('Office 2021')
  })
})
