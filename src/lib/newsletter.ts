/**
 * Newsletter sign-up settings (competitive improvements §4). Visitors' browsers post the form straight to Kit, so the
 * site never sees or stores an email address. The sign-up only appears once it's switched on, the Kit form action is
 * set, and double opt-in is confirmed, because the form tells people to expect a confirmation email.
 */

/** Kit's own help describes the action as ending in "{form ID}/subscriptions". */
export const KIT_ACTION = /^https:\/\/[a-z0-9.-]+\/[^\s?#]*\d+\/subscriptions$/i

/** Kit's help names the email field email_address for forms pointed at Kit. */
export const KIT_EMAIL_FIELD = 'email_address'

export type NewsletterInterest = { label: string; name: string; value: string }
export type NewsletterConfig = { action: string; interests: NewsletterInterest[] }

type Source = {
  newsletterEnabled?: boolean | null
  kitFormAction?: string | null
  kitDoubleOptIn?: boolean | null
  newsletterInterests?: { label?: string | null; fieldName?: string | null; fieldValue?: string | null }[] | null
}

const NAME = /^[A-Za-z0-9_[\]-]{1,64}$/

/** The sign-up config, or null when the newsletter shouldn't show. */
export function newsletterConfig(s: Source | null | undefined): NewsletterConfig | null {
  if (!s?.newsletterEnabled || s.kitDoubleOptIn !== true) return null
  const action = s.kitFormAction?.trim()
  if (!action || !KIT_ACTION.test(action)) return null
  const interests = (s.newsletterInterests ?? [])
    .map((i) => ({ label: i.label?.trim() ?? '', name: i.fieldName?.trim() ?? '', value: i.fieldValue?.trim() ?? '' }))
    .filter((i) => i.label && i.value && NAME.test(i.name) && i.name !== KIT_EMAIL_FIELD)
  return { action, interests }
}
