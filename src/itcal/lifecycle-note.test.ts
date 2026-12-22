import { describe, expect, it } from 'vitest'
import { mergeCalendar } from './data'
import { reportMarkdown, workbookSheets, type ExportContext } from './export/content'
import { parseImport, undatedProducts } from './logic'
import { productLifecycle } from './mcp'
import { lifecycleNoteProblems, type ItEvent, type LifecycleNote, type ProductInfo } from './model'

const note: LifecycleNote = { text: 'Contoso publishes no end dates. Only the latest release gets fixes.', source: 'https://contoso.example/support', lastChecked: '2026-12-22' }
const proxy: ProductInfo = { id: 'contoso-proxy', name: 'Contoso Proxy', vendor: 'Contoso', category: 'networking', cycles: [], lifecycleNote: note }
const other: ProductInfo = { id: 'fabrikam-certs', name: 'Fabrikam Certs', vendor: 'Fabrikam', category: 'security', cycles: [], lifecycleNote: note }
const os: ProductInfo = { id: 'contoso-os', name: 'Contoso OS', vendor: 'Contoso', category: 'linux', cycles: [{ id: '1', label: '1' }] }
const end: ItEvent = { id: 'contoso-os/1/end-of-support', product: 'contoso-os', cycle: '1', vendor: 'Contoso', category: 'linux', kind: 'ends', milestone: 'end-of-support', date: '2027-03-31', precision: 'day', certainty: 'confirmed', source: 'https://contoso.example/os', lastChecked: '2026-12-01', origin: { type: 'curated', by: 'test' } }
const none = { q: '', categories: [], kinds: [], stackOnly: false }
const stack = { id: 's', name: 'My stack', items: [{ product: 'contoso-proxy' }], createdAt: '', updatedAt: '' }

describe('products with no published end dates', () => {
  it('pass the accuracy gate only with our words, an https source and a real date', () => {
    expect(lifecycleNoteProblems(note)).toEqual([])
    expect(lifecycleNoteProblems({ text: ' ', source: 'http://contoso.example', lastChecked: 'soon' })).toHaveLength(3)
    expect(lifecycleNoteProblems({ ...note, text: 'x'.repeat(401) })).toHaveLength(1)
  })
  it('join the calendar with no dates, and add their note to a product the import already lists', () => {
    const imported: ProductInfo = { ...proxy, lifecycleNote: undefined, eolPage: 'https://endoflife.date/contoso-proxy' }
    const { data } = mergeCalendar({ events: [end], products: [os, imported] }, [], [], [proxy, other])
    expect(data.products.map((p) => p.id)).toEqual(['contoso-os', 'contoso-proxy', 'fabrikam-certs'])
    expect(data.products[1]).toMatchObject({ eolPage: imported.eolPage, lifecycleNote: note })
    expect(data.events).toHaveLength(1)
  })
  it('are found by the same search, category and stack filters, and stay folded away otherwise', () => {
    const all = [os, other, proxy]
    const ids = (f: Partial<typeof none>, s?: typeof stack) => { const r = undatedProducts(all, { ...none, ...f } as never, s); return [r.list.map((p) => p.id), r.open] }
    expect(ids({})).toEqual([['contoso-proxy', 'fabrikam-certs'], false])
    expect(ids({ q: 'fabrikam cert' })).toEqual([['fabrikam-certs'], true])
    expect(ids({ categories: ['networking'] as never })).toEqual([['contoso-proxy'], true])
    expect(ids({ kinds: ['arrives'] as never })).toEqual([[], false])
    expect(ids({ stackOnly: true }, stack)).toEqual([['contoso-proxy'], true])
    // One of yours opens the list, and comes first.
    expect(ids({}, { ...stack, items: [{ product: 'fabrikam-certs' }] })).toEqual([['fabrikam-certs', 'contoso-proxy'], true])
  })
  it('match a pasted list', () => {
    expect(parseImport('Contoso Proxy, 2.8', all3()).matched.map((m) => m.product)).toEqual(['contoso-proxy'])
  })
  it('are explained in the report, the workbook and the MCP answer, with the source', () => {
    const ctx: ExportContext = { title: 'My stack', events: [end], products: new Map(all3().map((p) => [p.id, p])), today: '2026-12-22', deadlineLabel: 'end of support', filters: 'All', register: [{ item: { product: 'contoso-os', cycle: '1' }, e: end }, { item: { product: 'contoso-proxy' } }] }
    const md = reportMarkdown(ctx)
    expect(md).toContain('## No published end dates')
    expect(md).toContain(`| Contoso Proxy | ${note.text} [Source](${note.source}) | 22 December 2026 |`)
    expect(md).not.toContain('Fabrikam')
    const sheets = workbookSheets(ctx)
    expect(sheets.find((s) => s.name === 'No end dates')?.rows).toEqual([['Contoso Proxy', note.text, { link: note.source }, { date: note.lastChecked }]])
    expect(sheets.find((s) => s.name === 'My stack')?.rows[1]).toEqual(expect.arrayContaining(['No end dates published', { link: note.source }]))
    expect(reportMarkdown({ ...ctx, register: undefined })).not.toContain('No published end dates')
    const data = { events: [end], products: all3(), generatedAt: '2026-12-22T00:00:00Z' }
    expect(productLifecycle(data, 'contoso proxy', '2026-12-22')).toMatch(/no published end dates\. Contoso publishes.*Source: https:\/\/contoso\.example\/support \(checked 2026-12-22\)/)
    expect(productLifecycle(data, 'contoso os', '2026-12-22')).not.toContain('no published')
  })
})

function all3() { return [os, proxy, other] }
