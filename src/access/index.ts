import type { Access, FieldAccess } from 'payload'

type U = { role?: string | null } | null | undefined

/** Machine users that sign in with an API key. None of them is an editor. */
export const BOT_ROLES = ['patch-bot', 'freshness-bot', 'domain-health-bot'] as const
/** Signed-in editors. Bots are not editors: "patch-bot" can only touch patchReleases; "freshness-bot" only freshness results, tasks and Hall of Fame entries. */
export const isEditor = (user: U) => Boolean(user) && !(BOT_ROLES as readonly string[]).includes(user?.role ?? '')
export const isPatchBot = (user: U) => Boolean(user) && user?.role === 'patch-bot'
/** The site bot for scheduled checks (GitHub secret PAYLOAD_FRESHNESS_BOT_KEY): content freshness and the Domain Health Hall of Fame. */
export const isFreshnessBot = (user: U) => Boolean(user) && user?.role === 'freshness-bot'
/**
 * Who may read and update Hall of Fame entries from the scheduled job: the site freshness bot (one bot for the whole
 * site; Chalks, 12 Dec 2026). "domain-health-bot" is the retired separate role, still accepted so an existing user
 * keeps working; new set-ups use the freshness bot.
 */
export const isDomainHealthBot = (user: U) => Boolean(user) && (user?.role === 'freshness-bot' || user?.role === 'domain-health-bot')

export const isAdmin: Access = ({ req: { user } }) => isEditor(user as U)
export const isAdminField: FieldAccess = ({ req: { user } }) => isEditor(user as U)
export const anyone: Access = () => true

/** Editors see everything; the public only sees published documents. */
export const publishedOrAdmin: Access = ({ req: { user } }) => {
  if (isEditor(user as U)) return true
  return { _status: { equals: 'published' } }
}
