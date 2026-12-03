import type { GlobalConfig } from 'payload'
import { anyone, isAdmin } from '../access'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  admin: { group: 'Settings' },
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
                'Free, practical tools and plain-English insight for IT engineers, sysadmins and architects — from a practitioner who has been doing this since the early 2000s.',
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
            { name: 'heroEyebrow', type: 'text', defaultValue: 'Online since the 2000s · rebuilt for now' },
            { name: 'heroTitle', type: 'text', defaultValue: 'Tools that fix real IT problems.' },
            {
              name: 'heroSubtitle',
              type: 'textarea',
              defaultValue:
                'Techies Help started as a blog that helped thousands of engineers a day. Now it’s a growing toolkit — free, fast, built by a working architect — with honest write-ups on what’s happening in tech.',
            },
          ],
        },
      ],
    },
  ],
}
