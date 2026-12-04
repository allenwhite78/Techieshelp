import type { Metadata } from 'next'
import Breadcrumbs from '@/components/Breadcrumbs'
import { CookieSettingsButton } from '@/components/Analytics'
import { getIntegrations, getSettings } from '@/lib/data'
import { pageMeta } from '@/lib/seo'

export const metadata: Metadata = pageMeta({ title: 'Privacy & cookies', description: 'How Techies Help handles analytics, cookies, advertising and your data.', path: '/privacy' })

export default async function PrivacyPage() {
  const [s, i] = await Promise.all([getSettings(), getIntegrations()])
  return (
    <div className="wrap">
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Privacy & cookies', href: '/privacy' }]} /><span className="eyebrow">Legal</span><h1>Privacy &amp; cookies</h1><p>Plain English, kept short. Please have this reviewed before launch.</p></header>
      <div className="prose">
        <h2>Tools</h2>
        <p>Where possible our tools run entirely in your browser — what you type isn’t sent to us. If a tool needs a server (for example an AI-powered feature), its page says so.</p>
        <h2>Analytics</h2>
        <p>{i.ga4MeasurementId ? 'We use Google Analytics 4 to understand which pages and tools are useful.' : 'We may use Google Analytics to understand which pages and tools are useful.'} It uses Google Consent Mode: until you allow analytics cookies, no analytics cookies are set and Google only receives anonymous, cookieless signals (such as a page view without an identifier). IP addresses are anonymised.</p>
        <h2>Advertising</h2>
        <p>Direct sponsor placements are served by us and set no cookies; we count anonymous impressions and clicks. Google AdSense ads (if shown) only load with your consent, and use cookies according to Google’s policies.</p>
        <h2>Your choices</h2>
        <p>You can change your choice at any time: <CookieSettingsButton /></p>
        <h2>Contact</h2>
        <p>{s.contactEmail ? <>Questions? Email <a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a>.</> : 'Contact details coming soon.'}</p>
      </div>
    </div>
  )
}
