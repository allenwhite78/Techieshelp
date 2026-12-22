import { describe, expect, it } from 'vitest'
import { decode, digest, encode, extractHash, guessAlgo, md5 } from './Hash.logic'

const b = (s: string) => new TextEncoder().encode(s)

describe('hash and encoding suite', () => {
  it('computes MD5 test vectors (RFC 1321)', () => {
    expect(md5(b(''))).toBe('d41d8cd98f00b204e9800998ecf8427e')
    expect(md5(b('abc'))).toBe('900150983cd24fb0d6963f7d28e17f72')
    expect(md5(b('The quick brown fox jumps over the lazy dog'))).toBe('9e107d9d372bb6826bd81d3542a419d6')
    expect(md5(b('a'.repeat(1000)))).toBe('cabe45dcc9ae5b66ba86600cca6b8ba8')
  })
  it('computes SHA hashes via Web Crypto', async () => {
    expect(await digest('SHA-256', b('abc'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    expect(await digest('SHA-1', b('abc'))).toBe('a9993e364706816aba3e25717850c26c9cd0d89d')
  })
  it('recognises and extracts checksums', () => {
    expect(guessAlgo('a'.repeat(64))).toBe('SHA-256')
    expect(guessAlgo('xyz')).toBeNull()
    expect(extractHash('SHA256 (ubuntu.iso) = ' + 'AB'.repeat(32))).toBe('ab'.repeat(32))
    expect(extractHash('d41d8cd98f00b204e9800998ecf8427e  empty.txt')).toBe('d41d8cd98f00b204e9800998ecf8427e')
  })
  it('round-trips encodings, including UTF-8', () => {
    for (const c of ['base64', 'base64url', 'url', 'hex', 'html'] as const) {
      const s = 'Zoë <a href="x">?&é</a> ✓'
      const r = decode(c, encode(c, s))
      expect(r).toEqual({ ok: true, value: s })
    }
    expect(encode('base64', 'hi')).toBe('aGk=')
    expect(decode('hex', '48:65:6c:6c:6f')).toEqual({ ok: true, value: 'Hello' })
    expect(decode('base64', '***').ok).toBe(false)
    expect(decode('url', '%E0%A4%A').ok).toBe(false)
  })
  it('encodes long text without overflowing the stack', () => {
    const long = 'é'.repeat(300_000)
    const d = decode('base64', encode('base64', long))
    expect(d.ok && d.value === long).toBe(true)
  })
})
