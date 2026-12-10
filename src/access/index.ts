import type { Access, FieldAccess } from 'payload'

type U = { role?: string | null } | null | undefined

/** Machine users that sign in with an API key. None of them is an editor. */
export const BOT_ROLES = ['patch-bot', 'freshness-bot'] as const
/** Signed-in editors. Bots are not editors: "patch-bot" can only touch patchReleases, "freshness-bot" only guide freshness. */
export const isEditor = (user: U) => Boolean(user) && !(BOT_ROLES as readonly string[]).includes(user?.role ?? '')
export const isPatchBot = (user: U) => Boolean(user) && user?.role === 'patch-bot'
/** The setup-guides freshness bot (GitHub secret PAYLOAD_FRESHNESS_BOT_KEY). */
export const isFreshnessBot = (user: U) => Boolean(user) && user?.role === 'freshness-bot'

export const isAdmin: Access = ({ req: { user } }) => isEditor(user as U)
export const isAdminField: FieldAccess = ({ req: { user } }) => isEditor(user as U)
export const anyone: Access = () => true

/** Editors see everything; the public only sees published documents. */
export const publishedOrAdmin: Access = ({ req: { user } }) => {
  if (isEditor(user as U)) return true
  return { _status: { equals: 'published' } }
}
