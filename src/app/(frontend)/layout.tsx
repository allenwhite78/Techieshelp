import type { Metadata, Viewport } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import React from 'react'
import './styles.css'
import SiteHeader from '@/components/SiteHeader'
import SiteFooter from '@/components/SiteFooter'
import Analytics from '@/components/Analytics'
import Spotlight from '@/components/Spotlight'
import { themeBootScript } from '@/components/ThemeToggle'
import JsonLd from '@/components/JsonLd'
import AdSlot from '@/components/AdSlot'
import { getApps, getIntegrations, getSettings } from '@/lib/data'
import { getTopicsWithCounts } from '@/lib/taxonomy'
import { siteLd } from '@/lib/seo'
import { siteUrl } from '@/lib/site'
import { gtagInlineScript, validGa4Id } from '@/lib/gtag'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const [s, i] = await Promise.all([getSettings(), getIntegrations()])
  return {
    metadataBase: new URL(siteUrl),
    title: { default: `${s.siteName} — ${s.tagline}`, template: `%s · ${s.siteName}` },
    description: s.description ?? undefined,
    applicationName: s.siteName,
    alternates: {
      canonical: siteUrl,
      types: { 'application/rss+xml': `${siteUrl}/feed.xml` },
    },
    verification: {
      google: i.googleSiteVerification || undefined,
      other: i.bingSiteVerification ? { 'msvalidate.01': i.bingSiteVerification } : undefined,
    },
    other: i.adsenseEnabled && i.adsenseClientId ? { 'google-adsense-account': i.adsenseClientId } : undefined,
    icons: { icon: '/icon.svg' },
  }
}

export const viewport: Viewport = { themeColor: '#06080c', colorScheme: 'dark light' }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [settings, integ, topics, tools] = await Promise.all([getSettings(), getIntegrations(), getTopicsWithCounts(), getApps()])
  const ga4 = validGa4Id(integ.ga4MeasurementId)
  return (
    <html lang="en-GB" data-theme="dark" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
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
        <div className="wrap" style={{ marginTop: 48 }}>
          <AdSlot slot="footer-banner" />
        </div>
        <SiteFooter settings={settings} showCookieButton={(integ.consentMode ?? 'builtin') === 'builtin'} topics={topics} tools={tools.filter((t) => t.status !== 'coming-soon').concat(tools.filter((t) => t.status === 'coming-soon'))} />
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
      </body>
    </html>
  )
}
