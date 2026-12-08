import { refreshContent, refreshContentOnDelete } from '../lib/contentCache'
import type { CollectionConfig } from 'payload'
import { anyone, isAdmin } from '../access'
import { slugField } from '../lib/slug'
import { accentField } from '../lib/fields'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: {
    useAsTitle: 'name',
    group: 'Taxonomy',
    defaultColumns: ['name', 'slug', 'order', 'accent'],
    description: 'Broad areas used to group tools and articles. Each has a page at /topics/<slug>.',
  },
  defaultSort: 'order',
  hooks: { afterChange: [refreshContent], afterDelete: [refreshContentOnDelete] },
  access: { read: anyone, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField('name'),
    { name: 'description', type: 'textarea', admin: { description: 'Shown on the topic page and used as its meta description.' } },
    { name: 'icon', type: 'text', defaultValue: '◆', admin: { position: 'sidebar', description: 'Emoji or 1–2 characters.' } },
    { name: 'order', type: 'number', defaultValue: 100, admin: { position: 'sidebar', description: 'Lower shows first in menus.' } },
    accentField,
  ],
}
