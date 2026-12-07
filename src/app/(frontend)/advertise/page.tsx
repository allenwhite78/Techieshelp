import type { Metadata } from 'next'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { getSettings } from '@/lib/data'
import { pageMeta } from '@/lib/seo'

export const metadata: Metadata = pageMeta({
  title: 'Advertise & sponsor',
  description: 'Reach IT engineers, sysadmins and solution architects. Sponsor a free tool, publish a labelled partner article, or book a placement on Techies Help.',
  path: '/advertise',
  kicker: 'Advertise',
})

export default async function AdvertisePage() {
  const s = await getSettings()
  const mail = s.contactEmail ? `mailto:${s.contactEmail}?subject=${encodeURIComponent('Sponsorship enquiry — Techies Help')}` : '#'
  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Advertise on Techies Help' }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Advertise', href: '/advertise' }]} />
        <span className="eyebrow">Advertise &amp; sponsor</span>
        <h1>Reach the people who choose and run the tech.</h1>
        <p>Techies Help readers are engineers, sysadmins and architects — the people who evaluate, recommend and run infrastructure, cloud and Microsoft platforms. Placements are few, relevant and clearly labelled.</p>
      </header>

      <div className="packages">
        <div className="card" data-accent="cyan">
          <span className="eyebrow">Most valuable</span>
          <h3>Tool sponsorship</h3>
          <p>“Supported by” your brand on a free tool people use every week, plus native placements on its page.</p>
          <ul><li>Logo &amp; disclosure on the tool</li><li>Exclusive sidebar &amp; below-tool slots</li><li>Monthly usage &amp; click report</li></ul>
        </div>
        <div className="card" data-accent="violet">
          <span className="eyebrow">Content</span>
          <h3>Partner article</h3>
          <p>A useful, technical piece written with you, published permanently, labelled as sponsored and promoted on the homepage.</p>
          <ul><li>Editorial review, no fluff</li><li><code>{'rel="sponsored"'}</code> links</li><li>Featured placement for 2 weeks</li></ul>
        </div>
        <div className="card" data-accent="amber">
          <span className="eyebrow">Display</span>
          <h3>Native placements</h3>
          <p>Logo, headline and short copy in high-attention slots across articles and tools, targeted by topic.</p>
          <ul><li>Target by topic or tool</li><li>Scheduled by date</li><li>Impression &amp; click reporting</li></ul>
        </div>
      </div>

      <section className="section" id="standards">
        <div className="section-head"><div><span className="eyebrow">Standards</span><h2>How sponsorship works here</h2></div></div>
        <div className="principles">
          <div><b>Always labelled</b><span>Every paid placement says so. Partner articles carry a disclosure at the top.</span></div>
          <div><b>No editorial control</b><span>Sponsors can’t buy opinions, reviews or rankings. Tools give the same results with or without a sponsor.</span></div>
          <div><b>Relevant only</b><span>We only accept sponsors that IT professionals would genuinely find useful.</span></div>
          <div><b>Search-engine compliant</b><span>Paid links use <code>{'rel="sponsored"'}</code>, in line with Google’s guidelines.</span></div>
        </div>
      </section>

      <div className="cta-band">
        <h2>Let’s talk.</h2>
        <p>Tell us what you’d like to promote and who you want to reach. We’ll reply with availability and rates.</p>
        <a className="btn primary" href={mail}>{s.contactEmail ? `Email ${s.contactEmail}` : 'Contact email coming soon'}</a>
      </div>
    </div>
  )
}
