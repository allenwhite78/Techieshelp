import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import React from 'react'
import '../(frontend)/styles.css'

export const metadata: Metadata = { robots: { index: false, follow: true } }

/** Chrome-less pages for embedding on other sites (no header, footer, ads or analytics). */
export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" data-theme="dark" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=new URLSearchParams(location.search).get('theme');if(t==='frost')t='light';if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}` }} />
      </head>
      <body className="embed-body">{children}</body>
    </html>
  )
}
