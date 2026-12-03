import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'

/**
 * Every request for an old techieshelp.com URL lands here before being redirected.
 * Sort by "hits" to see which old pages still get links/traffic, then add a
 * proper redirect (SEO → Redirects) to a relevant new page or tool.
 */
export const LegacyHits: CollectionConfig = {
  slug: 'legacy-hits',
  labels: { singular: 'Legacy URL hit', plural: 'Legacy URL hits' },
  admin: {
    useAsTitle: 'path',
    group: 'SEO',
    defaultColumns: ['path', 'hits', 'lastReferrer', 'lastSeen', 'redirectedTo'],
    description:
      'Old URLs people and bots are still requesting. High-hit paths are worth mapping to a relevant new page in Redirects.',
  },
  access: { read: isAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  defaultSort: '-hits',
  fields: [
    { name: 'path', type: 'text', required: true, unique: true, index: true },
    { name: 'hits', type: 'number', defaultValue: 0 },
    { name: 'lastSeen', type: 'date' },
    { name: 'lastReferrer', type: 'text' },
    { name: 'redirectedTo', type: 'text' },
  ],
}
