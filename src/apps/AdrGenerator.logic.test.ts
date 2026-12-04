import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, adrId, completeness, filename, slugify, toMadr, toNygard } from './AdrGenerator.logic'

describe('ADR generator', () => {
  it('names files and ids', () => {
    expect(adrId(7)).toBe('ADR-0007')
    expect(filename(SAMPLE)).toBe('0007-use-postgresql-for-the-order-service.md')
    expect(slugify('Café & “Quotes”!')).toBe('cafe-quotes')
    expect(slugify('')).toBe('decision')
  })
  it('writes MADR with front matter, chosen option and pros/cons', () => {
    const md = toMadr(SAMPLE)
    expect(md).toMatch(/^---\nstatus: accepted\ndate: 2026-12-04/)
    expect(md).toContain('# ADR-0007: Use PostgreSQL for the order service')
    expect(md).toContain('Chosen option: **Amazon RDS for PostgreSQL**, because RDS for PostgreSQL')
    expect(md).toContain('### Amazon DynamoDB')
    expect(md).toContain('- Bad, because need to migrate stored procedures')
  })
  it('writes Nygard format', () => {
    const md = toNygard(SAMPLE)
    expect(md).toContain('# 7. Use PostgreSQL for the order service')
    expect(md).toContain('## Status\n\nAccepted')
    expect(md).toContain('We will use Amazon RDS for PostgreSQL.')
  })
  it('handles an empty record without crashing', () => {
    expect(toMadr(EMPTY)).toContain('Untitled decision')
    expect(toNygard(EMPTY)).toContain('_Not decided yet._')
  })
  it('scores completeness', () => {
    expect(completeness(SAMPLE).score).toBe(100)
    const c = completeness(EMPTY)
    expect(c.score).toBe(0)
    expect(c.missing).toContain('at least two options')
  })
})
