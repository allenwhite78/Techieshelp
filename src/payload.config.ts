import { postgresAdapter } from '@payloadcms/db-postgres'
import { redirectsPlugin } from '@payloadcms/plugin-redirects'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { BRAND, TOOL_SEO } from './seed/tool-seo'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { isAdmin, anyone } from './access'
import { Ads } from './collections/Ads'
import { Apps } from './collections/Apps'
import { Articles } from './collections/Articles'
import { Walkthroughs } from './collections/Walkthroughs'
import { PatchReleases } from './collections/PatchReleases'
import { CheatSheets } from './collections/CheatSheets'
import { Templates } from './collections/Templates'
import { Guides } from './collections/Guides'
import { LegalPages } from './collections/LegalPages'
import { Vendors } from './collections/Vendors'
import { ImprovementTasks } from './collections/ImprovementTasks'
import { Authors } from './collections/Authors'
import { Categories } from './collections/Categories'
import { LegacyHits } from './collections/LegacyHits'
import { HallOfFame } from './collections/HallOfFame'
import { ItemStats } from './collections/ItemStats'
import { Media } from './collections/Media'
import { Sponsors } from './collections/Sponsors'
import { Tags } from './collections/Tags'
import { Topics } from './collections/Topics'
import { Users } from './collections/Users'
import { Integrations } from './globals/Integrations'
import { SiteSettings } from './globals/SiteSettings'
import { Navigation } from './globals/Navigation'
import { PatchTuesdayReviews } from './globals/PatchTuesdayReviews'
import { SiteStats } from './globals/SiteStats'
import { richEditor } from './lib/editor'
import { siteUrl } from './lib/site'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: siteUrl,
  // Nothing uses GraphQL (the site and scripts use the local and REST APIs), so it's off: less memory, less exposed.
  graphQL: { disable: true },
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' · Techies Help admin', icons: [{ rel: 'icon', type: 'image/x-icon', url: '/favicon.ico' }, { rel: 'apple-touch-icon', url: '/apple-touch-icon.png' }] },
    theme: 'dark',
    avatar: 'default',
    // Setup guides (build chat 2): freshness widget at the top of the dashboard and an open-task count in the sidebar.
    components: { beforeDashboard: ['/guides/admin/NeedsAttention#NeedsAttention'], afterDashboard: ['/components/admin/ReaderFeedback'], beforeNavLinks: ['/guides/admin/NeedsAttention#TasksNavBadge'] },
  },
  collections: [Articles, Apps, Walkthroughs, CheatSheets, Templates, Guides, Vendors, LegalPages, PatchReleases, Authors, Media, Categories, Tags, Topics, Sponsors, Ads, LegacyHits, HallOfFame, ImprovementTasks, ItemStats, Users],
  globals: [SiteSettings, Navigation, Integrations, PatchTuesdayReviews, SiteStats],
  editor: richEditor,
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '' },
    // Development: schema is pushed automatically. Production: migrations in src/migrations run on start-up.
    push: process.env.NODE_ENV !== 'production',
    // Site stats keeps its own raw SQL tables (src/stats, created by migration 20261221_163210_site_stats); the
    // development schema push must leave them alone.
    tablesFilter: ['*', '!site_stats_*'],
    prodMigrations: migrations,
  }),
  sharp,
  plugins: [
    seoPlugin({
      // Full titles (brand included): pages use them as-is
      generateTitle: ({ doc }) => (doc?.slug && TOOL_SEO[doc.slug] ? TOOL_SEO[doc.slug].title : `${doc?.title ?? doc?.name ?? ''}`) + BRAND,
      generateDescription: ({ doc }) => (doc?.slug && TOOL_SEO[doc.slug]?.description) || String(doc?.summary ?? doc?.excerpt ?? '').slice(0, 155),
      generateURL: ({ doc, collectionConfig }) =>
        `${siteUrl}/${{ apps: 'apps', walkthroughs: 'walkthroughs', 'patch-releases': 'patch-tuesday', 'cheat-sheets': 'cheat-sheets', guides: 'guides', vendors: 'guides/vendor' }[collectionConfig?.slug ?? ''] ?? 'articles'}/${doc?.slug ?? ''}`,
    }),
    redirectsPlugin({
      collections: ['articles', 'apps'],
      overrides: {
        admin: {
          group: 'SEO',
          description:
            'Map old techieshelp.com URLs to new pages. Anything not listed here gets a 410 Gone page with search and topic links (never the homepage). The map in data/legacy/redirects-301.csv is loaded with npm run import:redirects. Check "Legacy URL hits" to see which old URLs still get traffic.',
        },
        access: { read: anyone, create: isAdmin, update: isAdmin, delete: isAdmin },
      },
      redirectTypes: ['301', '302'],
    }),
  ],
})
