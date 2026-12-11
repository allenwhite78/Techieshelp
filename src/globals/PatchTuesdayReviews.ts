import type { GlobalConfig } from 'payload'
import { anyone, isAdmin } from '../access'
import { refreshContentGlobal } from '../lib/contentCache'

/**
 * Curated text for the Patch Tuesday annual review pages (`/patch-tuesday/<year>-review`).
 * Everything else on those pages is computed from the stored releases; this is the only written part.
 */
export const PatchTuesdayReviews: GlobalConfig = {
  slug: 'patch-tuesday-reviews',
  label: 'Patch Tuesday reviews',
  admin: {
    group: 'Content',
    description: 'Your "Lessons for next year" for each annual review page. The numbers on those pages come from the monthly data; only this text is written by hand.',
  },
  hooks: { afterChange: [refreshContentGlobal] },
  access: { read: anyone, update: isAdmin },
  fields: [
    {
      name: 'years',
      type: 'array',
      labels: { singular: 'Year', plural: 'Years' },
      fields: [
        { name: 'year', type: 'number', required: true, min: 2020, max: 2100, admin: { description: 'e.g. 2026 for /patch-tuesday/2026-review' } },
        {
          name: 'lessons',
          type: 'textarea',
          admin: {
            rows: 10,
            description: 'Lessons for next year, in Markdown (paragraphs, **bold**, lists, links). Leave empty to hide the section. British English, house voice; no claims you can’t source.',
          },
        },
      ],
    },
  ],
}
