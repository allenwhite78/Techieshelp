import { describe, expect, it } from 'vitest'
import { DEFAULTS, PLATFORMS, check, config, timings, type Platform } from './HealthCheck.logic'

const errs = (i = DEFAULTS) => check(i).filter((x) => x.level === 'error').map((x) => x.msg)

describe('health check planner', () => {
  it('detection and recovery times', () => {
    const t = timings(DEFAULTS)
    expect(t.detectBest).toBe(25)
    expect(t.detectWorst).toBe(35)
    expect(t.recover).toBe(20)
  })
  it('Azure LB has no timeout and recovers after one probe', () => {
    const t = timings({ ...DEFAULTS, platform: 'azure-lb', interval: 5, unhealthy: 2 })
    expect(t.detectWorst).toBe(10)
    expect(t.recover).toBe(5)
  })
  it('validates platform limits', () => {
    expect(errs()).toEqual([])
    expect(errs({ ...DEFAULTS, timeout: 10 })).toContain('The timeout must be shorter than the interval, or probes overlap.')
    expect(errs({ ...DEFAULTS, unhealthy: 1 })[0]).toMatch(/unhealthy threshold must be 2–10/)
    expect(errs({ ...DEFAULTS, platform: 'azure-lb', interval: 2 })[0]).toMatch(/interval/)
    expect(check({ ...DEFAULTS, path: '/' }).some((x) => /healthz/.test(x.msg))).toBe(true)
  })
  it('generates config for every platform', () => {
    for (const p of Object.keys(PLATFORMS) as Platform[]) expect(config({ ...DEFAULTS, platform: p }).length).toBeGreaterThan(60)
    expect(config(DEFAULTS)).toContain('--health-check-interval-seconds 10 --health-check-timeout-seconds 5')
    expect(config({ ...DEFAULTS, platform: 'haproxy' })).toContain('default-server inter 10s fall 3 rise 2')
    expect(config({ ...DEFAULTS, platform: 'azure-lb' })).toContain('--interval 10 --probe-threshold 3')
  })
})

describe('AWS limits', () => {
  it('lets a Network Load Balancer check every 5 seconds, and refuses TCP checks on an ALB', () => {
    expect(check({ ...DEFAULTS, platform: 'aws-nlb', protocol: 'tcp', interval: 5, timeout: 3 }).filter((x) => x.level === 'error')).toEqual([])
    expect(check({ ...DEFAULTS, platform: 'aws-alb', protocol: 'tcp' }).some((x) => x.level === 'error' && /HTTP or HTTPS/.test(x.msg))).toBe(true)
  })
})
