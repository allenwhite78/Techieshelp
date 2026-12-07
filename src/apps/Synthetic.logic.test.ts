import { describe, expect, it } from 'vitest'
import YAML from 'yaml'
import { EMPTY, SAMPLE, blackbox, checks, csv, datadog, detect, k6, quotes, runs, totals } from './Synthetic.logic'

describe('synthetic check planner', () => {
  it('counts runs like the vendors do', () => {
    expect(runs({ ...SAMPLE.checks[0], every: 1, locations: 3 })).toBe(129600)
    const t = totals(SAMPLE)
    expect(t.browser).toBe(8640)
    expect(t.api).toBe(129600 * 2 + 120 + 17280 + 8640)
    expect(detect(SAMPLE.checks[2], 2)).toBe(20)
  })
  it('prices platforms', () => {
    const q = Object.fromEntries(quotes(SAMPLE).map((x) => [x.name, x]))
    expect(q.Datadog.total).toBeCloseTo((totals(SAMPLE).api / 1e4) * 5 + 8.64 * 12, 5)
    expect(q['Grafana Cloud'].total).toBeGreaterThan(19)
    expect(q['Self-hosted blackbox_exporter'].total).toBe(0)
  })
  it('flags weak plans', () => {
    expect(checks(EMPTY)[0].level).toBe('info')
    const t = checks({ ...SAMPLE, checks: [{ name: 'Login', target: 'http://x.example/?token=abc', kind: 'http', every: 15, locations: 1, critical: true, expect: '' }] }).map((a) => a.text).join('\n')
    expect(t).toMatch(/one location/)
    expect(t).toMatch(/outage can run 30 minutes/)
    expect(t).toMatch(/contains a credential/)
    expect(t).toMatch(/No certificate check/)
    expect(t).toMatch(/No user journey/)
  })
  it('writes valid configs', () => {
    const b = blackbox(SAMPLE)
    const docs = b.split(/\n# prometheus.yml \(scrape_configs\)\n|\n# Alert rules\n/)
    expect(YAML.parse(docs[0]).modules.http_2xx.prober).toBe('http')
    expect(YAML.parse(docs[1]).scrape_configs).toHaveLength(4)
    expect(YAML.parse(docs[2]).groups[0].rules[1].expr).toContain('< 21')
    expect(k6(SAMPLE)).toContain("import { browser } from 'k6/browser'")
    expect(k6(SAMPLE)).toContain("r.status === 200")
    const d = datadog(SAMPLE)
    expect(d).toContain('subtype   = "ssl"')
    expect(d).toContain('type      = "browser"')
    expect(d).toContain('tick_every = 60')
    expect(csv(SAMPLE).split('\n')).toHaveLength(8)
  })
})
