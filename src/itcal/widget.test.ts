import { describe, expect, it } from 'vitest'
import { calendarData } from './data'
import { WIDGET_DEFAULTS, parseWidget, widgetEvents, widgetQuery, widgetTitle } from './widget'

const data = calendarData(new Date('2026-12-14T00:00:00Z'))
const ids = new Set(data.products.map((p) => p.id))

describe('IT Calendar widget', () => {
  it('drops unknown values and clamps numbers', () => {
    const o = parseWidget({ category: 'windows-server,<script>,own', products: 'windows-server,nope', kinds: 'ends,own,bogus', n: '999', days: '-4', expected: 'yes' }, ids)
    expect(o).toEqual({ categories: ['windows-server'], products: ['windows-server'], kinds: ['ends'], n: 20, days: 7, expected: false })
    expect(parseWidget({}, ids)).toEqual(WIDGET_DEFAULTS)
    expect(parseWidget({ n: ['3', '9'] }, ids).n).toBe(3)
  })
  it('round-trips through the query string, defaults left out', () => {
    expect(widgetQuery(WIDGET_DEFAULTS)).toBe('')
    const o = { ...WIDGET_DEFAULTS, categories: ['databases' as const], kinds: ['ends' as const, 'arrives' as const], n: 8 }
    const q = widgetQuery(o, 'dark')
    expect(q).toBe('category=databases&kinds=ends,arrives&n=8&theme=dark')
    expect(parseWidget(Object.fromEntries(new URLSearchParams(q)), ids)).toEqual(o)
  })
  it('lists the next dates in order, never past ones or unconfirmed by default', () => {
    const { shown, total } = widgetEvents(data, { ...WIDGET_DEFAULTS, n: 10, days: 1830 }, '2026-12-14')
    expect(shown.length).toBe(10)
    expect(total).toBeGreaterThanOrEqual(10)
    expect(shown.every((e, i) => e.date >= '2026-12-14' && e.certainty !== 'expected' && e.kind === 'ends' && (i === 0 || shown[i - 1]!.date <= e.date))).toBe(true)
  })
  it('titles the list from validated values', () => {
    expect(widgetTitle({ ...WIDGET_DEFAULTS, products: ['windows-server'] }, () => 'Windows Server')).toBe('Upcoming dates: Windows Server')
    expect(widgetTitle(WIDGET_DEFAULTS, () => '')).toBe('Upcoming end-of-support dates')
  })
})
