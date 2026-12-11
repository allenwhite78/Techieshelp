import type { Metadata } from 'next'
import Link from '../../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'

export const metadata: Metadata = { title: 'Check your inbox', robots: { index: false, follow: true } }

/** Where Kit sends people after they sign up (set as the form's redirect in Kit). Not indexed. */
export default function NewsletterThanksPage() {
  return (
    <div className="wrap">
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Newsletter', href: '/newsletter' }, { name: 'Check your inbox', href: '/newsletter/thanks' }]} />
        <span className="eyebrow">Newsletter</span>
        <h1>Nearly there: check your inbox.</h1>
        <p>We’ve asked Kit to send you a confirmation email. Select the link in it to finish signing up. If it hasn’t arrived in a few minutes, check your junk folder.</p>
        <p><Link href="/patch-tuesday">See this month’s Patch Tuesday</Link> · <Link href="/guides">Browse the setup guides</Link></p>
      </header>
    </div>
  )
}
