import type { Metadata, Viewport } from 'next'
import { fontVariables } from '@/fonts'
import { TITLE_SEPARATOR } from '@/lib/titles'
import React from 'react'
import './styles.css'
import SiteHeader from '@/components/SiteHeader'
import SiteFooter from '@/components/SiteFooter'
import Analytics from '@/components/Analytics'
import Spotlight from '@/components/Spotlight'
import ScrollRegions from '@/components/ScrollRegions'
import { themeBootScript } from '@/components/ThemeToggle'
import JsonLd from '@/components/JsonLd'
import AdSlot from '@/components/AdSlot'
import RouteGate from '@/components/ads/RouteGate'
import { getIntegrations, getSettings } from '@/lib/data'
import { siteLd } from '@/lib/seo'
import { siteUrl } from '@/lib/site'
import { gtagInlineScript, validGa4Id } from '@/lib/gtag'
import SiteStatsBeacon from '@/components/SiteStatsBeacon'
import { beaconOn } from '@/stats/collector'
import { parseMetaTags, verificationToken, verificationTokens } from '@/lib/verification'

export const dynamic = 'force-dynamic'

type VerificationFields = { googleSiteVerification?: string | null; googleSiteVerificationExtra?: string | null; bingSiteVerification?: string | null; otherVerificationTags?: string | null }

/** Search Console, Bing and other ownership tags from the admin. Values are re-checked here in case they predate the save hook. */
function siteVerification(i: VerificationFields): Metadata['verification'] {
  const google = [...new Set([verificationToken(i.googleSiteVerification), ...verificationTokens(i.googleSiteVerificationExtra)].filter(Boolean))]
  const other: Record<string, string[]> = {}
  const bing = verificationToken(i.bingSiteVerification)
  if (bing) other['msvalidate.01'] = [bing]
  for (const { name, content } of parseMetaTags(i.otherVerificationTags)) (other[name] ??= []).push(content)
  if (!google.length && !Object.keys(other).length) return undefined
  return { google: google.length ? google : undefined, other: Object.keys(other).length ? other : undefined }
}

export async function generateMetadata(): Promise<Metadata> {
  const [s, i] = await Promise.all([getSettings(), getIntegrations()])
  return {
    metadataBase: new URL(siteUrl),
    title: { default: `${s.siteName} — ${s.tagline}`, template: `%s${TITLE_SEPARATOR}${s.siteName}` },
    description: s.description ?? undefined,
    applicationName: s.siteName,
    alternates: {
      canonical: siteUrl,
      types: { 'application/rss+xml': `${siteUrl}/feed.xml` },
    },
    verification: siteVerification(i),
    other: i.adsenseEnabled && i.adsenseClientId ? { 'google-adsense-account': i.adsenseClientId } : undefined,
    icons: {
      icon: [{ url: '/favicon.ico', sizes: '16x16 32x32 48x48' }, { url: '/icon.png', type: 'image/png', sizes: '160x160' }],
      apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
    },
  }
}

export const viewport: Viewport = { themeColor: '#06080c', colorScheme: 'dark light' }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [settings, integ, stats] = await Promise.all([getSettings(), getIntegrations(), beaconOn().catch(() => false)])
  const ga4 = validGa4Id(integ.ga4MeasurementId)
  return (
    <html lang="en-GB" data-theme="dark" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
        <link rel="alternate" type="text/plain" title="llms.txt" href="/llms.txt" />
        {ga4 && (
          <>
            {/* Google tag (gtag.js) on every page, Consent Mode v2: no cookies until the visitor allows them */}
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${ga4}`} />
            <script dangerouslySetInnerHTML={{ __html: gtagInlineScript(ga4, integ.consentMode) }} />
          </>
        )}
      </head>
      <body>
        <JsonLd data={siteLd(settings.siteName, settings.description ?? '')} />
        <SiteHeader settings={settings} />
        <main id="main">{children}</main>
        <RouteGate>
          <aside className="wrap" style={{ marginTop: 48 }} aria-label="Advertisement">
            {/* Booked ads only: the layout renders apart from the page, so a house card here could repeat the page's own. */}
            <AdSlot pageType="siteWide" position="banner" house={false} />
          </aside>
        </RouteGate>
        <SiteFooter settings={settings} showCookieButton={(integ.consentMode ?? 'builtin') === 'builtin'} />
        <Analytics
          ga4Id={integ.ga4MeasurementId}
          gtmId={integ.gtmContainerId}
          adsenseEnabled={integ.adsenseEnabled}
          adsenseClient={integ.adsenseClientId}
          autoAds={integ.adsenseAutoAds}
          consentMode={integ.consentMode}
          bannerText={integ.bannerText}
          trackEvents={integ.trackAppEvents}
        />
        <Spotlight />
        <ScrollRegions />
        {stats && <SiteStatsBeacon />}
      </body>
    </html>
  )
}
