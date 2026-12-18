import { describe, expect, it } from 'vitest'
import { AZURE_BAD_ICONS, AZURE_DIRECTORY_MISSING, AZURE_GROUP_MISMATCH, AZURE_ROWS, azureServices } from './azure-services'

describe('R4b Azure services', () => {
  it('has a row for every product in Microsoft’s directory', () => {
    expect(AZURE_DIRECTORY_MISSING).toEqual([])
  })
  it('puts each product in one of Microsoft’s own groups for it', () => {
    expect(AZURE_GROUP_MISMATCH).toEqual([])
  })
  it('only uses icons we ship', () => {
    expect(AZURE_BAD_ICONS).toEqual([])
  })
  it('has unique row ids and a source on every row', () => {
    const ids = azureServices.items.map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(azureServices.items.filter((i) => !(i.src ?? []).length).map((i) => i.id)).toEqual([])
  })
  it('gives every lifecycle line a date and a source from Microsoft', () => {
    for (const [, name, , o] of AZURE_ROWS) {
      if (!o.life) continue
      expect(o.life.src.length, name).toBeGreaterThan(0)
      if (!o.life.text.startsWith('Preview')) expect(o.life.text, name).toMatch(/\d{1,2} [A-Z][a-z]+ 20\d\d/)
    }
  })
})
