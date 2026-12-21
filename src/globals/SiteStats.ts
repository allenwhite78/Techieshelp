import type { GlobalConfig } from 'payload'
import { isAdmin } from '../access'
import { CAP_DEFAULT_MB, RETENTION } from '../stats/config'

/**
 * Engagement → Site stats (claude/proposal-site-stats.md §3–§4): the on/off switch, retention, the size cap and
 * the panel for size, export, clearing and the nightly job's runs; and the dashboard (S2, §5). Admins only.
 */
export const SiteStats: GlobalConfig = {
  slug: 'site-stats',
  label: 'Site stats',
  admin: {
    group: 'Engagement',
    description: 'Our own cookieless page and event counts: no cookies, nothing stored in visitors’ browsers, no IP addresses, no consent prompt. Daily totals only.',
  },
  access: { read: isAdmin, update: isAdmin },
  hooks: {
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        const { settingsChanged, checkSize } = await import('../stats/collector')
        const { log } = await import('../stats/store')
        settingsChanged()
        const changed = (['collect', 'dailyMonths', 'monthlyYears', 'capMb'] as const).filter((k) => previousDoc?.[k] !== doc[k])
        if (changed.length) {
          const who = String((req.user as { email?: string } | null)?.email ?? 'admin')
          await log('settings', who, changed.map((k) => `${k}: ${String(previousDoc?.[k] ?? '–')} → ${String(doc[k])}`).join('; ')).catch(() => undefined)
          await checkSize().catch(() => undefined)
        }
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Dashboard',
          fields: [{ name: 'dashboard', type: 'ui', admin: { components: { Field: '/components/admin/SiteStatsDashboard#SiteStatsDashboard' } } }],
        },
        {
          label: 'Settings',
          fields: [
            { name: 'panel', type: 'ui', admin: { components: { Field: '/components/admin/SiteStatsPanel#SiteStatsPanel' } } },
            {
              name: 'collect', label: 'Collect site stats', type: 'checkbox', defaultValue: true,
              admin: { description: 'Off: every hit is dropped, and pages stop including the beacon (the three studio apps are prebuilt, so theirs stays until the next deploy, but its hits are dropped too). SITE_STATS=off in the environment does the same and wins over this switch.' },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'dailyMonths', label: 'Keep daily totals for (months)', type: 'number', defaultValue: RETENTION.dailyMonths, min: RETENTION.dailyMin, max: RETENTION.dailyMax, required: true,
                  admin: { width: '33%', description: 'After this, the nightly job rolls them up into monthly totals (3–36).' },
                },
                {
                  name: 'monthlyYears', label: 'Keep monthly totals for', type: 'select', defaultValue: String(RETENTION.monthlyYears), required: true,
                  options: [...Array.from({ length: RETENTION.monthlyMax - RETENTION.monthlyMin + 1 }, (_, i) => ({ label: `${i + RETENTION.monthlyMin} year${i + RETENTION.monthlyMin === 1 ? '' : 's'}`, value: String(i + RETENTION.monthlyMin) })), { label: 'Forever', value: 'forever' }],
                  admin: { width: '33%' },
                },
                {
                  name: 'capMb', label: 'Size cap (MB)', type: 'number', defaultValue: CAP_DEFAULT_MB, min: 50, max: 20000, required: true,
                  admin: { width: '33%', description: 'Over 90%: the oldest month is rolled up early. At the cap: collection pauses until there’s room.' },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
