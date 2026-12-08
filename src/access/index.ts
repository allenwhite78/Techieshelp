import type { Access, FieldAccess } from 'payload'

type U = { role?: string | null } | null | undefined

/** Signed-in editors. The "patch-bot" API user is not an editor: it can only touch patchReleases. */
export const isEditor = (user: U) => Boolean(user) && user?.role !== 'patch-bot'
export const isPatchBot = (user: U) => Boolean(user) && user?.role === 'patch-bot'

export const isAdmin: Access = ({ req: { user } }) => isEditor(user as U)
export const isAdminField: FieldAccess = ({ req: { user } }) => isEditor(user as U)
export const anyone: Access = () => true

/** Editors see everything; the public only sees published documents. */
export const publishedOrAdmin: Access = ({ req: { user } }) => {
  if (isEditor(user as U)) return true
  return { _status: { equals: 'published' } }
}
