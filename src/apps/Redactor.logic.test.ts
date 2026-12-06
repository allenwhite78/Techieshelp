import { describe, expect, it } from 'vitest'
import { DEFAULT_OPTS, SAMPLE, possibleNames, redact, restore } from './Redactor.logic'

const r = (t: string, o = {}, terms: string[] = [], domains: string[] = []) => redact(t, { ...DEFAULT_OPTS, ...o }, terms, domains)

describe('redactor', () => {
  it('redacts the sample without leaving secrets or identifiers', () => {
    const out = r(SAMPLE).text
    for (const leak of ['Spr1ng-Tide-2026!', 'ghp_A1b2', '10.20.4.15', '10.20.8.112', 'fs01.corp.contoso.com', 'sql02', 'priya.shah@contoso.com', '5f6a7b8c-1d2e', '3C:52:82:1A:9F:07', 'pshah', 'svc_payroll', '07700 900123', 'contosofiles', 'Xy7kQ2bLm9']) expect(out).not.toContain(leak)
    expect(out).toContain('.blob.core.windows.net') // keeps the service, hides the tenant
  })
  it('uses the same placeholder for the same value', () => {
    const res = r('ping 10.0.0.5 then 10.0.0.5 and 10.0.0.6')
    expect(res.text).toBe('ping [IP_1] then [IP_1] and [IP_2]')
    expect(res.items.find((i) => i.placeholder === '[IP_1]')!.count).toBe(2)
  })
  it('keeps CIDR suffixes, loopback and masks', () => {
    expect(r('route 10.1.2.0/24 via 127.0.0.1 mask 255.255.255.0').text).toBe('route [IP_1]/24 via 127.0.0.1 mask 255.255.255.0')
  })
  it('keeps the shape when asked', () => {
    const t = r('a 10.1.1.1 b 8.8.8.8 c bob@contoso.com', { style: 'shape' }).text
    expect(t).toBe('a 10.99.0.1 b 203.0.113.2 c user1@example.com')
  })
  it('finds key formats and password assignments but not placeholders', () => {
    const t = r('AKIAIOSFODNN7EXAMPLE password: "hunter22" api_key=${API_KEY} token=xxxxxx').text
    expect(t).toBe('[SECRET_1] password: "[SECRET_2]" api_key=${API_KEY} token=xxxxxx')
  })
  it('redacts whole private keys and JWTs', () => {
    const t = r('k=-----BEGIN RSA PRIVATE KEY-----\nMIIabc\n-----END RSA PRIVATE KEY----- jwt eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U').text
    expect(t).toBe('k=[PRIVATE_KEY_1] jwt [SECRET_1]')
  })
  it('tells IPv6 from MACs and times', () => {
    const t = r('fe80::1c2a:3bff:fe4d:5e6f mac 00-1A-2B-3C-4D-5E at 12:30:45').text
    expect(t).toBe('[IPV6_1] mac [MAC_1] at 12:30:45')
  })
  it('leaves file names and well-known domains alone', () => {
    expect(r('edit config.json and see learn.microsoft.com or github.com').text).toBe('edit config.json and see learn.microsoft.com or github.com')
  })
  it('redacts your own domains, terms and whole emails containing a term', () => {
    const t = r('Ask Priya at priya@fabrikam.com about app.fabrikam.co.uk', {}, ['Priya'], ['fabrikam.co.uk']).text
    expect(t).toBe('Ask [TERM_1] at [EMAIL_1] about [HOST_1]')
  })
  it('handles usernames and NetBIOS domains but not registry roots', () => {
    expect(r('CONTOSO\\jbloggs opened HKLM\\Software').text).toBe('[HOST_1]\\[USER_1] opened HKLM\\Software')
  })
  it('Luhn-checks card numbers', () => {
    expect(r('card 4111 1111 1111 1111 ref 4111 1111 1111 1112').text).toBe('card [CARD_1] ref 4111 1111 1111 1112')
  })
  it('only applies enabled categories', () => {
    expect(r('10.0.0.1 a@b.co', { cats: ['email'] }).text).toBe('10.0.0.1 [EMAIL_1]')
  })
  it('restores originals into a reply, longest placeholder first', () => {
    const res = r(Array.from({ length: 12 }, (_, i) => `10.0.0.${i + 1}`).join(' '))
    const back = restore('Check [IP_12] and [IP_1].', res.items)
    expect(back.text).toBe('Check 10.0.0.12 and 10.0.0.1.')
    expect(back.restored).toBe(2)
  })
  it('restores shape placeholders without touching longer lookalikes', () => {
    const res = r('host 10.5.5.5', { style: 'shape' })
    expect(restore('ping 10.99.0.1 not 10.99.0.12', res.items).text).toBe('ping 10.5.5.5 not 10.99.0.12')
  })
  it('suggests possible names left behind', () => {
    expect(possibleNames('Spoke to Jamie Fraser on LT-0458 about TLS1. Thanks, Morag')).toEqual(['Jamie Fraser', 'Morag', 'LT-0458'])
  })
})
