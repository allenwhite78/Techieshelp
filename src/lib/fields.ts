import type { Field } from 'payload'
import { audienceOptions } from './audiences'

/** Question/answer pairs. Rendered visibly and as FAQPage structured data (good for SEO, AI answers and GEO). */
export const faqField: Field = {
  name: 'faqs',
  label: 'FAQs',
  type: 'array',
  admin: {
    description: 'Shown on the page and output as FAQ structured data. Write answers that stand on their own — AI search engines quote them.',
    initCollapsed: true,
  },
  fields: [
    { name: 'question', type: 'text', required: true },
    { name: 'answer', type: 'textarea', required: true },
  ],
}

export const accentField: Field = {
  name: 'accent',
  type: 'select',
  defaultValue: 'cyan',
  admin: { position: 'sidebar', description: 'Colour used for this item’s glow and badges.' },
  options: [
    { label: 'Cyan', value: 'cyan' },
    { label: 'Violet', value: 'violet' },
    { label: 'Lime', value: 'lime' },
    { label: 'Amber', value: 'amber' },
    { label: 'Rose', value: 'rose' },
    { label: 'Blue', value: 'blue' },
  ],
}

/** Sponsorship / paid-content disclosure. Sponsored content is always labelled publicly and links get rel="sponsored". */
export const sponsorshipField: Field = {
  name: 'sponsorship',
  type: 'group',
  admin: { position: 'sidebar' },
  fields: [
    {
      name: 'isSponsored',
      type: 'checkbox',
      label: 'Sponsored / paid placement',
      defaultValue: false,
    },
    {
      name: 'sponsor',
      type: 'relationship',
      relationTo: 'sponsors',
      admin: { condition: (_, s) => Boolean(s?.isSponsored) },
    },
    {
      name: 'label',
      type: 'text',
      defaultValue: 'Sponsored',
      admin: {
        condition: (_, s) => Boolean(s?.isSponsored),
        description: 'Public disclosure label, e.g. "Sponsored", "In partnership with", "Supported by".',
      },
    },
  ],
}

/**
 * Who it's for: a fixed multi-select shared by every content type (src/lib/audiences.ts).
 * Required for new items created in the admin; items that existed before the taxonomy may be empty until tagged.
 */
export const audiencesField = (defaultValue?: string[]): Field => ({
  name: 'audiences',
  label: 'Who it’s for',
  type: 'select',
  hasMany: true,
  options: audienceOptions,
  ...(defaultValue ? { defaultValue } : {}),
  admin: { position: 'sidebar', description: 'Drives the “Who it’s for” chip, the audience filters and the role lists.' },
  // Required when an editor creates an item in the admin; seed scripts (no signed-in user) may leave it empty.
  validate: (value: unknown, { operation, req }: { operation?: string; req?: { user?: unknown } }) =>
    operation === 'create' && req?.user && (!Array.isArray(value) || value.length === 0) ? 'Choose at least one audience.' : true,
})

/** Editor's picks (engagement handoff §8): a curated flag with a one-line reason and a manual order. */
export const editorsPickFields: Field[] = [
  { name: 'editorsPick', label: 'Editor’s pick', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
  {
    name: 'editorsPickNote',
    label: 'Why we picked it',
    type: 'text',
    maxLength: 120,
    admin: { position: 'sidebar', condition: (d) => Boolean(d?.editorsPick), description: 'One line, up to 120 characters.' },
  },
  { name: 'editorsPickOrder', label: 'Pick order', type: 'number', admin: { position: 'sidebar', condition: (d) => Boolean(d?.editorsPick), description: 'Lower shows first.' } },
]

/** All-time download count, incremented by /dl/ and the download beacon in the same transaction as itemStats. */
export const downloadsTotalField: Field = {
  name: 'downloadsTotal',
  label: 'Downloads (all time)',
  type: 'number',
  defaultValue: 0,
  // Only the counters write it (raw SQL), so an admin save can never overwrite a newer count.
  access: { create: () => false, update: () => false },
  admin: { position: 'sidebar', readOnly: true, description: 'Counted automatically. Shown publicly from the first download.' },
}

/** When a tool went live (for "Recently added"). Set by sync:tools when the status becomes live. */
export const liveAtField: Field = {
  name: 'liveAt',
  label: 'Went live',
  type: 'date',
  admin: { position: 'sidebar', readOnly: true },
}
