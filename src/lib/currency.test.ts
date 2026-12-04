import { describe, expect, it } from 'vitest'
import { FALLBACK_RATES, formatMoney, fromUsd, parseEcbXml, usdRate } from './currency'

describe('currency', () => {
  it('converts USD via EUR cross rates', () => {
    expect(usdRate('USD')).toBe(1)
    expect(usdRate('EUR')).toBeCloseTo(1 / 1.0856, 6)
    expect(fromUsd(22, 'GBP')).toBeCloseTo(22 * (0.83385 / 1.0856), 6)
  })
  it('uses an override rate when given', () => {
    expect(fromUsd(10, 'GBP', FALLBACK_RATES, 0.8)).toBe(8)
    expect(fromUsd(10, 'USD', FALLBACK_RATES, 0.8)).toBe(10)
  })
  it('formats with the right symbol and decimals', () => {
    expect(formatMoney(1234.5, 'GBP')).toBe('£1,234.50')
    expect(formatMoney(1234.5, 'USD')).toBe('$1,234.50')
    expect(formatMoney(1234.4, 'JPY')).toMatch(/1,234/)
  })
  it('parses the ECB daily XML', () => {
    const xml = `<Cube><Cube time='2026-12-03'><Cube currency='USD' rate='1.09'/><Cube currency='GBP' rate='0.84'/></Cube></Cube>`
    expect(parseEcbXml(xml)).toEqual({ date: '2026-12-03', source: 'European Central Bank reference rates', perEur: { EUR: 1, USD: 1.09, GBP: 0.84 } })
    expect(parseEcbXml('<html>nope</html>')).toBeNull()
  })
})
