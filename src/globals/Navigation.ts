import type { Field, GlobalConfig } from 'payload'
import { anyone, isAdmin } from '../access'
import { refreshContentGlobal } from '../lib/contentCache'
import { DEFAULT_NAV, NAV_SOURCES, NAV_SOURCE_LABELS } from '../lib/nav'

const linkFields: Field[] = [
  {
    type: 'row',
    fields: [
      { name: 'label', type: 'text', required: true },
      { name: 'href', label: 'Link', type: 'text', required: true, admin: { description: 'A path such as /apps or a full URL.' } },
    ],
  },
  { name: 'description', type: 'text', admin: { description: 'Optional one line under the link (featured items).' } },
  {
    type: 'row',
    fields: [
      {
        name: 'source',
        label: 'Hide until published',
        type: 'select',
        options: NAV_SOURCES.map((v) => ({ label: NAV_SOURCE_LABELS[v], value: v })),
        admin: { description: 'Hidden until this section has at least one published item.' },
      },
      { name: 'requiresTool', label: 'Needs tool (slug)', type: 'text', admin: { description: 'Hidden until this tool is live.' } },
      { name: 'alwaysShow', label: 'Always show', type: 'checkbox', admin: { description: 'Show even when the section is still empty.' } },
    ],
  },
]

const links = (name: string, label: string, defaultValue: unknown, description: string): Field => ({
  name,
  label,
  type: 'array',
  defaultValue: defaultValue as never,
  admin: { description, initCollapsed: true },
  fields: linkFields,
})

/**
 * The header menus and footer (navigation handoff §2). Empty lists fall back to the defaults in src/lib/nav.ts.
 * Links tied to a section hide themselves until that section has published content, so menus fill in as waves ship.
 */
export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: 'Navigation',
  admin: { group: 'Settings', description: 'Header menus and footer links. Counts and category lists come from the content automatically.' },
  hooks: { afterChange: [refreshContentGlobal] },
  access: { read: anyone, update: isAdmin },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Header',
          fields: [
            {
              name: 'labels',
              type: 'group',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'tools', type: 'text', defaultValue: DEFAULT_NAV.labels.tools },
                    { name: 'studio', label: 'Diagram Studio button', type: 'text', defaultValue: DEFAULT_NAV.labels.studio },
                    { name: 'learn', type: 'text', defaultValue: DEFAULT_NAV.labels.learn },
                    { name: 'read', type: 'text', defaultValue: DEFAULT_NAV.labels.read },
                    { name: 'guides', label: 'Guides & templates', type: 'text', defaultValue: DEFAULT_NAV.labels.guides },
                  ],
                },
              ],
            },
            { name: 'studioHref', label: 'Diagram Studio link', type: 'text', defaultValue: DEFAULT_NAV.studioHref, admin: { description: 'Where the header’s Diagram Studio button goes: /studio (the app) or /diagram-studio (the landing page).' } },
            links('featured', 'Tools menu: Featured', DEFAULT_NAV.featured, 'Highlighted items in the Tools menu.'),
            links('quickLinks', 'Tools menu: Quick lists', DEFAULT_NAV.quickLinks, 'Editor’s picks, New and All tools.'),
            links('learn', 'Learn menu', DEFAULT_NAV.learn, 'Shown under the walkthrough categories, which are automatic.'),
            links('guideVendors', 'Guides menu: top vendors', DEFAULT_NAV.guideVendors, 'Vendors listed under Setup guides.'),
          ],
        },
        {
          label: 'Footer',
          fields: [
            {
              name: 'footer',
              type: 'array',
              defaultValue: DEFAULT_NAV.footer as never,
              admin: { description: 'Columns, in order. A column with nothing visible is hidden.' },
              fields: [{ name: 'heading', type: 'text', required: true }, { name: 'links', type: 'array', fields: linkFields }],
            },
          ],
        },
      ],
    },
  ],
}
