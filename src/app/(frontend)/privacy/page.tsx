import type { Metadata } from 'next'
import { getLegalPage } from '@/legal/data'
import LegalPageView from '@/legal/LegalPageView'
import Breadcrumbs from '@/components/Breadcrumbs'
import { CookieSettingsButton } from '@/components/Analytics'
import { getIntegrations, getSettings } from '@/lib/data'
import { pageMeta } from '@/lib/seo'
import SiteStatsNotice from '@/legal/SiteStatsNotice'

export async function generateMetadata(): Promise<Metadata> {
  const r = await getLegalPage('privacy')
  const meta = pageMeta({ title: 'Privacy & cookies', description: r?.doc.intro ?? 'How Techies Help handles analytics, cookies, advertising and your data.', path: '/privacy' })
  return r?.preview ? { ...meta, robots: { index: false, follow: false } } : meta
}

/** The legal-pages version once it exists (published, or a draft for a signed-in editor); until then, the original notice. */
export default async function PrivacyPage() {
  const r = await getLegalPage('privacy')
  if (r) return <LegalPageView doc={r.doc} preview={r.preview} />
  return <OriginalPrivacy />
}

async function OriginalPrivacy() {
  const [s, i] = await Promise.all([getSettings(), getIntegrations()])
  return (
    <div className="wrap">
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Privacy & cookies', href: '/privacy' }]} /><span className="eyebrow">Legal</span><h1>Privacy &amp; cookies</h1><p>Plain English, kept short.</p></header>
      <div className="prose">
        <h2>Tools</h2>
        <p>Where possible our tools run entirely in your browser — what you type isn’t sent to us. If a tool needs a server (for example an AI-powered feature), its page says so.</p>
        <h2>Votes, downloads and My toolkit</h2>
        <p><b>“Was this useful?”</b> adds one to a counter for that page, along with the role you pick if you choose one. If you tell us what was missing, we keep that text so we can fix the page, and nothing else with it. Your browser remembers that you voted so you aren’t asked again.</p>
        <p><b>Download counts</b> add one to a counter for the file you downloaded. To stop the same person inflating a count, we check how many times a connection downloaded the same file in the last hour, using a scrambled version of its IP address that is held only in memory and discarded within the hour (or the day, for votes). IP addresses and browser details are never written to our database or logs.</p>
        <p><b>My toolkit</b> and <b>Recently used</b> are stored only in your browser’s local storage. We never see them. Clearing your browser data removes them, and you can export My toolkit to move it to another browser.</p>
        <h2>Analytics</h2>
        <p>{i.ga4MeasurementId ? 'We use Google Analytics 4 to understand which pages and tools are useful.' : 'We may use Google Analytics to understand which pages and tools are useful.'} It uses Google Consent Mode: until you allow analytics cookies, no analytics cookies are set and Google only receives anonymous, cookieless signals (such as a page view without an identifier). IP addresses are anonymised.</p>
        <h2>Site stats</h2>
        <SiteStatsNotice />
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
