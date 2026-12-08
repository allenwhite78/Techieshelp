import { refreshContent, refreshContentOnDelete } from '../lib/contentCache'
import type { CollectionConfig } from 'payload'
import { anyone, isAdmin } from '../access'
import { slugField } from '../lib/slug'

/**
 * Tags are shared by tools and articles. Each tag gets a page at /tags/<slug>
 * listing everything tagged with it, which builds strong internal links between
 * related tools and articles.
 */
export const Tags: CollectionConfig = {
  slug: 'tags',
  admin: {
    useAsTitle: 'name',
    group: 'Taxonomy',
    defaultColumns: ['name', 'slug', 'updatedAt'],
    description: 'Specific subjects (e.g. "Exchange", "Terraform", "Subnetting"). Use categories for broad areas.',
  },
  hooks: { afterChange: [refreshContent], afterDelete: [refreshContentOnDelete] },
  access: { read: anyone, create: isAdmin, update: isAdmin, delete: isAdmin },
  defaultSort: 'name',
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    slugField('name'),
    {
      name: 'description',
      type: 'textarea',
      admin: { description: 'One or two sentences shown on the tag page — helps the page rank on its own.' },
    },
  ],
}
