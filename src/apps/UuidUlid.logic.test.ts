import { describe, expect, it } from 'vitest'
import { decode, formatUuid, ulid, uuidV4, uuidV7 } from './UuidUlid.logic'

const fixed = (byte: number) => (n: number) => new Uint8Array(n).fill(byte)

describe('UUID & ULID', () => {
  it('generates v4 with the right version and variant', () => {
    const u = uuidV4(fixed(0xff))
    expect(u).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff')
    expect(decode(uuidV4()).kind === 'uuid' && (decode(uuidV4()) as { version: number }).version).toBe(4)
  })
  it('generates and decodes v7 timestamps', () => {
    const ms = Date.UTC(2026, 11, 4, 12, 0, 0)
    const u = uuidV7(ms, fixed(0))
    expect(u).toBe('01a240ec-f200-7000-8000-000000000000')
    const d = decode(u)
    expect(d.kind === 'uuid' && d.version === 7 && d.time?.toISOString()).toBe('2026-12-04T12:00:00.000Z')
  })
  it('generates and decodes ULIDs', () => {
    const ms = Date.UTC(2026, 11, 4, 12, 0, 0)
    const id = ulid(ms, fixed(0))
    expect(id).toHaveLength(26)
    expect(id.endsWith('0000000000000000')).toBe(true)
    const d = decode(id.toLowerCase())
    expect(d.kind === 'ulid' && d.time.toISOString()).toBe('2026-12-04T12:00:00.000Z')
    expect(decode('01ARZ3NDEKTSV4RRFFQ69G5FAV')).toMatchObject({ kind: 'ulid', canonical: '01ARZ3NDEKTSV4RRFFQ69G5FAV' })
  })
  it('decodes v1 time and node, Microsoft GUIDs, nil and max', () => {
    const d = decode('{C232AB00-9414-11EC-B3C8-9F6BDECED846}')
    expect(d).toMatchObject({ kind: 'uuid', version: 1, variant: 'RFC 9562 (standard)' })
    expect(d.kind === 'uuid' && d.time?.toISOString()).toBe('2022-02-22T19:22:22.000Z')
    expect(decode('00000000-0000-0000-0000-000000000000')).toMatchObject({ versionName: 'Nil UUID (all zeros)' })
    expect(decode('urn:uuid:ffffffff-ffff-ffff-ffff-ffffffffffff')).toMatchObject({ variant: 'Max' })
    expect(decode('00020906-0000-0000-C000-000000000046')).toMatchObject({ variant: 'Microsoft (legacy GUID)' })
    expect(decode('not-a-uuid').kind).toBe('error')
    expect(decode('ILOU0000000000000000000000').kind).toBe('error')
  })
  it('formats', () => {
    const u = '0f8fad5b-d9cb-469f-a165-70867728950e'
    expect(formatUuid(u, 'braces')).toBe('{0f8fad5b-d9cb-469f-a165-70867728950e}')
    expect(formatUuid(u, 'nohyphens')).toBe('0f8fad5bd9cb469fa16570867728950e')
    expect(formatUuid(u, 'urn')).toBe('urn:uuid:0f8fad5b-d9cb-469f-a165-70867728950e')
  })
})
