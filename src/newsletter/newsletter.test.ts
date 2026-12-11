import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { KIT_ACTION, newsletterConfig } from '../lib/newsletter'
import type { PatchRelease } from '../patch-tuesday/types'
import { UNSUBSCRIBE, buildIssue, itemsInWindow, parseFeed, type FeedItem } from './issue'

const ACTION = 'https://forms.example/forms/1234567/subscriptions'

describe('newsletter settings', () => {
  it('stays hidden until enabled, with a valid action and double opt-in confirmed', () => {
    expect(newsletterConfig(null)).toBeNull()
    expect(newsletterConfig({ newsletterEnabled: true, kitFormAction: ACTION })).toBeNull()
    expect(newsletterConfig({ newsletterEnabled: true, kitDoubleOptIn: true })).toBeNull()
    expect(newsletterConfig({ newsletterEnabled: false, kitFormAction: ACTION, kitDoubleOptIn: true })).toBeNull()
    expect(newsletterConfig({ newsletterEnabled: true, kitFormAction: 'http://forms.example/forms/1/subscriptions', kitDoubleOptIn: true })).toBeNull()
    expect(newsletterConfig({ newsletterEnabled: true, kitFormAction: ACTION, kitDoubleOptIn: true })).toEqual({ action: ACTION, interests: [] })
  })
  it('only accepts https actions ending in /<form ID>/subscriptions', () => {
    expect(KIT_ACTION.test(ACTION)).toBe(true)
    expect(KIT_ACTION.test('https://forms.example/forms/abc/subscriptions')).toBe(false)
    expect(KIT_ACTION.test('https://forms.example/forms/1/subscriptions?x=1')).toBe(false)
  })
  it('drops interests that would clash with the email field or have odd names', () => {
    const cfg = newsletterConfig({
      newsletterEnabled: true,
      kitFormAction: ACTION,
      kitDoubleOptIn: true,
      newsletterInterests: [
        { label: 'Patch Tuesday', fieldName: 'tags[]', fieldValue: '42' },
        { label: 'Bad', fieldName: 'email_address', fieldValue: 'x' },
        { label: 'Odd', fieldName: 'a b', fieldValue: 'y' },
      ],
    })
    expect(cfg?.interests).toEqual([{ label: 'Patch Tuesday', name: 'tags[]', value: '42' }])
  })
})

describe('the sign-up form', () => {
  const src = readFileSync(join(__dirname, '../components/newsletter/NewsletterSignup.tsx'), 'utf8')
  it('is a plain form posting to Kit, with no script and no pop-up', () => {
    expect(src).toMatch(/method="post"/)
    expect(src).not.toMatch(/'use client'|fetch\(|localStorage|dialog/)
  })
  it('only sends the analytics event name and placement, never the address', () => {
    const t = readFileSync(join(__dirname, '../components/newsletter/NewsletterTrack.tsx'), 'utf8')
    expect(t).toMatch(/track\('newsletter_signup', \{ placement \}\)/)
    expect(t).not.toMatch(/email|value|FormData|localStorage/i)
  })
  it('appears at the end of guides, walkthroughs, Patch Tuesday months and in the footer', () => {
    for (const f of ['app/(frontend)/guides/[slug]/page.tsx', 'app/(frontend)/walkthroughs/[slug]/page.tsx', 'app/(frontend)/patch-tuesday/[month]/page.tsx', 'components/SiteFooter.tsx'])
      expect(readFileSync(join(__dirname, '..', f), 'utf8'), f).toMatch(/<NewsletterSignup id="[a-z-]+" \/>/)
  })
})

const feed = `<?xml version="1.0"?><rss><channel>
<item><title>Setup guide: SAML single sign-on for an enterprise app</title><link>https://techieshelp.com/guides/entra-saml-sso-enterprise-app</link><pubDate>Fri, 11 Dec 2026 08:00:00 GMT</pubDate><category>Setup guide</category><description>Connect a SaaS app &amp; Entra</description></item>
<item><title>Walkthrough: SAML sign-in</title><link>https://techieshelp.com/walkthroughs/saml-single-sign-on</link><pubDate>Thu, 10 Dec 2026 08:00:00 GMT</pubDate><category>Walkthrough</category><description>How SAML works</description></item>
<item><title>Microsoft Patch Tuesday: December 2026</title><link>https://techieshelp.com/patch-tuesday/2026-dec</link><pubDate>Tue, 08 Dec 2026 18:00:00 GMT</pubDate><category>Patch Tuesday</category><description>x</description></item>
<item><title>Old article</title><link>https://techieshelp.com/articles/old</link><pubDate>Mon, 02 Mar 2026 08:00:00 GMT</pubDate><category>Article</category><description>old</description></item>
</channel></rss>`

const release = {
  slug: '2026-dec',
  stats: { total: 57, critical: 6, exploited: 2, kev: 2 },
  cves: [{ id: 'CVE-2026-0001', title: 'Windows Kernel <elevation>' }],
  priorities: [{ tier: 1, cve: 'CVE-2026-0001', reasons: ['Exploited'], exposure: null }],
} as unknown as PatchRelease

describe('the monthly draft', () => {
  const items = itemsInWindow(parseFeed(feed), new Date('2026-11-15T00:00:00Z'), new Date('2026-12-16T09:00:00Z'))
  it('reads the feed and keeps only this month’s non-Patch-Tuesday items', () => {
    expect(items.map((i: FeedItem) => i.category)).toEqual(['Setup guide', 'Walkthrough'])
    expect(items[0]!.description).toBe('Connect a SaaS app & Entra')
  })
  const issue = buildIssue({ site: 'https://techieshelp.com', issueSlug: '2026-dec', release, items, mcp: false })
  it('has Patch Tuesday numbers, the patch-now list, the featured walkthrough and new guides', () => {
    expect(issue.subject).toBe('Techies Help: December 2026')
    expect(issue.html).toContain('57 fixes · 6 critical · 2 exploited · 2 in CISA KEV')
    expect(issue.html).toContain('Windows Kernel &lt;elevation&gt;')
    expect(issue.html).toContain('<h2>Walkthrough to watch</h2>')
    expect(issue.html).toContain('<h2>New setup guides</h2>')
    expect(issue.html).not.toContain('New walkthroughs')
    expect(issue.html).not.toContain('/mcp')
  })
  it('always carries Kit’s unsubscribe placeholder', () => {
    expect(issue.html).toContain(UNSUBSCRIBE)
    expect(buildIssue({ site: 'https://techieshelp.com', issueSlug: '2026-dec', release: null, items: [], mcp: true }).html).toContain(UNSUBSCRIBE)
  })
})
