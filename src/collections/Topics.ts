import type { CollectionConfig } from 'payload'
import { anyone, isAdmin } from '../access'
import { refreshContent, refreshContentOnDelete } from '../lib/contentCache'
import { slugField } from '../lib/slug'
import { AREA_LABELS } from '../cheatsheets/types'
import { CATEGORY_LABELS as WALKTHROUGH_CATEGORIES } from '../walkthroughs/types'
import { TOPIC_COLLECTIONS, slugClash } from '../topics/match'

const ITEMS = [...TOPIC_COLLECTIONS] as unknown as ('apps' | 'walkthroughs' | 'guides' | 'templates' | 'cheat-sheets' | 'articles')[]

/**
 * Topic hubs at /topics/<slug> (navigation handoff §5.1). Separate from tool categories, which keep their own
 * /topics/<slug> pages: a topic can't take a category's slug. Membership is set here, by rules, so no content
 * type needs a new field.
 */
export const Topics: CollectionConfig = {
  slug: 'topics',
  admin: {
    useAsTitle: 'name',
    group: 'Taxonomy',
    defaultColumns: ['name', 'slug', 'published', 'order'],
    description: 'Hub pages at /topics/<slug> that gather tools, walkthroughs, guides, templates, cheat sheets and articles about one subject. Tool categories also live under /topics/; a topic can’t use a category’s slug.',
  },
  defaultSort: 'order',
  hooks: {
    afterChange: [refreshContent],
    afterDelete: [refreshContentOnDelete],
    beforeValidate: [
      async ({ data, req }) => {
        const slug = String(data?.slug ?? '')
        if (!slug) return data
        const cats = await req.payload.find({ collection: 'categories', limit: 200, depth: 0, select: { slug: true } as never, req })
        if (slugClash(slug, cats.docs.map((c) => String((c as { slug?: string }).slug ?? '')))) {
          throw new Error(`“${slug}” is already a tool category at /topics/${slug}. Pick another slug for this topic.`)
        }
        return data
      },
    ],
  },
  access: { read: anyone, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField('name'),
    { name: 'published', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar', description: 'Untick to hide the hub. It’s also noindex until it has at least 6 items.' } },
    { name: 'icon', type: 'text', defaultValue: '◆', admin: { position: 'sidebar', description: 'Emoji or 1–2 characters.' } },
    { name: 'order', type: 'number', defaultValue: 100, admin: { position: 'sidebar', description: 'Lower shows first on /topics.' } },
    { name: 'inShort', label: 'In short', type: 'textarea', required: true, admin: { description: '2–3 sentences: what the topic is and what’s on this hub. House voice, no marketing.' } },
    { name: 'description', type: 'textarea', admin: { description: 'Meta description (up to 155 characters).' } },
    {
      type: 'collapsible',
      label: 'What’s in this topic',
      admin: { description: 'An item joins the hub if it matches any rule below, unless it’s in “Leave out”.' },
      fields: [
        { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true, admin: { description: 'Tools and articles with any of these tags.' } },
        { name: 'categories', type: 'relationship', relationTo: 'categories', hasMany: true, admin: { description: 'Tools and articles in any of these categories.' } },
        { name: 'walkthroughCategories', type: 'select', hasMany: true, options: Object.entries(WALKTHROUGH_CATEGORIES).map(([value, label]) => ({ label, value })) },
        { name: 'walkthroughNotations', type: 'select', hasMany: true, admin: { description: 'Walkthroughs drawn in any of these notations.' }, options: ['archimate', 'c4', 'togaf', 'network', 'sequence', 'decision', 'aws', 'azure'].map((v) => ({ label: v, value: v })) },
        { name: 'cheatSheetAreas', type: 'select', hasMany: true, options: Object.entries(AREA_LABELS).map(([value, label]) => ({ label, value })) },
        { name: 'vendors', label: 'Guide vendors', type: 'relationship', relationTo: 'vendors', hasMany: true },
        { name: 'keywords', label: 'Title keywords', type: 'text', hasMany: true, admin: { description: 'Any item whose title contains one of these as a whole word or phrase (case doesn’t matter). “AWS” matches “AWS IAM” but not “laws”.' } },
        { name: 'include', label: 'Add by hand', type: 'relationship', relationTo: ITEMS, hasMany: true },
        { name: 'exclude', label: 'Leave out', type: 'relationship', relationTo: ITEMS, hasMany: true, admin: { description: 'Wins over every rule.' } },
      ],
    },
    { name: 'startHere', label: 'Start here', type: 'relationship', relationTo: ITEMS, hasMany: true, maxRows: 3, admin: { description: 'Up to 3 items shown first. They don’t have to match the rules.' } },
    {
      name: 'links',
      label: 'Also on Techies Help',
      type: 'array',
      admin: { description: 'Links to pages that aren’t content items, such as a reference page or the Patch Tuesday hub. Site paths only.' },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'href', type: 'text', required: true, validate: (v: unknown) => (typeof v === 'string' && /^\/[a-z0-9\-/]*$/.test(v) ? true : 'Use a site path such as /reference/archimate') },
      ],
    },
    { name: 'related', label: 'Related topics', type: 'relationship', relationTo: 'topics', hasMany: true },
  ],
}
