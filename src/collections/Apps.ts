import { refreshContent, refreshContentOnDelete } from '../lib/contentCache'
import type { CollectionConfig } from 'payload'
import { isAdmin, publishedOrAdmin } from '../access'
import { slugField } from '../lib/slug'
import { accentField, faqField, sponsorshipField, audiencesField, editorsPickFields, downloadsTotalField, liveAtField } from '../lib/fields'
import { richEditor } from '../lib/editor'
import { seoTab } from '../lib/seoTab'
import { appComponentOptions } from '../apps/options'
import { contentDateFields, stampContentDate } from '../lib/contentDate'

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
  hooks: { beforeChange: [stampContentDate], afterChange: [refreshContent], afterDelete: [refreshContentOnDelete] },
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
        { label: 'In development (listed, not indexed)', value: 'coming-soon' },
        { label: 'Planned (roadmap only, not indexed)', value: 'planned' },
      ],
    },
    {
      name: 'wave',
      type: 'select',
      defaultValue: '4',
      admin: { position: 'sidebar', description: 'Delivery wave on the public roadmap.' },
      options: [
        { label: 'Wave 1 · Quick wins', value: '1' },
        { label: 'Wave 2 · Security & trust', value: '2' },
        { label: 'Wave 3 · Decision tools', value: '3' },
        { label: 'Wave 4 · Backlog', value: '4' },
        { label: 'Wave 5 · Community toolbox', value: '5' },
        { label: "Wave 6 · Engineer's toolbox", value: '6' },
        { label: 'Wave 7 · New frontiers: quick wins', value: '7' },
        { label: 'Wave 8 · New frontiers: depth', value: '8' },
        { label: 'Wave 9 · Flagships', value: '9' },
        { label: 'Wave 10 · Network & DNS lookups', value: '10' },
      ],
    },
    {
      name: 'processing',
      type: 'select',
      defaultValue: 'browser',
      admin: { position: 'sidebar', description: 'Shown on the tool page so people know whether data leaves their browser.' },
      options: [
        { label: 'Runs in the browser (nothing uploaded)', value: 'browser' },
        { label: 'Uses a server / AI service', value: 'ai' },
        { label: 'Runs an AI model on the device (downloads once)', value: 'local-ai' },
        { label: 'Looks up public DNS / registry data from the browser', value: 'lookup' },
        { label: 'Asks our server for the visitor’s own IP (nothing logged)', value: 'echo' },
      ],
    },
    { name: 'icon', type: 'text', defaultValue: '⌘', admin: { position: 'sidebar', description: 'Emoji or 1–2 characters shown as the app glyph.' } },
    accentField,
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      required: true,
      admin: { position: 'sidebar', description: 'The first one is the primary category (used in breadcrumbs).' },
    },
    { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true, admin: { position: 'sidebar' } },
    {
      name: 'linkKeywords',
      label: 'Auto-link phrases',
      type: 'text',
      hasMany: true,
      admin: {
        position: 'sidebar',
        description:
          'Phrases that automatically link to this tool when they appear in articles (first mention only), e.g. "subnet", "CIDR". The tool name is always included.',
      },
    },
    {
      name: 'relatedApps',
      type: 'relationship',
      relationTo: 'apps',
      hasMany: true,
      admin: { position: 'sidebar', description: 'Hand-picked related tools. Empty = picked automatically from shared categories and tags.' },
      filterOptions: ({ id }) => ({ id: { not_equals: id } }),
    },
    // Old free-text audience, replaced by `audiences`. Kept (hidden) so nothing is lost until every tool is tagged.
    { name: 'audience', type: 'text', admin: { hidden: true } },
    { name: 'featured', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    { name: 'order', type: 'number', defaultValue: 100, admin: { position: 'sidebar', description: 'Lower shows first.' } },
    sponsorshipField,
    audiencesField(), ...editorsPickFields, downloadsTotalField, liveAtField,
    ...contentDateFields,
  ],
}
