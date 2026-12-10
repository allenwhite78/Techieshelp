import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'
import { seoTab } from '../lib/seoTab'
import { refreshContent, refreshContentOnDelete } from '../lib/contentCache'

/**
 * Vendors for setup guides (part 2 §4). Each has a hub at /guides/vendor/<slug>, indexable once it has
 * at least 3 published guides. Seeded from src/guides/vendors.ts by `npm run sync:guides`. No logos.
 */
export const Vendors: CollectionConfig = {
  slug: 'vendors',
  admin: {
    useAsTitle: 'name',
    group: 'Setup guides',
    defaultColumns: ['name', 'slug', 'website'],
    preview: (doc) => `/guides/vendor/${doc?.slug ?? ''}`,
    description: 'Vendor hubs at /guides/vendor/<slug>. Names as text only: no logos (logo use needs permission).',
  },
  access: { read: () => true, create: isAdmin, update: isAdmin, delete: isAdmin },
  defaultSort: 'name',
  hooks: { afterChange: [refreshContent], afterDelete: [refreshContentOnDelete] },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            { name: 'summary', label: 'In short', type: 'textarea', required: true, admin: { description: 'What Techies Help covers for this vendor, in our own words. Shown at the top of the hub.' } },
            { name: 'website', type: 'text', admin: { description: 'The vendor’s own site (https).' } },
            {
              name: 'products',
              type: 'array',
              admin: { description: 'Product names exactly as the vendor uses them now. Guides are grouped by these on the hub.', initCollapsed: true },
              fields: [{ name: 'name', type: 'text', required: true }],
            },
            { name: 'trademarkNote', type: 'textarea', admin: { description: 'Leave empty for the standard line: “<Vendor> and <products> are trademarks of their respective owners…”.' } },
          ],
        },
        seoTab,
      ],
    },
    { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { position: 'sidebar' } },
  ],
}
