import { refreshContentGlobal } from '../lib/contentCache'
import type { GlobalConfig } from 'payload'
import { anyone, isAdmin } from '../access'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  admin: { group: 'Settings' },
  hooks: { afterChange: [refreshContentGlobal] },
  access: { read: anyone, update: isAdmin },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Brand',
          fields: [
            { name: 'siteName', type: 'text', defaultValue: 'Techies Help', required: true },
            { name: 'tagline', type: 'text', defaultValue: 'Practical tools for people who run technology.' },
            {
              name: 'description',
              type: 'textarea',
              defaultValue:
                'Free, practical tools and plain-English insight for IT engineers, sysadmins and architects — built and written by a working solutions architect.',
            },
            { name: 'defaultOgImage', type: 'upload', relationTo: 'media', admin: { description: 'Fallback social image. If empty, one is generated automatically.' } },
            { name: 'contactEmail', type: 'email', admin: { description: 'Shown on the Advertise page.' } },
          ],
        },
        {
          label: 'Announcement bar',
          fields: [
            { name: 'announcementEnabled', type: 'checkbox', defaultValue: false },
            { name: 'announcementText', type: 'text' },
            { name: 'announcementLink', type: 'text' },
            {
              type: 'row',
              fields: [
                {
                  name: 'announcementSource',
                  label: 'Set by',
                  type: 'select',
                  defaultValue: 'manual',
                  options: [
                    { label: 'You (manual)', value: 'manual' },
                    { label: 'Patch Tuesday bot', value: 'patchTuesday' },
                  ],
                  admin: { description: 'The Patch Tuesday bot sets the bar for 7 days on release day, unless a manual announcement with a higher priority is showing.' },
                },
                { name: 'announcementPriority', label: 'Priority', type: 'number', defaultValue: 10, admin: { description: 'Patch Tuesday uses 5. Higher wins.' } },
                { name: 'announcementExpiresAt', label: 'Expires', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' }, description: 'Leave empty to show until you switch it off.' } },
              ],
            },
          ],
        },
        {
          label: 'Social',
          fields: [
            {
              name: 'socials',
              type: 'array',
              fields: [
                {
                  name: 'platform',
                  type: 'select',
                  options: ['LinkedIn', 'GitHub', 'X', 'Bluesky', 'Mastodon', 'YouTube'].map((v) => ({ label: v, value: v })),
                },
                { name: 'url', type: 'text', required: true },
              ],
            },
          ],
        },
        {
          label: 'Homepage',
          fields: [
            { name: 'heroEyebrow', type: 'text', defaultValue: 'Free tools · honest insight · no sign-up' },
            { name: 'heroTitle', type: 'text', defaultValue: 'Tools that fix real IT problems.' },
            {
              name: 'heroSubtitle',
              type: 'textarea',
              defaultValue:
                'Free, fast, browser-based tools for the jobs IT people actually do — plus plain-English analysis of what’s changing in tech, written by a working solutions architect.',
            },
          ],
        },
      ],
    },
  ],
}
