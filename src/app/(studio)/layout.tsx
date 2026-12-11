import type { Metadata, Viewport } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import React from 'react'
import { themeBootScript } from '@/components/ThemeToggle'
import '../(frontend)/styles.css'
import '@/studio/studio.css'

/** Diagram Studio's own full-screen app (navigation handoff §7): no site header, footer, ads or announcement bar. */
export const metadata: Metadata = { robots: { index: false, follow: false }, title: { default: 'Diagram Studio', template: '%s · Diagram Studio' } }
export const viewport: Viewport = { themeColor: '#06080c', colorScheme: 'dark light' }

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" data-theme="dark" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="studio-body">{children}</body>
    </html>
  )
}
