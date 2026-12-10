import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'

/**
 * Engagement counters, one row per item per day (engagement handoff §4). Aggregate numbers only: no IPs,
 * user agents or anything personal. Votes and downloads are written live by atomic SQL upserts
 * (src/lib/itemStats.ts); views, uses and completions arrive nightly from GA4 (E2). Read-only in the admin.
 */
export const ItemStats: CollectionConfig = {
  slug: 'item-stats',
  labels: { singular: 'Item stats (day)', plural: 'Item stats' },
  admin: {
    group: 'Engagement',
    useAsTitle: 'itemId',
    defaultColumns: ['itemType', 'itemId', 'day', 'downloads', 'usefulUp', 'usefulDown'],
    hidden: ({ user }) => !user || (user as { role?: string }).role === 'patch-bot',
    description: 'Daily counts per item. Written automatically; read-only here.',
  },
  access: { read: isAdmin, create: () => false, update: () => false, delete: () => false },
  defaultSort: '-day',
  indexes: [{ fields: ['itemType', 'itemId', 'day'], unique: true }, { fields: ['itemType', 'day'] }],
  fields: [
    // Plain text rather than a select so the SQL upsert needs no enum casts; values come from ITEM_TYPES.
    { name: 'itemType', type: 'text', required: true },
    { name: 'itemId', label: 'Item (slug)', type: 'text', required: true, index: true },
    { name: 'day', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayOnly' } } },
    { name: 'views', type: 'number', defaultValue: 0 },
    { name: 'uses', type: 'number', defaultValue: 0 },
    { name: 'completions', type: 'number', defaultValue: 0 },
    { name: 'downloads', type: 'number', defaultValue: 0 },
    { name: 'downloadsByFile', type: 'json' },
    { name: 'usefulUp', type: 'number', defaultValue: 0 },
    { name: 'usefulDown', type: 'number', defaultValue: 0 },
    { name: 'roleUp', label: '👍 by role', type: 'json' },
  ],
}
