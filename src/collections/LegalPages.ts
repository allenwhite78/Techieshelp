import type { Access, CollectionBeforeChangeHook, CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { isAdmin, isEditor } from '../access'
import { refreshContent, refreshContentOnDelete } from '../lib/contentCache'
import { LEGAL_INSERTS, LEGAL_PAGE_KEYS, missingOperatorDetails } from '../legal/pages'

/**
 * Legal and trust pages (legal pages handoff): /terms, /privacy, /accessibility, /security, /licences.
 * Chalks edits the wording here. Generated parts (the cookie and storage table, licences, data sources, who runs
 * the site) are slotted in by each section's "Generated content" choice, so they can't drift from the code.
 *
 * Pages can't be published until Site settings → Legal & operator is filled in: UK law expects a commercially run
 * site to say who runs it. Not legal advice: have the wording professionally reviewed before relying on it.
 */
const readPublished: Access = ({ req: { user } }) => (isEditor(user as { role?: string }) ? true : { status: { equals: 'published' } })

const guardPublish: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const status = data.status ?? originalDoc?.status
  if (status !== 'published') return data
  const s = (await req.payload.findGlobal({ slug: 'site-settings', depth: 0, req })) as unknown as Record<string, string | null | undefined>
  const missing = missingOperatorDetails(s, (data.page ?? originalDoc?.page) as string)
  if (missing.length) throw new APIError(`Fill in Site settings → Legal & operator before publishing: ${missing.join(', ')}.`, 400, undefined, true)
  if (!data.lastUpdated) data.lastUpdated = new Date().toISOString()
  return data
}

export const LegalPages: CollectionConfig = {
  slug: 'legal-pages',
  labels: { singular: 'Legal page', plural: 'Legal pages' },
  admin: {
    group: 'Settings',
    useAsTitle: 'title',
    defaultColumns: ['title', 'page', 'status', 'lastUpdated'],
    description: 'Terms, privacy, accessibility, security and licences. Plain-English starting points, not legal advice: have them professionally reviewed, especially before the paid tier or personalised AdSense ads.',
  },
  access: { read: readPublished, create: isAdmin, update: isAdmin, delete: isAdmin },
  hooks: { beforeChange: [guardPublish], afterChange: [refreshContent], afterDelete: [refreshContentOnDelete] },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        { name: 'page', type: 'select', required: true, unique: true, options: LEGAL_PAGE_KEYS.map((k) => ({ label: `/${k}`, value: k })) },
        { name: 'status', type: 'select', required: true, defaultValue: 'draft', options: [{ label: 'Draft', value: 'draft' }, { label: 'Published', value: 'published' }], admin: { description: 'Published needs the Legal & operator details in Site settings.' } },
        { name: 'lastUpdated', label: 'Last updated', type: 'date', admin: { description: 'Shown at the top. Change it whenever the meaning changes, and add a change log line.' } },
      ],
    },
    { name: 'intro', type: 'textarea', admin: { description: 'One or two sentences under the title.' } },
    {
      name: 'summary',
      label: 'Summary box',
      type: 'array',
      admin: { description: 'Short bullets shown in a box at the top (the privacy page uses five).' },
      fields: [{ name: 'point', type: 'text', required: true }],
    },
    {
      name: 'sections',
      type: 'array',
      required: true,
      admin: { description: 'Each section gets its own anchor link, from its heading.' },
      fields: [
        { name: 'heading', type: 'text', required: true },
        { name: 'body', type: 'richText' },
        {
          name: 'insert',
          label: 'Generated content',
          type: 'select',
          options: LEGAL_INSERTS.map((i) => ({ label: i.label, value: i.value })),
          admin: { description: 'Shown after the text. Built from the code and Site settings, so it stays accurate.' },
        },
      ],
    },
    {
      name: 'changeLog',
      label: 'Change log',
      type: 'array',
      admin: { description: 'Newest first, e.g. “10 Dec 2026: added Diagram Studio and network lookups”.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'date', type: 'date', required: true },
            { name: 'note', type: 'text', required: true },
          ],
        },
      ],
    },
    { name: 'reviewNote', label: 'Internal note', type: 'textarea', access: { read: ({ req: { user } }) => isEditor(user as { role?: string }) }, admin: { position: 'sidebar', description: 'Never shown on the site.' } },
    { name: 'seedHash', type: 'text', access: { read: ({ req: { user } }) => isEditor(user as { role?: string }) }, admin: { hidden: true } },
  ],
}
