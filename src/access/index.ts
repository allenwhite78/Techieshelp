import type { Access, FieldAccess } from 'payload'

type U = { role?: string | null } | null | undefined

/** Machine users that sign in with an API key. None of them is an editor. */
export const BOT_ROLES = ['patch-bot', 'site-bot', 'freshness-bot', 'domain-health-bot'] as const
/** Signed-in editors. Bots are not editors: "patch-bot" can only touch patchReleases; "site-bot" only freshness results, its tasks and Hall of Fame entries. */
export const isEditor = (user: U) => Boolean(user) && !(BOT_ROLES as readonly string[]).includes(user?.role ?? '')
export const isPatchBot = (user: U) => Boolean(user) && user?.role === 'patch-bot'
/**
 * The one site bot for every scheduled job (Chalks, 12 Dec 2026; GitHub secret PAYLOAD_SITE_BOT_KEY): guide and
 * site freshness and the Domain Health Hall of Fame. "freshness-bot" and "domain-health-bot" are the retired per-job
 * roles, still accepted until Chalks has switched over (neither was ever set up on the live site).
 */
export const SITE_BOT_ROLES = ['site-bot', 'freshness-bot', 'domain-health-bot'] as const
export const isSiteBot = (user: U) => Boolean(user) && (SITE_BOT_ROLES as readonly string[]).includes(user?.role ?? '')
/** Freshness jobs (guides and the rest of the site): the site bot. */
export const isFreshnessBot = isSiteBot
/** The Domain Health Hall of Fame job: the site bot. */
export const isDomainHealthBot = isSiteBot

export const isAdmin: Access = ({ req: { user } }) => isEditor(user as U)
export const isAdminField: FieldAccess = ({ req: { user } }) => isEditor(user as U)
export const anyone: Access = () => true

/** Editors see everything; the public only sees published documents. */
export const publishedOrAdmin: Access = ({ req: { user } }) => {
  if (isEditor(user as U)) return true
  return { _status: { equals: 'published' } }
}
