import type { CollectionConfig } from 'payload'
import { anyone, isAdmin, isAdminField } from '../access'

export const Sponsors: CollectionConfig = {
  slug: 'sponsors',
  admin: {
    useAsTitle: 'name',
    group: 'Monetisation',
    defaultColumns: ['name', 'showInSupportersStrip', 'updatedAt'],
  },
  access: { read: anyone, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'url', type: 'text', required: true, admin: { description: 'Destination link (UTM tags are added automatically).' } },
    { name: 'tagline', type: 'text' },
    {
      name: 'showInSupportersStrip',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Show this sponsor in the "Supported by" strip on the homepage.' },
    },
    {
      type: 'collapsible',
      label: 'Private deal notes (admin only)',
      admin: { initCollapsed: true },
      fields: [
        { name: 'contactName', type: 'text', access: { read: isAdminField } },
        { name: 'contactEmail', type: 'email', access: { read: isAdminField } },
        { name: 'dealNotes', type: 'textarea', access: { read: isAdminField } },
      ],
    },
  ],
}
