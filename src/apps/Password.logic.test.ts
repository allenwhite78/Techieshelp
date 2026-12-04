import { describe, expect, it } from 'vitest'
import { apiKey, passphrase, password, passwordEntropy, phraseEntropy, randomInt, strength, uuidV4, uuidV7 } from './Password.logic'
import { WORDS } from './Password.words'

describe('password and key generator', () => {
  it('has a clean word list', () => {
    expect(WORDS.length).toBeGreaterThan(500)
    expect(new Set(WORDS).size).toBe(WORDS.length)
    for (const w of WORDS) expect(w).toMatch(/^[a-z]{3,9}$/)
  })
  it('draws unbiased integers in range', () => {
    const seen = new Set<number>()
    for (let i = 0; i < 2000; i++) { const v = randomInt(6); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(6); seen.add(v) }
    expect(seen.size).toBe(6)
  })
  it('includes every chosen group and honours length', () => {
    const o = { length: 20, lower: true, upper: true, digits: true, symbols: true, noAmbiguous: true }
    for (let i = 0; i < 50; i++) {
      const p = password(o)
      expect(p).toHaveLength(20)
      expect(p).toMatch(/[a-z]/); expect(p).toMatch(/[A-Z]/); expect(p).toMatch(/\d/); expect(p).toMatch(/[^A-Za-z0-9]/)
      expect(p).not.toMatch(/[Il1O0o]/)
    }
    expect(password({ ...o, lower: false, upper: false, digits: false, symbols: false })).toBe('')
  })
  it('estimates entropy', () => {
    expect(passwordEntropy({ length: 16, lower: true, upper: true, digits: true, symbols: false, noAmbiguous: false })).toBe(Math.floor(16 * Math.log2(62)))
    expect(phraseEntropy({ words: 6, separator: '-', capitalise: false, addNumber: false })).toBe(Math.floor(6 * Math.log2(WORDS.length)))
    expect(strength(40).tone).toBe('bad')
    expect(strength(128).label).toBe('Very strong')
  })
  it('builds passphrases', () => {
    const p = passphrase({ words: 5, separator: '-', capitalise: true, addNumber: true })
    expect(p.split('-')).toHaveLength(6)
    expect(p).toMatch(/^[A-Z][a-z]+-/)
  })
  it('makes API keys and UUIDs', () => {
    expect(apiKey(32, 'hex', 'sk_live')).toMatch(/^sk_live_[0-9a-f]{64}$/)
    expect(apiKey(32, 'base64url', '')).toMatch(/^[\w-]{43}$/)
    expect(apiKey(32, 'base62', 'th')).toMatch(/^th_[A-Za-z0-9]{43}$/)
    expect(uuidV4()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    const v7 = uuidV7(Date.UTC(2026, 11, 4))
    expect(v7).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab]/)
    expect(parseInt(v7.replace(/-/g, '').slice(0, 12), 16)).toBe(Date.UTC(2026, 11, 4))
  })
})
