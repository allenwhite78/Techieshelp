import { refreshContentGlobal } from '../lib/contentCache'
import type { GlobalConfig } from 'payload'
import { anyone, isAdmin } from '../access'
import { metaTagsError, verificationToken, verificationTokens } from '../lib/verification'

export const Integrations: GlobalConfig = {
  slug: 'integrations',
  label: 'Analytics & Ads',
  admin: {
    group: 'Settings',
    description: 'Google Analytics, AdSense, consent, search-engine verification and AI crawler policy. No code changes needed.',
  },
  hooks: { afterChange: [refreshContentGlobal] },
  access: { read: anyone, update: isAdmin },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Google Analytics',
          fields: [
            {
              name: 'ga4MeasurementId',
              label: 'GA4 Measurement ID',
              type: 'text',
              admin: { placeholder: 'G-XXXXXXXXXX', description: 'From Google Analytics → Admin → Data streams. The Google tag is added to every page automatically (Consent Mode v2: no cookies until visitors accept). Don’t paste the tag code anywhere else.' },
              validate: (v: unknown) => !v || /^G-[A-Z0-9]+$/.test(String(v)) || 'Should look like G-XXXXXXXXXX',
            },
            {
              name: 'gtmContainerId',
              label: 'Google Tag Manager ID (optional)',
              type: 'text',
              admin: { placeholder: 'GTM-XXXXXXX', description: 'Only if you prefer to manage tags in GTM. Usually leave empty.' },
            },
            {
              name: 'trackAppEvents',
              type: 'checkbox',
              defaultValue: true,
              admin: { description: 'Send GA4 events when people use a tool (e.g. "app_use") and click sponsor ads.' },
            },
          ],
        },
        {
          label: 'AdSense',
          fields: [
            { name: 'adsenseEnabled', type: 'checkbox', defaultValue: false },
            {
              name: 'adsenseClientId',
              label: 'Publisher ID',
              type: 'text',
              admin: { placeholder: 'ca-pub-0000000000000000' },
              validate: (v: unknown) => !v || /^ca-pub-\d+$/.test(String(v)) || 'Should look like ca-pub-0000000000000000',
            },
            {
              name: 'adsenseAutoAds',
              type: 'checkbox',
              defaultValue: false,
              admin: { description: 'Let Google place extra ads automatically. Off keeps full control via ad slots.' },
            },
            {
              name: 'adsTxtExtra',
              label: 'Extra ads.txt lines',
              type: 'textarea',
              admin: { description: 'The AdSense line is added to /ads.txt automatically. Add other ad networks here.' },
            },
            {
              name: 'showHouseAds',
              type: 'checkbox',
              defaultValue: true,
              admin: { description: 'When a slot has no ad booked, show an "Advertise here" card that links to /advertise.' },
            },
          ],
        },
        {
          label: 'Consent & privacy',
          fields: [
            {
              name: 'consentMode',
              type: 'select',
              defaultValue: 'builtin',
              options: [
                { label: 'Built-in banner (Google Consent Mode v2, tags load only after consent)', value: 'builtin' },
                { label: 'Google certified CMP (AdSense "Privacy & messaging") — recommended once AdSense is on', value: 'google-cmp' },
                { label: 'None (not recommended in the UK/EU)', value: 'none' },
              ],
            },
            {
              name: 'bannerText',
              type: 'textarea',
              defaultValue:
                'We use cookies for anonymous analytics and, if you allow it, ads that keep the tools free. You choose.',
            },
          ],
        },
        {
          label: 'Search & AI',
          fields: [
            {
              type: 'collapsible',
              label: 'Site verification (Search Console, Bing and others)',
              admin: { initCollapsed: false, description: 'Prove you own techieshelp.com. Paste the whole <meta> tag or just the code: it is tidied on save. Your sitemap for Search Console is /sitemap.xml.' },
              fields: [
                {
                  name: 'googleSiteVerification',
                  label: 'Google Search Console',
                  type: 'text',
                  admin: { description: 'Search Console → Add property → URL prefix → HTML tag. Paste <meta name="google-site-verification" content="…">. (A Domain property uses a DNS TXT record instead, at your DNS host, so nothing goes here.)' },
                  hooks: { beforeChange: [({ value }) => verificationToken(value as string) || null] },
                  validate: (v: unknown) => !v || !!verificationToken(String(v)) || 'Paste the meta tag or the code from Search Console',
                },
                {
                  name: 'googleSiteVerificationExtra',
                  label: 'More Google codes',
                  type: 'textarea',
                  admin: { description: 'Optional. One per line, for other Google accounts that need to verify (an agency, a second owner) or Google Ads/Merchant Center.' },
                  hooks: { beforeChange: [({ value }) => verificationTokens(value as string).join('\n') || null] },
                },
                {
                  name: 'bingSiteVerification',
                  label: 'Bing Webmaster Tools',
                  type: 'text',
                  admin: { description: 'Paste <meta name="msvalidate.01" content="…">. Tip: Bing can also import your sites straight from Search Console.' },
                  hooks: { beforeChange: [({ value }) => verificationToken(value as string) || null] },
                  validate: (v: unknown) => !v || !!verificationToken(String(v)) || 'Paste the meta tag or the code from Bing',
                },
                {
                  name: 'otherVerificationTags',
                  label: 'Other verification tags',
                  type: 'textarea',
                  admin: { description: 'Pinterest, Facebook domain verification, Yandex, Ahrefs and similar. Paste their <meta> tags, one per line, or “name: code”. Only name/content verification tags are accepted.' },
                  validate: (v: unknown) => metaTagsError(v as string) ?? true,
                },
              ],
            },
            {
              name: 'allowAiCrawlers',
              label: 'Allow AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended…)',
              type: 'checkbox',
              defaultValue: true,
              admin: { description: 'On = your content can be cited in AI answers (GEO). Off = blocked in robots.txt.' },
            },
            {
              name: 'llmsIntro',
              label: 'llms.txt intro',
              type: 'textarea',
              admin: { description: 'Short description of the site for AI agents, served at /llms.txt.' },
            },
          ],
        },
      ],
    },
  ],
}
