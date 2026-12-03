import type { CollectionConfig } from 'payload'
import { isAdmin, publishedOrAdmin } from '../access'
import { slugField } from '../lib/slug'
import { accentField, faqField, sponsorshipField } from '../lib/fields'
import { richEditor } from '../lib/editor'
import { seoTab } from '../lib/seoTab'
import { appComponentOptions } from '../apps/options'

export const Apps: CollectionConfig = {
  slug: 'apps',
  labels: { singular: 'App / tool', plural: 'Apps & tools' },
  admin: {
    useAsTitle: 'name',
    group: 'Content',
    defaultColumns: ['name', 'status', 'appType', '_status', 'order'],
    preview: (doc) => `/apps/${doc?.slug ?? ''}`,
    description: 'Every tool gets its own page at /apps/<slug> with SEO, FAQs, sponsorship and ad slots.',
  },
  access: { read: publishedOrAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  versions: { drafts: true, maxPerDoc: 25 },
  defaultSort: 'order',
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'tagline', type: 'text', required: true, admin: { description: 'Short promise, e.g. "Plan Azure & AWS subnets in seconds".' } },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'The app',
          fields: [
            {
              name: 'appType',
              type: 'select',
              required: true,
              defaultValue: 'internal',
              options: [
                { label: 'Built into this site (React component)', value: 'internal' },
                { label: 'Embedded (iframe, e.g. a separate build)', value: 'embed' },
                { label: 'External link', value: 'external' },
              ],
            },
            {
              name: 'component',
              type: 'select',
              options: appComponentOptions,
              admin: {
                condition: (d) => d?.appType === 'internal',
                description: 'Which coded tool to load. New tools are registered in src/apps/registry.tsx.',
              },
            },
            {
              name: 'embedUrl',
              type: 'text',
              admin: { condition: (d) => d?.appType === 'embed', description: 'URL loaded in the app frame.' },
            },
            {
              name: 'embedHeight',
              type: 'number',
              defaultValue: 720,
              admin: { condition: (d) => d?.appType === 'embed' },
            },
            {
              name: 'externalUrl',
              type: 'text',
              admin: { condition: (d) => d?.appType === 'external' },
            },
          ],
        },
        {
          label: 'Page content',
          fields: [
            {
              name: 'summary',
              type: 'textarea',
              required: true,
              admin: { description: 'What it does, who it’s for — 2–3 sentences. Default meta description and AI summary.' },
            },
            {
              name: 'features',
              type: 'array',
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'description', type: 'text' },
              ],
            },
            {
              name: 'howTo',
              label: 'How to use it',
              type: 'array',
              admin: { description: 'Steps. Also output as HowTo structured data.' },
              fields: [
                { name: 'step', type: 'text', required: true },
                { name: 'detail', type: 'textarea' },
              ],
            },
            { name: 'body', label: 'Guide / background', type: 'richText', editor: richEditor },
            faqField,
          ],
        },
        seoTab,
      ],
    },
    slugField('name'),
    {
      name: 'status',
      type: 'select',
      enumName: 'enum_apps_release_status', // avoid clashing with the drafts "_status" enum
      required: true,
      defaultValue: 'coming-soon',
      admin: { position: 'sidebar' },
      options: [
        { label: 'Live', value: 'live' },
        { label: 'Beta', value: 'beta' },
        { label: 'Coming soon', value: 'coming-soon' },
      ],
    },
    { name: 'icon', type: 'text', defaultValue: '⌘', admin: { position: 'sidebar', description: 'Emoji or 1–2 characters shown as the app glyph.' } },
    accentField,
    { name: 'category', type: 'relationship', relationTo: 'categories', admin: { position: 'sidebar' } },
    { name: 'audience', type: 'text', admin: { position: 'sidebar', description: 'e.g. "Sysadmins, cloud engineers"' } },
    { name: 'featured', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    { name: 'order', type: 'number', defaultValue: 100, admin: { position: 'sidebar', description: 'Lower shows first.' } },
    sponsorshipField,
  ],
}
