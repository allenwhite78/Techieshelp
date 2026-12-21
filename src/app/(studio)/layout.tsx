import type { Metadata, Viewport } from 'next'
import { fontVariables } from '@/fonts'
import React from 'react'
import { studioThemeBootScript } from '@/components/ThemeToggle'
import { siteUrl } from '@/lib/site'
import { TITLE_SUFFIX } from '@/lib/titles'
import '../(frontend)/styles.css'
import '@/studio/studio.css'
import SiteStatsBeacon from '@/components/SiteStatsBeacon'
import { beaconOn } from '@/stats/collector'

/** Diagram Studio's own full-screen app (navigation handoff §7): no site header, footer, ads or announcement bar. */
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Diagram Studio', template: `%s${TITLE_SUFFIX}` },
  applicationName: 'Techies Help',
  icons: {
    icon: [{ url: '/favicon.ico', sizes: '16x16 32x32 48x48' }, { url: '/icon.png', type: 'image/png', sizes: '160x160' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
}
export const viewport: Viewport = { themeColor: '#06080c', colorScheme: 'dark light' }

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const stats = await beaconOn().catch(() => false)
  return (
    <html lang="en-GB" data-theme="dark" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: studioThemeBootScript }} />
      </head>
      <body className="studio-body">{children}{stats && <SiteStatsBeacon />}</body>
    </html>
  )
}
