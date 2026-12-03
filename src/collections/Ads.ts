import type { CollectionConfig } from 'payload'
import { anyone, isAdmin, isAdminField } from '../access'
import { AD_SLOTS } from '../lib/adSlots'

export const Ads: CollectionConfig = {
  slug: 'ads',
  labels: { singular: 'Ad placement', plural: 'Ad placements' },
  admin: {
    useAsTitle: 'name',
    group: 'Monetisation',
    defaultColumns: ['name', 'source', 'slots', 'active', 'impressions', 'clicks', 'endDate'],
    description:
      'Schedule direct sponsor ads, Google AdSense units or custom ad code into any slot. Several ads in one slot rotate by weight.',
  },
  access: { read: anyone, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'name', type: 'text', required: true, admin: { description: 'Internal name, e.g. "Acme Backup — Q1 sidebar".' } },
    {
      type: 'row',
      fields: [
        { name: 'active', type: 'checkbox', defaultValue: true },
        { name: 'weight', type: 'number', defaultValue: 1, min: 1, admin: { description: 'Rotation weight.' } },
      ],
    },
    {
      name: 'slots',
      type: 'select',
      hasMany: true,
      required: true,
      options: AD_SLOTS.map((s) => ({ label: s.label, value: s.value })),
    },
    {
      name: 'source',
      type: 'select',
      required: true,
      defaultValue: 'direct',
      options: [
        { label: 'Direct sponsor (image / native card)', value: 'direct' },
        { label: 'Google AdSense unit', value: 'adsense' },
        { label: 'Custom HTML / ad-network code', value: 'html' },
      ],
    },
    // --- Direct
    {
      type: 'group',
      name: 'direct',
      label: 'Direct sponsor creative',
      admin: { condition: (d) => d?.source === 'direct' },
      fields: [
        { name: 'sponsor', type: 'relationship', relationTo: 'sponsors' },
        {
          name: 'format',
          type: 'select',
          defaultValue: 'native',
          options: [
            { label: 'Native card (logo + headline + text) — recommended', value: 'native' },
            { label: 'Image banner', value: 'banner' },
          ],
        },
        { name: 'image', type: 'upload', relationTo: 'media', admin: { description: 'Banner image, or optional image for native card.' } },
        { name: 'headline', type: 'text' },
        { name: 'body', type: 'textarea' },
        { name: 'cta', type: 'text', defaultValue: 'Learn more' },
        { name: 'url', type: 'text', admin: { description: 'Overrides the sponsor’s default link.' } },
      ],
    },
    // --- AdSense
    {
      type: 'group',
      name: 'adsense',
      label: 'AdSense unit',
      admin: {
        condition: (d) => d?.source === 'adsense',
        description: 'Publisher ID comes from Settings → Analytics & Ads. Create the unit in AdSense and paste its slot ID.',
      },
      fields: [
        { name: 'adSlotId', type: 'text' },
        {
          name: 'adFormat',
          type: 'select',
          defaultValue: 'auto',
          options: ['auto', 'fluid', 'rectangle', 'horizontal', 'vertical'].map((v) => ({ label: v, value: v })),
        },
        { name: 'layoutKey', type: 'text', admin: { description: 'Only for in-feed/in-article units.' } },
      ],
    },
    // --- HTML
    {
      name: 'html',
      type: 'code',
      admin: {
        language: 'html',
        condition: (d) => d?.source === 'html',
        description: 'Third-party ad code. Rendered inside a sandboxed frame so it can’t break the page.',
      },
    },
    {
      name: 'htmlHeight',
      type: 'number',
      defaultValue: 250,
      admin: { condition: (d) => d?.source === 'html', description: 'Frame height in pixels.' },
    },
    // --- Targeting & schedule
    {
      type: 'collapsible',
      label: 'Targeting & schedule',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'startDate', type: 'date' },
            { name: 'endDate', type: 'date' },
          ],
        },
        {
          name: 'onlyApps',
          type: 'relationship',
          relationTo: 'apps',
          hasMany: true,
          admin: { description: 'Limit to these app pages (e.g. a sponsor who bought one tool). Empty = everywhere.' },
        },
        {
          name: 'onlyCategories',
          type: 'relationship',
          relationTo: 'categories',
          hasMany: true,
          admin: { description: 'Limit to articles/apps in these categories. Empty = everywhere.' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'impressions', type: 'number', defaultValue: 0, admin: { readOnly: true }, access: { read: isAdminField } },
        { name: 'clicks', type: 'number', defaultValue: 0, admin: { readOnly: true }, access: { read: isAdminField } },
      ],
    },
  ],
}
