import { audiencesField, editorsPickFields, downloadsTotalField } from '../lib/fields'
import type { CollectionAfterChangeHook, CollectionConfig } from 'payload'
import { revalidateTag } from 'next/cache'
import { isAdmin, isAdminField, isEditor, isPatchBot } from '../access'
import { seoTab } from '../lib/seoTab'
import { contentDateFields, stampContentDate } from '../lib/contentDate'
import { announcementActive, patchAnnouncement } from '../lib/nav'
import { monthLabel } from '../patch-tuesday/types'

type U = { role?: string | null } | null

export const PATCH_TAG = 'patch-tuesday'

/** Fresh pages as soon as the bot (or an editor) saves: the pages cache release data under one tag. */
const refresh: CollectionAfterChangeHook = ({ doc }) => {
  try {
    revalidateTag(PATCH_TAG, { expire: 0 })
  } catch {
    // Outside a Next.js request (seed scripts, migrations) there's no cache to clear.
  }
  return doc
}

/**
 * Release day: when a month is first published, put it in the announcement bar for 7 days (navigation handoff §6),
 * unless a manual announcement with a higher priority is still showing. Chalks can override or clear it any time.
 */
const ANNOUNCE_PRIORITY = 5
const announce: CollectionAfterChangeHook = async ({ doc, previousDoc, operation, req }) => {
  const nowPublished = doc?.status === 'published' && (operation === 'create' || previousDoc?.status !== 'published')
  if (!nowPublished) return doc
  try {
    const s = (await req.payload.findGlobal({ slug: 'site-settings', depth: 0, req })) as unknown as {
      announcementEnabled?: boolean | null; announcementText?: string | null; announcementExpiresAt?: string | null; announcementSource?: string | null; announcementPriority?: number | null
    }
    const manualShowing = s.announcementSource !== 'patchTuesday' && announcementActive(s) && (s.announcementPriority ?? 10) > ANNOUNCE_PRIORITY
    const stats = (doc.data as { stats?: { total: number; critical: number; exploited: number } } | null)?.stats
    if (manualShowing || !stats) return doc
    await req.payload.updateGlobal({
      slug: 'site-settings',
      req,
      data: {
        announcementEnabled: true,
        announcementText: patchAnnouncement(monthLabel(doc.slug), stats),
        announcementLink: `/patch-tuesday/${doc.slug}`,
        announcementSource: 'patchTuesday',
        announcementPriority: ANNOUNCE_PRIORITY,
        announcementExpiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      } as never,
    })
  } catch (e) {
    req.payload.logger.warn(`[patch-tuesday] couldn't set the announcement bar: ${(e as Error).message}`)
  }
  return doc
}

/**
 * One document per Patch Tuesday month, written by the Patch Tuesday bot (scripts/patch-tuesday, run by
 * GitHub Actions). `data` holds the normalised release (src/patch-tuesday/types.ts). Only `editorNote` and
 * the SEO tab are for people; the bot never writes them.
 */
export const PatchReleases: CollectionConfig = {
  slug: 'patch-releases',
  labels: { singular: 'Patch Tuesday release', plural: 'Patch Tuesday releases' },
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'status', 'releaseDate', 'lastSyncedAt'],
    preview: (doc) => `/patch-tuesday/${doc?.slug ?? ''}`,
    description: 'Written automatically by the Patch Tuesday bot in GitHub Actions. Drafts are releases that failed validation; the bot opens a GitHub issue for each.',
  },
  defaultSort: '-releaseDate',
  access: {
    read: ({ req: { user } }) => (isEditor(user as U) || isPatchBot(user as U) ? true : { status: { equals: 'published' } }),
    create: ({ req: { user } }) => isEditor(user as U) || isPatchBot(user as U),
    update: ({ req: { user } }) => isEditor(user as U) || isPatchBot(user as U),
    delete: isAdmin,
  },
  hooks: { beforeChange: [stampContentDate], afterChange: [refresh, announce] },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Release',
          fields: [
            {
              name: 'editorNote',
              label: 'Editor note',
              type: 'richText',
              access: { create: isAdminField, update: isAdminField },
              admin: { description: 'Optional. Shown at the top of the page. The bot never changes this.' },
            },
            {
              name: 'data',
              type: 'json',
              admin: { description: 'The normalised release, written by the bot. Edit with care: the next run replaces it.' },
            },
          ],
        },
        seoTab,
      ],
    },
    { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { position: 'sidebar', description: 'yyyy-mmm, e.g. 2027-jan.' } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      index: true,
      options: [
        { label: 'Published', value: 'published' },
        { label: 'Draft (failed validation)', value: 'draft' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'releaseDate', type: 'date', required: true, index: true, admin: { position: 'sidebar' } },
    { name: 'lastSyncedAt', type: 'date', admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' }, description: 'When the bot last rebuilt this release.' } },
    { name: 'lastCheckedAt', type: 'date', admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' }, description: 'Set when a run failed validation and the live data was kept.' } },
    audiencesField(['administrator', 'security']), ...editorsPickFields, downloadsTotalField,
    ...contentDateFields,
  ],
}
