'use client'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'

type Props = {
  ga4Id?: string | null
  gtmId?: string | null
  adsenseEnabled?: boolean | null
  adsenseClient?: string | null
  autoAds?: boolean | null
  consentMode?: 'builtin' | 'google-cmp' | 'none' | null
  bannerText?: string | null
  trackEvents?: boolean | null
}
type Choice = { analytics: boolean; ads: boolean; at: string }
type W = Window & { dataLayer: unknown[]; gtag: (...a: unknown[]) => void; __thTrack?: boolean; __thAdsReady?: boolean }

const KEY = 'th-consent-v1'

function loadScript(src: string, attrs: Record<string, string> = {}) {
  if (document.querySelector(`script[src^="${src.split('?')[0]}"]`)) return
  const s = document.createElement('script')
  s.async = true
  s.src = src
  for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v)
  document.head.appendChild(s)
  return s
}

/**
 * Google Analytics 4 / Tag Manager / AdSense with Google Consent Mode v2.
 * Everything is configured in the admin (Settings → Analytics & Ads).
 */
export default function Analytics(p: Props) {
  const [show, setShow] = useState(false)
  const mode = p.consentMode ?? 'builtin'

  const boot = useCallback(
    (c: { analytics: boolean; ads: boolean }) => {
      const w = window as unknown as W
      w.dataLayer = w.dataLayer || []
      if (!w.gtag) {
        w.gtag = function gtag() {
          // eslint-disable-next-line prefer-rest-params
          w.dataLayer.push(arguments)
        }
        w.gtag('consent', 'default', {
          analytics_storage: 'denied',
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
          wait_for_update: 500,
        })
      }
      w.__thTrack = p.trackEvents !== false
      w.gtag('consent', 'update', {
        analytics_storage: c.analytics ? 'granted' : 'denied',
        ad_storage: c.ads ? 'granted' : 'denied',
        ad_user_data: c.ads ? 'granted' : 'denied',
        ad_personalization: c.ads ? 'granted' : 'denied',
      })
      const loadTags = mode !== 'builtin' || c.analytics
      // GA4 is normally already in the page <head> (layout.tsx); only load it here as a fallback.
      if (loadTags && p.ga4Id && !(w as unknown as { __thGaInline?: boolean }).__thGaInline) {
        loadScript(`https://www.googletagmanager.com/gtag/js?id=${p.ga4Id}`)
        w.gtag('js', new Date())
        w.gtag('config', p.ga4Id, { anonymize_ip: true, ...(/^\/apps\//.test(location.pathname) ? { page_location: location.origin + location.pathname } : {}) })
      }
      if (loadTags && p.gtmId) {
        w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
        loadScript(`https://www.googletagmanager.com/gtm.js?id=${p.gtmId}`)
      }
      const loadAds = p.adsenseEnabled && p.adsenseClient && (mode !== 'builtin' || c.ads)
      if (loadAds) {
        const s = loadScript(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${p.adsenseClient}`, {
          crossorigin: 'anonymous',
        })
        const ready = () => {
          w.__thAdsReady = true
          window.dispatchEvent(new Event('th:ads-ready'))
        }
        if (s) s.addEventListener('load', ready)
        else ready()
        if (p.autoAds) {
          ;((w as unknown as { adsbygoogle: unknown[] }).adsbygoogle ||= []).push({
            google_ad_client: p.adsenseClient,
            enable_page_level_ads: true,
          })
        }
      }
    },
    [mode, p.ga4Id, p.gtmId, p.adsenseEnabled, p.adsenseClient, p.autoAds, p.trackEvents],
  )

  useEffect(() => {
    if (mode !== 'builtin') {
      boot({ analytics: mode === 'none', ads: mode === 'none' })
      return
    }
    let saved: Choice | null = null
    try {
      saved = JSON.parse(localStorage.getItem(KEY) || 'null')
    } catch {}
    if (saved) boot(saved)
    else setShow(true)
    const open = () => setShow(true)
    window.addEventListener('th:consent-open', open)
    return () => window.removeEventListener('th:consent-open', open)
  }, [boot, mode])

  const choose = (analytics: boolean, ads: boolean) => {
    const c: Choice = { analytics, ads, at: new Date().toISOString() }
    try {
      localStorage.setItem(KEY, JSON.stringify(c))
    } catch {}
    setShow(false)
    boot(c)
  }

  if (!show || mode !== 'builtin') return null
  return (
    <div className="consent" role="dialog" aria-live="polite" aria-label="Cookie preferences">
      <p>
        {p.bannerText || 'We use cookies for analytics and ads.'} <Link href="/privacy">Privacy</Link>
      </p>
      <div className="actions">
        <button className="btn ghost sm" onClick={() => choose(false, false)}>Essential only</button>
        <button className="btn ghost sm" onClick={() => choose(true, false)}>Analytics only</button>
        <button className="btn primary sm" onClick={() => choose(true, true)}>Accept all</button>
      </div>
    </div>
  )
}

export function CookieSettingsButton() {
  return <button onClick={() => window.dispatchEvent(new Event('th:consent-open'))}>Cookie settings</button>
}
