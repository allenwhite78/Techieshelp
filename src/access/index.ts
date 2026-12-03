import type { Access, FieldAccess } from 'payload'

export const isAdmin: Access = ({ req: { user } }) => Boolean(user)
export const isAdminField: FieldAccess = ({ req: { user } }) => Boolean(user)
export const anyone: Access = () => true

/** Logged-in editors see everything; the public only sees published documents. */
export const publishedOrAdmin: Access = ({ req: { user } }) => {
  if (user) return true
  return { _status: { equals: 'published' } }
}
