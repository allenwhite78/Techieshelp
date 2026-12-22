import { describe, expect, it } from 'vitest'
import { axis, change, grainFor, pageType, presetRange, previousRange, referrerGroup, shape, type Raw } from './dashboard'

const studios = new Set(['/studio', '/diagram-studio', '/studio/cloud-costs', '/apps/cloud-cost-explorer', '/document-studio', '/apps/compare-documents'])

describe('site stats dashboard', () => {
  it('works out ranges, the period before and the grain', () => {
    expect(presetRange('7d', '2026-12-21')).toEqual({ from: '2026-12-15', to: '2026-12-21' })
    expect(presetRange('12m', '2026-12-21')).toEqual({ from: '2026-01-01', to: '2026-12-21' })
    expect(previousRange({ from: '2026-12-15', to: '2026-12-21' })).toEqual({ from: '2026-12-08', to: '2026-12-14' })
    expect(previousRange({ from: '2026-03-01', to: '2026-03-31' })).toEqual({ from: '2026-01-29', to: '2026-02-28' })
    expect(grainFor(presetRange('90d', '2026-12-21'))).toBe('day')
    expect(grainFor(presetRange('12m', '2026-12-21'))).toBe('month')
    expect(axis({ from: '2026-02-27', to: '2026-03-02' }, 'day')).toEqual(['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02'])
    expect(axis({ from: '2026-11-15', to: '2027-01-02' }, 'month')).toEqual(['2026-11-01', '2026-12-01', '2027-01-01'])
  })
  it('sorts pages into types, with studio landing pages under /apps/ counted as studios', () => {
    expect(pageType('/apps/subnet-calculator', studios)).toBe('tools')
    expect(pageType('/apps/cloud-cost-explorer', studios)).toBe('studios')
    expect(pageType('/apps/compare-documents', studios)).toBe('studios')
    expect(pageType('/studio/it-calendar', studios)).toBe('studios')
    expect(pageType('/guides/x', studios)).toBe('guides')
    expect(pageType('/walkthroughs/x', studios)).toBe('walkthroughs')
    expect(pageType('/reference/aws-azure', studios)).toBe('reference')
    expect(pageType('/end-of-support/vcenter', studios)).toBe('end-of-support')
    expect(pageType('/this-month-in-it', studios)).toBe('end-of-support')
    expect(pageType('/', studios)).toBe('other')
  })
  it('groups referrers, with AI assistants (including Gemini on google.com) before search engines', () => {
    expect(referrerGroup('chatgpt.com')).toBe('ai')
    expect(referrerGroup('www.perplexity.ai')).toBe('ai')
    expect(referrerGroup('gemini.google.com')).toBe('ai')
    expect(referrerGroup('www.google.co.uk')).toBe('search')
    expect(referrerGroup('duckduckgo.com')).toBe('search')
    expect(referrerGroup('notgoogle.com')).toBe('other')
    expect(referrerGroup('reddit.com')).toBe('other')
    // Search Console, not a search.
    expect(referrerGroup('search.google.com')).toBe('other')
  })
  it('describes changes plainly', () => {
    expect(change(112, 100)).toBe('+12%')
    expect(change(92, 100)).toBe('−8%')
    expect(change(5, 0)).toBe('new')
    expect(change(0, 0)).toBe('no change')
    expect(change(100, 100)).toBe('no change')
  })
  it('shapes the results: zero-filled series lined up with the period before, totals, types and groups', () => {
    const raw: Raw = {
      range: { from: '2026-12-19', to: '2026-12-21' }, previous: { from: '2026-12-16', to: '2026-12-18' }, grain: 'day',
      series: [{ at: '2026-12-19', views: 10, visitors: 4 }, { at: '2026-12-21', views: 6, visitors: 3 }],
      previousSeries: [{ at: '2026-12-16', views: 5, visitors: 2 }],
      pages: [{ path: '/guides/a', views: 9, visitors: 4 }, { path: '/apps/cloud-cost-explorer', views: 4, visitors: 2 }, { path: '/apps/x', views: 3, visitors: 1 }],
      previousPages: [{ path: '/guides/a', views: 3, visitors: 1 }],
      dims: [
        { dim: 'referrer', value: 'chatgpt.com', views: 3, visitors: 2 }, { dim: 'referrer', value: 'www.google.com', views: 5, visitors: 3 }, { dim: 'referrer', value: '(other)', views: 1, visitors: 1 },
        { dim: 'device', value: 'desktop', views: 12, visitors: 5 }, { dim: '404', value: '/nope', views: 2, visitors: 1 },
      ],
      events: [{ path: '/studio/cloud-costs', event: 'cost_new_month_imported', count: 2, visitors: null, partial: true }, { path: '/studio/cloud-costs', event: 'cost_sql_run', count: 5, visitors: 2, partial: false }, { path: '/apps/x', event: 'app_use', count: 3, visitors: 1, partial: false }],
      landings: [{ source: 'ai', path: '/apps/cloud-cost-explorer', views: 2, visitors: 2 }, { source: 'google', path: '/guides/a', views: 5, visitors: 3 }],
      landingTotals: [{ source: 'google', views: 5, visitors: 3 }, { source: 'ai', views: 2, visitors: 2 }],
      dailyFrom: '2026-12-01', legacy: [],
    }
    const d = shape(raw, studios)
    expect(d.series.map((p) => [p.at, p.views, p.previousViews])).toEqual([['2026-12-19', 10, 5], ['2026-12-20', 0, 0], ['2026-12-21', 6, 0]])
    expect(d.totals).toEqual({ views: 16, visitors: 7, previousViews: 5, previousVisitors: 2 })
    expect(d.byType.map((t) => [t.type, t.views])).toEqual([['guides', 9], ['studios', 4], ['tools', 3]])
    expect(d.pages[0]).toMatchObject({ path: '/guides/a', previousViews: 3, type: 'guides' })
    expect(d.referrerGroups).toEqual([{ group: 'ai', views: 3, visitors: 2 }, { group: 'search', views: 5, visitors: 3 }, { group: 'other', views: 1, visitors: 1 }])
    expect(d.events[0]).toMatchObject({ path: '/studio/cloud-costs', total: 7, type: 'studios' })
    expect(d.events[0].events[0]).toEqual({ event: 'cost_sql_run', count: 5, visitors: 2 })
    expect(d.eventVisitorsPartial).toBe(true)
    expect(d.landings.map((l) => [l.source, l.path, l.type])).toEqual([['google', '/guides/a', 'guides'], ['ai', '/apps/cloud-cost-explorer', 'studios']])
    expect(d.landingTotals.map((t) => [t.source, t.views])).toEqual([['google', 5], ['bing', 0], ['ai', 2], ['other', 0]])
    expect(d.returns.find((r) => r.event === 'cost_new_month_imported')?.count).toBe(2)
    expect(d.notFound).toEqual([{ value: '/nope', views: 2, visitors: 1 }])
    expect(d.monthlyOnly).toBe(false)
  })
  it('adds daily points up into months for long ranges, and flags ranges that reach into monthly-only data', () => {
    const raw: Raw = {
      range: { from: '2025-11-01', to: '2026-02-10' }, previous: { from: '2025-07-23', to: '2025-10-31' }, grain: 'month',
      series: [{ at: '2025-11-01', views: 100, visitors: 50 }, { at: '2026-02-01', views: 2, visitors: 1 }, { at: '2026-02-02', views: 3, visitors: 1 }],
      previousSeries: [], pages: [], previousPages: [], dims: [], events: [], landings: [], landingTotals: [], dailyFrom: '2025-12-01', legacy: [],
    }
    const d = shape(raw, studios)
    expect(d.series.map((p) => [p.at, p.views])).toEqual([['2025-11-01', 100], ['2025-12-01', 0], ['2026-01-01', 0], ['2026-02-01', 5]])
    expect(d.monthlyOnly).toBe(true)
  })
})
