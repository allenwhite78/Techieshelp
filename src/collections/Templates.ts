import { audiencesField, editorsPickFields, downloadsTotalField } from '../lib/fields'
import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'
import { seoTab } from '../lib/seoTab'
import { contentDateFields, stampContentDate } from '../lib/contentDate'
import { CATEGORY_LABELS, FORMAT_LABELS } from '../templates/types'

/**
 * Word and PowerPoint templates. The files are built from templates/content/*.yaml in GitHub Actions and shipped
 * in the site image; the page copy is in src/templates/pages.ts. This collection holds what an editor controls:
 * status, the manual QA tick, related links and SEO. Kept in line with the code by `npm run sync:templates`.
 */
export const Templates: CollectionConfig = {
  slug: 'templates',
  labels: { singular: 'Template', plural: 'Templates' },
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'status', 'qaChecked', 'format', 'category'],
    preview: (doc) => `/templates/${doc?.slug ?? ''}`,
    description: 'Each template has a page at /templates/<slug>. A template only goes public when it is Live AND "QA checked" is ticked; until then its page shows as coming soon and is not indexed.',
  },
  access: { read: () => true, create: isAdmin, update: isAdmin, delete: isAdmin },
  defaultSort: 'order',
  hooks: { beforeChange: [stampContentDate] },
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
                { name: 'relatedApps', label: 'Related tools', type: 'relationship', relationTo: 'apps', hasMany: true },
                { name: 'relatedArticles', label: 'Related articles', type: 'relationship', relationTo: 'articles', hasMany: true },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'relatedWalkthroughs', type: 'relationship', relationTo: 'walkthroughs', hasMany: true },
                { name: 'relatedCheatSheets', label: 'Related cheat sheets', type: 'relationship', relationTo: 'cheat-sheets', hasMany: true },
              ],
            },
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
      admin: { position: 'sidebar', description: 'Set from the code.' },
    },
    {
      name: 'qaChecked',
      label: 'QA checked',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Tick after opening the current files in real Office: fonts, placeholders, numbering, contents update, re-colour test and print preview. The normal sync never sets this; npm run approve:templates ticks every live template in one go.',
      },
    },
    { name: 'qaNotes', label: 'QA notes', type: 'textarea', admin: { position: 'sidebar', description: 'What you checked, in which apps and versions.' } },
    { name: 'format', type: 'select', required: true, options: Object.entries(FORMAT_LABELS).map(([value, label]) => ({ label, value })), admin: { position: 'sidebar' } },
    { name: 'category', type: 'select', required: true, options: Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ label, value })), admin: { position: 'sidebar' } },
    { name: 'order', type: 'number', admin: { position: 'sidebar' } },
    audiencesField(), ...editorsPickFields, downloadsTotalField,
    ...contentDateFields,
  ],
}
