import { refreshContent, refreshContentOnDelete } from '../lib/contentCache'
import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'
import { seoTab } from '../lib/seoTab'
import { faqField, audiencesField, editorsPickFields } from '../lib/fields'
import { contentDateFields, stampContentDate } from '../lib/contentDate'
import { WALKTHROUGHS } from '../walkthroughs/catalogue'
import { CATEGORY_LABELS } from '../walkthroughs/types'

/**
 * Animated walkthroughs. The animation itself is code (src/walkthroughs/scenes); this collection holds
 * what an editor can change: intro text, status, related links and SEO. Kept in line with the code by
 * `npm run sync:walkthroughs`.
 */
export const Walkthroughs: CollectionConfig = {
  slug: 'walkthroughs',
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'status', 'category', 'order'],
    preview: (doc) => `/walkthroughs/${doc?.slug ?? ''}`,
    description: 'Each walkthrough has a page at /walkthroughs/<slug>. Planned ones are listed as coming soon and not indexed.',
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
          label: 'Content',
          fields: [
            { name: 'summary', type: 'textarea', admin: { description: 'One or two sentences for cards, feeds and the default meta description.' } },
            { name: 'inShort', label: 'In short', type: 'textarea', admin: { description: 'Two or three sentences that answer the topic on their own. Shown at the top of the page and quoted by AI assistants.' } },
            {
              name: 'keyPoints',
              type: 'array',
              labels: { singular: 'Key point', plural: 'Key points' },
              admin: { description: 'Three to five bullets shown after the intro.', initCollapsed: true },
              fields: [{ name: 'point', type: 'text', required: true }],
            },
            { name: 'intro', type: 'textarea', admin: { description: 'The paragraph above the transcript: what this explains and why it matters.' } },
            {
              type: 'row',
              fields: [
                { name: 'relatedApps', label: 'Related tools', type: 'relationship', relationTo: 'apps', hasMany: true },
                { name: 'relatedArticles', label: 'Related articles', type: 'relationship', relationTo: 'articles', hasMany: true },
              ],
            },
            { name: 'relatedWalkthroughs', type: 'relationship', relationTo: 'walkthroughs', hasMany: true },
            { name: 'relatedCheatSheets', type: 'text', hasMany: true, admin: { description: 'Cheat sheet slugs. Shown once those sheets exist.' } },
            faqField,
          ],
        },
        seoTab,
      ],
    },
    { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { position: 'sidebar', readOnly: true, description: 'Set from the scene in code.' } },
    {
      name: 'sceneSlug',
      type: 'select',
      required: true,
      options: WALKTHROUGHS.map((w) => ({ label: w.title, value: w.slug })),
      admin: { position: 'sidebar', description: 'Which coded scene this page plays.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'planned',
      options: [
        { label: 'Planned', value: 'planned' },
        { label: 'Beta', value: 'beta' },
        { label: 'Live', value: 'live' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      options: Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ label, value })),
      admin: { position: 'sidebar' },
    },
    {
      name: 'notation',
      type: 'select',
      options: ['archimate', 'c4', 'network', 'sequence', 'togaf', 'decision', 'aws', 'azure'].map((v) => ({ label: v, value: v })),
      admin: { position: 'sidebar' },
    },
    { name: 'order', type: 'number', defaultValue: 100, admin: { position: 'sidebar' } },
    audiencesField(), ...editorsPickFields,
    ...contentDateFields,
  ],
}
