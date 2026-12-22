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
            { name: 'tagline', type: 'text', defaultValue: 'Tools that save an afternoon. Studios that save a week.' },
            {
              name: 'description',
              type: 'textarea',
              defaultValue:
                'Free, practical tools and plain-English insight for IT engineers, sysadmins and architects — built and written by a working solutions architect.',
            },
            { name: 'defaultOgImage', type: 'upload', relationTo: 'media', admin: { description: 'Fallback social image. If empty, one is generated automatically.' } },
            { name: 'contactEmail', type: 'email', admin: { description: 'Shown on the legal pages, in security.txt, on the Advertise page and in report links. npm run sync:legal fills it with contact@techieshelp.com if it’s empty.' } },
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
          label: 'Legal & operator',
          description: 'Shown on /terms, /privacy and in the footer. UK law expects a commercially run site (one with ads) to say who runs it, with a geographic address and an email. A virtual or registered-office address is fine. The legal pages can’t be published until these are filled in.',
          fields: [
            { name: 'operatorName', label: 'Operator name', type: 'text', admin: { description: 'Your name or trading name, e.g. “Techies Help (run by …)”.' } },
            { name: 'operatorAddress', label: 'Operator address', type: 'textarea', admin: { description: 'A geographic address: a business, virtual or registered-office address, not necessarily your home.' } },
            {
              type: 'row',
              fields: [
                { name: 'companyNumber', label: 'Company number', type: 'text', admin: { description: 'Only if there is a company.' } },
                { name: 'vatNumber', label: 'VAT number', type: 'text', admin: { description: 'Only if VAT-registered.' } },
              ],
            },
            { name: 'serverLogRetention', label: 'Server log retention', type: 'text', admin: { description: 'What the web server and app keep about requests, and for how long, e.g. “Access logs are kept for 14 days”. Check the live Caddy and Docker settings first.' } },
            { name: 'analyticsRetention', label: 'Analytics data retention', type: 'select', options: [{ label: '2 months', value: '2 months' }, { label: '14 months', value: '14 months' }], admin: { description: 'As set in Google Analytics → Admin → Data collection and modification → Data retention.' } },
          ],
        },
        {
          label: 'Diagram notations',
          description: 'Switch notations off in the designer only: the Diagram Generator now, and Diagram Studio as it lands. Use it if a trademark or licence holder asks. Saved diagrams keep their data; switched-off shapes and exports are simply not offered. Walkthroughs, reference pages, cheat sheets and templates are never affected.',
          fields: [
            { name: 'notationArchimate', label: 'ArchiMate 3.2', type: 'checkbox', defaultValue: true, admin: { description: 'Off: the ArchiMate view, its colours and the ArchiMate exports (Exchange XML, PlantUML ArchiMate) are hidden; the coloured systems map and C4 stay.' } },
            { name: 'notationArchimate4', label: 'ArchiMate 4', type: 'checkbox', defaultValue: true, admin: { description: 'Off: the designer doesn’t offer ArchiMate 4 (ArchiMate 3.2 is unaffected). Also off whenever ArchiMate 3.2 is off. The “View in ArchiMate 4” switch in walkthroughs always stays.' } },
            { name: 'notationAws', label: 'AWS Architecture Icons', type: 'checkbox', defaultValue: true, admin: { description: 'For Diagram Studio only. Walkthroughs keep their own icons.' } },
            { name: 'notationAzure', label: 'Azure architecture icons', type: 'checkbox', defaultValue: true, admin: { description: 'For Diagram Studio only. Walkthroughs keep their own icons.' } },
          ],
        },
        {
          label: 'Homepage',
          fields: [
            { name: 'heroEyebrow', type: 'text', defaultValue: 'Free tools · honest insight · no sign-up' },
            { name: 'heroTitle', type: 'text', defaultValue: 'Tools that save an afternoon. Studios that save a week.' },
            {
              name: 'heroSubtitle',
              type: 'textarea',
              defaultValue:
                'Free, fast, browser-based tools for the jobs IT people actually do — plus plain-English analysis of what’s changing in tech, written by a working solutions architect.',
            },
            {
              name: 'homeWalkthrough',
              label: 'Walkthrough playing on the home page',
              type: 'text',
              defaultValue: 'request-through-all-layers',
              admin: { description: 'The slug of a built walkthrough (the part after /walkthroughs/). Leave empty to hide the demo. It plays once scrolled into view, or shows its first step with a Play button for visitors who prefer reduced motion.' },
            },
          ],
        },
      ],
    },
  ],
}
