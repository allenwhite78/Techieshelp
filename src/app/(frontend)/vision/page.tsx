import type { Metadata } from 'next'
import Link from 'next/link'
import JsonLd from '@/components/JsonLd'
import { getApps } from '@/lib/data'
import { pageMeta } from '@/lib/seo'
import { StatusChip } from '@/components/Cards'

export const metadata: Metadata = pageMeta({
  title: 'The vision: Techies Help, rebuilt',
  description: 'Techies Help helped 20–30k engineers a day as a blog. Here is what it’s becoming: free practical tools, honest insight, and transparent sponsorship.',
  path: '/vision',
  kicker: 'The vision',
})

export default async function VisionPage() {
  const apps = await getApps()
  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'AboutPage', name: 'The vision', url: '/vision' }} />
      <header className="page-head">
        <span className="eyebrow">The vision</span>
        <h1>Same name. Same purpose. <span className="grad-text">New shape.</span></h1>
        <p>Techies Help has always existed for one reason: to get an engineer unstuck. For fifteen years that meant blog posts. Now it means tools you can use, and insight you can trust.</p>
      </header>

      <section className="section" style={{ paddingTop: 24 }}>
        <ol className="timeline">
          <li data-accent="blue">
            <span className="when">2000s – 2020</span>
            <h3>The blog</h3>
            <p>Fixes, walkthroughs and lessons from real Microsoft, VMware and infrastructure work — written up as they happened. At its peak, 20–30 thousand engineers a day found an answer here.</p>
          </li>
          <li data-accent="amber">
            <span className="when">2020 – 2026</span>
            <h3>The quiet years</h3>
            <p>The day job got bigger. The blog went still. The questions didn’t stop — they just moved from “how do I configure this?” to “which way should we go, and what will it cost?”</p>
          </li>
          <li data-accent="cyan">
            <span className="when">Now</span>
            <h3>Tools + insight</h3>
            <p>Search engines and AI now answer the simple “how do I” questions. What’s still missing is <em>doing</em> the job quickly and getting a practitioner’s judgement. That’s what Techies Help is for now.</p>
          </li>
        </ol>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-head"><div><span className="eyebrow">Principles</span><h2>How the new site works</h2></div></div>
        <div className="principles">
          <div><b>Tools first</b><span>Every tool solves one real job, runs in your browser, and doesn’t ask you to sign up.</span></div>
          <div><b>Written by someone who’s done it</b><span>Guides and analysis come from hands-on engineering and architecture work, not from rewriting press releases.</span></div>
          <div><b>Free at the core, forever</b><span>The tools stay free. Sponsorship and advertising pay for hosting and development.</span></div>
          <div><b>Sponsorship is always labelled</b><span>Paid placements and partner articles are clearly marked and use proper rel="sponsored" links. Sponsors never get editorial control.</span></div>
          <div><b>Privacy-respecting</b><span>Tools process data in your browser where possible. Analytics and ads only load with your consent.</span></div>
          <div><b>Built in the open</b><span>The roadmap below is public. Suggest a tool you wish existed.</span></div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-head"><div><span className="eyebrow">Roadmap</span><h2>What’s live and what’s next</h2></div><Link href="/apps" className="link-arrow">All tools →</Link></div>
        <div className="table-wrap">
          <table className="result">
            <thead><tr><th>Tool</th><th>What it does</th><th>Status</th></tr></thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id}>
                  <td><Link href={`/apps/${a.slug}`}><b>{a.icon} {a.name}</b></Link></td>
                  <td style={{ whiteSpace: 'normal' }} className="muted">{a.tagline}</td>
                  <td><StatusChip status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="cta-band">
        <h2>Want to help keep it free?</h2>
        <p>Sponsor a tool your customers would love, or book a clearly-labelled placement.</p>
        <Link href="/advertise" className="btn primary">See sponsorship options →</Link>
      </div>
    </div>
  )
}
