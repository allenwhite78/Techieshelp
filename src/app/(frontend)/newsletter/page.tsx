import type { Metadata } from 'next'
import Link from '../../../components/Link'
import { notFound } from 'next/navigation'
import Breadcrumbs from '@/components/Breadcrumbs'
import NewsletterSignup from '@/components/newsletter/NewsletterSignup'
import { getIntegrations } from '@/lib/data'
import { newsletterConfig } from '@/lib/newsletter'
import { pageMeta } from '@/lib/seo'

const DESCRIPTION = 'A monthly email from Techies Help: the Patch Tuesday summary (what to patch first), plus new setup guides, tools and walkthroughs. You confirm by email before you’re added, and you can unsubscribe any time.'

export async function generateMetadata(): Promise<Metadata> {
  const live = newsletterConfig(await getIntegrations())
  if (!live) return { title: 'Not found', robots: { index: false } }
  return pageMeta({ title: 'Newsletter', description: DESCRIPTION, path: '/newsletter', kicker: 'Newsletter' })
}

/** /newsletter: what the monthly email contains, and the full sign-up with interests. Hidden until it's set up. */
export default async function NewsletterPage() {
  if (!newsletterConfig(await getIntegrations())) notFound()
  return (
    <div className="wrap">
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Newsletter', href: '/newsletter' }]} />
        <span className="eyebrow">Newsletter</span>
        <h1>One useful email a month.</h1>
        <p>{DESCRIPTION}</p>
      </header>
      <section className="section" aria-labelledby="nl-what">
        <h2 id="nl-what">What’s in it</h2>
        <ul>
          <li><b>Patch Tuesday:</b> how many fixes, which are already exploited, and what to patch first, with a link to the <Link href="/patch-tuesday">full month</Link>.</li>
          <li><b>New on the site:</b> setup guides, tools, walkthroughs and cheat sheets published since the last issue.</li>
          <li><b>One walkthrough to watch:</b> an animated explainer worth five minutes.</li>
        </ul>
        <p>Every issue is checked by a person before it’s sent. Nothing is sent automatically.</p>
      </section>
      <NewsletterSignup id="newsletter-page" variant="full" />
      <section className="section" aria-labelledby="nl-privacy">
        <h2 id="nl-privacy">Your address</h2>
        <p>The form sends your address straight from your browser to Kit, the service that sends the email. Techies Help never stores it. Kit sends a confirmation email first, and you’re only added once you confirm. Every email has an unsubscribe link. More in the <Link href="/privacy#newsletter">privacy notice</Link>.</p>
      </section>
    </div>
  )
}
