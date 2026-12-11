import type { Metadata } from 'next'
import Link from '../../../components/Link'
import JsonLd from '@/components/JsonLd'
import Breadcrumbs from '@/components/Breadcrumbs'
import { getApps } from '@/lib/data'
import { pageMeta } from '@/lib/seo'
import { StatusChip } from '@/components/Cards'

export const metadata: Metadata = pageMeta({
  title: 'The vision',
  description: 'What Techies Help is for: free practical tools for IT work, honest insight on what’s changing in tech, and transparent sponsorship.',
  path: '/vision',
  kicker: 'The vision',
})

export default async function VisionPage() {
  const [apps, all] = await Promise.all([getApps(), getApps({ includePlanned: true, limit: 500 })])
  const total = all.length
  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'AboutPage', name: 'The vision', url: '/vision' }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Vision', href: '/vision' }]} />
        <span className="eyebrow">The vision</span>
        <h1>Practical tools for people who <span className="grad-text">run technology.</span></h1>
        <p>Search and AI can answer “how do I…?” in seconds. What’s still hard is doing the job quickly and correctly, and knowing which way to go when the choices are expensive. That’s what Techies Help is for.</p>
      </header>

      <section className="section" style={{ paddingTop: 24 }}>
        <div className="pillars">
          <div className="pillar" data-accent="cyan"><span className="n">01 / tools</span><h3>Tools that do the job</h3><p>Small, focused utilities for real IT work: planning, sizing, checking, comparing. They run in your browser and show their working.</p></div>
          <div className="pillar" data-accent="violet"><span className="n">02 / insight</span><h3>Insight you can act on</h3><p>What changes in cloud, Microsoft, virtualisation and data actually mean for the people who run them, and what to do next.</p></div>
          <div className="pillar" data-accent="lime"><span className="n">03 / guides</span><h3>Guides from practice</h3><p>Every tool comes with the reasoning behind it, written by someone who does this work, with answers to the questions people really ask.</p></div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-head"><div><span className="eyebrow">Principles</span><h2>How the new site works</h2></div></div>
        <div className="principles">
          <div><b>Tools first</b><span>Every tool solves one real job, runs in your browser, and doesn’t ask you to sign up.</span></div>
          <div><b>Written by someone who’s done it</b><span>Guides and analysis come from hands-on engineering and architecture work, not from rewriting press releases.</span></div>
          <div><b>Free at the core, forever</b><span>The tools stay free. Sponsorship and advertising pay for hosting and development.</span></div>
          <div><b>Sponsorship is always labelled</b><span>Paid placements and partner articles are clearly marked and use proper <code>{'rel="sponsored"'}</code> links. Sponsors never get editorial control.</span></div>
          <div><b>Privacy-respecting</b><span>Tools process data in your browser where possible. Analytics and ads only load with your consent.</span></div>
          <div><b>Built in the open</b><span>The roadmap below is public. Suggest a tool you wish existed.</span></div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-head"><div><span className="eyebrow">Roadmap</span><h2>What’s live and what’s next</h2></div><Link href="/roadmap" className="link-arrow">Full roadmap →</Link></div>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Scrollable table">
          <table className="result roadmap">
            <thead><tr><th>Tool</th><th>Wave</th><th>Status</th></tr></thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id}>
                  <td><Link href={`/apps/${a.slug}`}><b>{a.icon} {a.name}</b></Link><div className="muted" style={{ fontSize: 14 }}>{a.tagline}</div></td>
                  <td className="mono muted">W{a.wave ?? '4'}</td>
                  <td><StatusChip status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ marginTop: 16 }}>Showing tools that are live or being built. <Link className="accent" href="/roadmap">See all {total} tools on the roadmap →</Link></p>
      </section>

      <div className="cta-band">
        <h2>Want to help keep it free?</h2>
        <p>Sponsor a tool your customers would love, or book a clearly-labelled placement.</p>
        <Link href="/advertise" className="btn primary">See sponsorship options →</Link>
      </div>
    </div>
  )
}
