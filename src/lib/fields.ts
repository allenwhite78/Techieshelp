import type { Field } from 'payload'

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
