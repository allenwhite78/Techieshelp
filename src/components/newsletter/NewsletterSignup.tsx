import Link from 'next/link'
import './newsletter.css'
import { getIntegrations } from '@/lib/data'
import { KIT_EMAIL_FIELD, newsletterConfig } from '@/lib/newsletter'
import NewsletterTrack from './NewsletterTrack'

type Props = {
  /** Unique per page, for the label/input pairing. */
  id: string
  /** `line`: one line at the end of a page or in the footer. `full`: the /newsletter page, with interests. */
  variant?: 'line' | 'full'
}

/**
 * The newsletter sign-up: a plain HTML form that posts straight to Kit (no script, works without JavaScript), so the
 * site never receives the address. Renders nothing until the newsletter is set up in Integrations → Newsletter (Kit).
 * Never a pop-up.
 */
export default async function NewsletterSignup({ id, variant = 'line' }: Props) {
  const cfg = newsletterConfig(await getIntegrations())
  if (!cfg) return null
  const inputId = `nl-${id}`
  const full = variant === 'full'
  return (
    <aside className={`nl nl-${variant}`} aria-labelledby={`${inputId}-h`} data-nosnippet="">
      <form action={cfg.action} method="post" className="nl-form">
        <NewsletterTrack placement={id} />
        <p className="nl-lead" id={`${inputId}-h`}>
          <b>Monthly email:</b> the Patch Tuesday summary plus new guides, tools and walkthroughs.
          {!full && <> <Link href="/newsletter" prefetch={false}>What you get</Link></>}
        </p>
        {full && cfg.interests.length > 0 && (
          <fieldset className="nl-interests">
            <legend>Most interested in (optional)</legend>
            {cfg.interests.map((i, n) => (
              <label key={`${i.name}-${i.value}`} htmlFor={`${inputId}-i${n}`}>
                <input id={`${inputId}-i${n}`} type="checkbox" name={i.name} value={i.value} /> {i.label}
              </label>
            ))}
          </fieldset>
        )}
        <div className="nl-row">
          <label className="sr-only" htmlFor={inputId}>Email address</label>
          <input id={inputId} type="email" name={KIT_EMAIL_FIELD} required autoComplete="email" placeholder="you@company.example" />
          <button type="submit" className="btn">Subscribe</button>
        </div>
        <p className="nl-small">
          Sent with Kit. You’ll get an email to confirm first, and every issue has an unsubscribe link.{' '}
          <Link href="/privacy#newsletter" prefetch={false}>How we handle this</Link>
        </p>
      </form>
    </aside>
  )
}
