import type { CollectionConfig } from 'payload'
import { anyone, isAdmin } from '../access'
import { slugField } from '../lib/slug'

export const Authors: CollectionConfig = {
  slug: 'authors',
  admin: {
    useAsTitle: 'name',
    group: 'Content',
    description: 'Real, named authors with credentials — a key trust (E-E-A-T) signal for Google and AI search.',
  },
  access: { read: anyone, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField('name'),
    { name: 'role', type: 'text', admin: { description: 'e.g. "Lead Solutions Architect · 25 years in IT"' } },
    { name: 'shortBio', type: 'textarea', admin: { description: 'One or two sentences shown under articles.' } },
    { name: 'bio', type: 'textarea', admin: { description: 'Longer bio for the About page.' } },
    { name: 'avatar', type: 'upload', relationTo: 'media' },
    {
      name: 'expertise',
      type: 'text',
      hasMany: true,
      admin: { description: 'Topics you know deeply, e.g. Azure, VMware, Exchange, AWS, Data integration.' },
    },
    {
      name: 'links',
      type: 'array',
      admin: { description: 'Profiles that prove who you are (LinkedIn, GitHub…). Output as schema.org sameAs.' },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'url', type: 'text', required: true },
      ],
    },
  ],
}
