import { refreshContent, refreshContentOnDelete } from '../lib/contentCache'
import type { CollectionConfig } from 'payload'
import { isAdmin, publishedOrAdmin } from '../access'
import { slugField } from '../lib/slug'
import { faqField, sponsorshipField, audiencesField, editorsPickFields } from '../lib/fields'
import { richEditor } from '../lib/editor'
import { seoTab } from '../lib/seoTab'
import { lexicalWordCount } from '../lib/readingTime'
import { contentDateFields, stampContentDate } from '../lib/contentDate'

export const Articles: CollectionConfig = {
  slug: 'articles',
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'author', '_status', 'publishedAt'],
    preview: (doc) => `/articles/${doc?.slug ?? ''}`,
  },
  access: { read: publishedOrAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  versions: { drafts: { autosave: { interval: 2000 } }, maxPerDoc: 25 },
  hooks: { beforeChange: [stampContentDate], afterChange: [refreshContent], afterDelete: [refreshContentOnDelete] },
  defaultSort: '-publishedAt',
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            {
              name: 'excerpt',
              type: 'textarea',
              required: true,
              admin: { description: 'One or two sentences. Used on cards, in feeds and as the default meta description.' },
            },
            {
              name: 'inShort',
              label: 'In short',
              type: 'textarea',
              admin: {
                description: 'Two or three plain sentences that answer the article’s main question on their own. Shown at the top as “In short” and quoted by AI assistants. Leave blank to use the excerpt.',
              },
            },
            { name: 'heroImage', type: 'upload', relationTo: 'media' },
            {
              name: 'keyTakeaways',
              type: 'array',
              labels: { singular: 'Takeaway', plural: 'Key takeaways' },
              admin: {
                description:
                  'The short answer, up front. A "TL;DR" box readers love and that AI search engines quote directly.',
              },
              fields: [{ name: 'point', type: 'text', required: true }],
            },
            { name: 'content', type: 'richText', editor: richEditor, required: true },
            faqField,
          ],
        },
        seoTab,
      ],
    },
    slugField('title'),
    {
      name: 'publishedAt',
      type: 'date',
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
      hooks: {
        beforeChange: [
          ({ siblingData, value }) => {
            if (siblingData?._status === 'published' && !value) return new Date().toISOString()
            return value
          },
        ],
      },
    },
    { name: 'author', type: 'relationship', relationTo: 'authors', required: true, admin: { position: 'sidebar' } },
    { name: 'categories', type: 'relationship', relationTo: 'categories', hasMany: true, admin: { position: 'sidebar' } },
    { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true, admin: { position: 'sidebar' } },
    {
      name: 'relatedApps',
      type: 'relationship',
      relationTo: 'apps',
      hasMany: true,
      admin: { position: 'sidebar', description: 'Tools to promote alongside this article. Tool names in the text are also linked automatically.' },
    },
    { name: 'featured', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    sponsorshipField,
    {
      name: 'readingTime',
      type: 'number',
      admin: { position: 'sidebar', readOnly: true, description: 'Minutes (calculated automatically).' },
      hooks: {
        beforeChange: [({ siblingData }) => Math.max(1, Math.round(lexicalWordCount(siblingData?.content) / 220))],
      },
    },
    audiencesField(), ...editorsPickFields,
    ...contentDateFields,
  ],
}
