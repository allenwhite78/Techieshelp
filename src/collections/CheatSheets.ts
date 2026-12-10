import { audiencesField, editorsPickFields, downloadsTotalField } from '../lib/fields'
import { refreshContent, refreshContentOnDelete } from '../lib/contentCache'
import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'
import { seoTab } from '../lib/seoTab'
import { contentDateFields, stampContentDate } from '../lib/contentDate'
import { CHEATSHEETS } from '../cheatsheets/catalogue'
import { AREA_LABELS } from '../cheatsheets/types'

/**
 * Cheat sheets. The content is code (src/cheatsheets/sheets/<slug>.ts) so every line is reviewed in a PR;
 * this collection holds what an editor can change: status, related links and SEO. Kept in line with the code
 * by `npm run sync:cheatsheets`. PDFs are rendered in GitHub Actions and shipped in the site image.
 */
export const CheatSheets: CollectionConfig = {
  slug: 'cheat-sheets',
  labels: { singular: 'Cheat sheet', plural: 'Cheat sheets' },
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'status', 'area', 'order'],
    preview: (doc) => `/cheat-sheets/${doc?.slug ?? ''}`,
    description: 'Each cheat sheet has a page at /cheat-sheets/<slug>. The content itself is in the code; planned sheets show as coming soon and are not indexed.',
  },
  access: { read: () => true, create: isAdmin, update: isAdmin, delete: isAdmin },
  defaultSort: 'order',
  hooks: { beforeChange: [stampContentDate], afterChange: [refreshContent], afterDelete: [refreshContentOnDelete] },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Links',
          fields: [
            { name: 'summary', type: 'textarea', admin: { description: 'Optional: replaces the summary from the code on cards and feeds.' } },
            {
              type: 'row',
              fields: [
                { name: 'relatedApps', label: 'Related tools', type: 'relationship', relationTo: 'apps', hasMany: true, admin: { description: 'The first is the “Related tool” card at the top.' } },
                { name: 'relatedArticles', label: 'Related articles', type: 'relationship', relationTo: 'articles', hasMany: true },
              ],
            },
            { name: 'relatedWalkthroughs', type: 'relationship', relationTo: 'walkthroughs', hasMany: true },
          ],
        },
        seoTab,
      ],
    },
    { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { position: 'sidebar', readOnly: true, description: 'Set from the code.' } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'planned',
      options: [
        { label: 'Planned', value: 'planned' },
        { label: 'Live', value: 'live' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'area', type: 'select', required: true, options: Object.entries(AREA_LABELS).map(([value, label]) => ({ label, value })), admin: { position: 'sidebar' } },
    { name: 'order', type: 'number', admin: { position: 'sidebar' } },
    audiencesField(), ...editorsPickFields, downloadsTotalField,
    ...contentDateFields,
  ],
}

export const CHEATSHEET_SLUGS = CHEATSHEETS.map((c) => c.slug)
