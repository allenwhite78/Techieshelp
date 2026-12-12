import type { CollectionConfig } from 'payload'
import { isAdmin, isAdminField, isEditor } from '../access'

/**
 * Admin users, plus one machine user for the Patch Tuesday bot. The bot signs in with an API key
 * (GitHub secret PAYLOAD_PATCH_BOT_KEY), has role "patch-bot", can't open the admin panel and can only
 * read and write the patchReleases collection.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'email', group: 'Admin', defaultColumns: ['email', 'name', 'role'] },
  auth: { useAPIKey: true },
  access: {
    admin: ({ req: { user } }) => isEditor(user as { role?: string }),
    read: isAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    { name: 'name', type: 'text' },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'admin',
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Patch Tuesday bot (API only)', value: 'patch-bot' },
        { label: 'Site freshness bot (API only)', value: 'freshness-bot' },
        { label: 'Domain Health bot (retired: use the site freshness bot)', value: 'domain-health-bot' },
      ],
      access: { update: isAdminField, create: isAdminField },
      admin: { position: 'sidebar', description: 'Patch Tuesday bot: can only write Patch Tuesday releases through the API. Turn on "Enable API key" below and copy the key into the GitHub secret PAYLOAD_PATCH_BOT_KEY. Site freshness bot: the one bot for scheduled checks. It can only write freshness results and tasks, and read and update Domain Health Hall of Fame entries; its key goes in PAYLOAD_FRESHNESS_BOT_KEY. Domain Health bot: retired; use the site freshness bot instead.' },
    },
  ],
}
