import Link from 'next/link'
import type { Ad, Media, Sponsor } from '@/payload-types'
import { getAdsForSlot, getIntegrations } from '@/lib/data'
import type { AdSlotName } from '@/lib/adSlots'
import { AdSenseUnit, AdView } from './AdClient'

type Props = {
  slot: AdSlotName
  appId?: number
  categoryIds?: number[]
  variant?: 'inline' | 'sidebar'
  className?: string
}

function pick(ads: Ad[]): Ad | null {
  if (!ads.length) return null
  const total = ads.reduce((a, b) => a + (b.weight || 1), 0)
  let r = Math.random() * total
  for (const ad of ads) {
    r -= ad.weight || 1
    if (r <= 0) return ad
  }
  return ads[0]
}

const asMedia = (m: unknown) => (m && typeof m === 'object' ? (m as Media) : null)
const asSponsor = (s: unknown) => (s && typeof s === 'object' ? (s as Sponsor) : null)

/** Server-rendered ad slot. Picks a scheduled ad for this slot (weighted rotation) or shows a house ad. */
export default async function AdSlot({ slot, appId, categoryIds, variant = 'inline', className }: Props) {
  const [ads, integ] = await Promise.all([getAdsForSlot(slot, { appId, categoryIds }), getIntegrations()])
  const adsenseOn = Boolean(integ.adsenseEnabled && integ.adsenseClientId)
  const eligible = ads.filter((a) => a.source !== 'adsense' || adsenseOn)
  const ad = pick(eligible)

  const label = (
    <div className="ad-label">
      <span>Sponsored</span>
      <Link href="/advertise">Advertise</Link>
    </div>
  )

  if (!ad) {
    if (!integ.showHouseAds) return null
    return (
      <div className={`ad ${className ?? ''}`} data-slot={slot}>
        <Link href="/advertise" className="ad-house">
          <span>
            <b>Your product here.</b> Reach IT engineers and architects who use these tools.
          </span>
          <span className="link-arrow">Advertise →</span>
        </Link>
      </div>
    )
  }

  if (ad.source === 'adsense') {
    return (
      <div className={`ad ${className ?? ''}`} data-slot={slot} data-source="adsense" data-variant={variant}>
        <div className="ad-label"><span>Advertisement</span></div>
        <AdSenseUnit
          client={integ.adsenseClientId!}
          slot={ad.adsense?.adSlotId ?? ''}
          format={ad.adsense?.adFormat ?? 'auto'}
          layoutKey={ad.adsense?.layoutKey ?? undefined}
        />
      </div>
    )
  }

  if (ad.source === 'html') {
    return (
      <AdView id={ad.id} className={`ad ${className ?? ''}`} slot={slot}>
        {label}
        <iframe
          className="ad-frame"
          title="Advertisement"
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
          srcDoc={`<!doctype html><html><head><base target="_blank"><style>body{margin:0;background:transparent;color:#ddd;font-family:system-ui}</style></head><body>${ad.html ?? ''}</body></html>`}
          style={{ height: ad.htmlHeight ?? 250 }}
          loading="lazy"
        />
      </AdView>
    )
  }

  // Direct sponsor
  const d = ad.direct || ({} as NonNullable<Ad['direct']>)
  const sponsor = asSponsor(d.sponsor)
  const image = asMedia(d.image) ?? asMedia(sponsor?.logo)
  const href = `/ad/${ad.id}/click`
  return (
    <AdView id={ad.id} className={`ad ${className ?? ''}`} slot={slot}>
      {label}
      {d.format === 'banner' && image?.url ? (
        <a href={href} target="_blank" rel="sponsored noopener" className="ad-banner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image.url} alt={image.alt || d.headline || sponsor?.name || 'Sponsor'} loading="lazy" />
        </a>
      ) : (
        <a href={href} target="_blank" rel="sponsored noopener" className="ad-native" data-variant={variant}>
          {image?.url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image.url} alt="" loading="lazy" />
          )}
          <div>
            <b>{d.headline || sponsor?.name}</b>
            {(d.body || sponsor?.tagline) && <p>{d.body || sponsor?.tagline}</p>}
          </div>
          <span className="ad-cta">{d.cta || 'Learn more'} →</span>
        </a>
      )}
    </AdView>
  )
}
