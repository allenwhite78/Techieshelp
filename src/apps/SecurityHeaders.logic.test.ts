import { describe, expect, it } from 'vitest'
import { buildCsp, buildHeaders, render, type HeaderOpts } from './SecurityHeaders.logic'

const base: HeaderOpts = {
  hsts: true, hstsAge: 31536000, hstsSub: true, hstsPreload: false,
  csp: true, cspReportOnly: false,
  scriptSrc: 'https://www.googletagmanager.com', styleSrc: 'https://fonts.googleapis.com', imgSrc: 'data: https:', fontSrc: 'https://fonts.gstatic.com', connectSrc: 'https://*.google-analytics.com', frameSrc: '',
  unsafeInlineScripts: false, unsafeInlineStyles: true, unsafeEval: false,
  frameAncestors: 'none', frameAncestorsList: '', upgrade: true, reportUri: '',
  referrer: 'strict-origin-when-cross-origin', permissions: 'camera,microphone,geolocation', xfo: 'DENY', coop: true, corp: 'off', coep: false,
}

describe('CSP', () => {
  it('builds a sensible policy', () => {
    expect(buildCsp(base)).toBe("default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https:; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://*.google-analytics.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests")
  })
})

describe('headers', () => {
  it('includes the core set', () => {
    const { headers } = buildHeaders(base)
    expect(headers.map(([k]) => k)).toEqual(['Strict-Transport-Security', 'Content-Security-Policy', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy', 'X-Frame-Options', 'Cross-Origin-Opener-Policy'])
    expect(headers[4][1]).toBe('camera=(), microphone=(), geolocation=()')
  })
  it('warns about risky choices', () => {
    const w = buildHeaders({ ...base, hstsPreload: true, hstsSub: false, unsafeInlineScripts: true, cspReportOnly: true }).warnings.join(' ')
    expect(w).toMatch(/preload requires/)
    expect(w).toMatch(/unsafe-inline/)
    expect(w).toMatch(/Report-only/)
  })
  it('renders for each server', () => {
    const { headers } = buildHeaders(base)
    expect(render('nginx', headers)).toContain('add_header X-Frame-Options "DENY" always;')
    expect(render('apache', headers)).toContain('Header always set X-Content-Type-Options "nosniff"')
    expect(render('iis', headers)).toContain('<add name="Referrer-Policy" value="strict-origin-when-cross-origin" />')
    expect(render('headers', headers).startsWith('/*\n')).toBe(true)
  })
})
