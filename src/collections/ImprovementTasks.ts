import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'
import { AUDIENCES } from '../lib/audiences'
import { DOWN_REASONS, ITEM_TYPES } from '../lib/engage'

/**
 * One queue for everything that needs improving (engagement handoff §6): reader 👎 feedback now, and later the
 * setup-guide freshness bot and "report a problem" links. Feedback text lives here only, never in analytics.
 */
export const ImprovementTasks: CollectionConfig = {
  slug: 'improvement-tasks',
  labels: { singular: 'Improvement task', plural: 'Improvement tasks' },
  admin: {
    group: 'Engagement',
    useAsTitle: 'itemId',
    defaultColumns: ['itemType', 'itemId', 'reason', 'status', 'createdAt'],
    description: 'Reader feedback from “Was this useful? 👎”, and later the freshness bot. Work through them and set the status.',
  },
  access: { read: isAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  defaultSort: '-createdAt',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'itemType', type: 'select', required: true, options: ITEM_TYPES.map((v) => ({ label: v, value: v })) },
        { name: 'itemId', label: 'Item (slug)', type: 'text', required: true, index: true },
      ],
    },
    { name: 'source', type: 'select', required: true, defaultValue: 'readerVote', options: [
      { label: 'Reader vote (👎)', value: 'readerVote' },
      { label: 'Reader report', value: 'readerReport' },
      { label: 'Freshness bot', value: 'freshnessBot' },
    ] },
    { name: 'reason', type: 'select', options: DOWN_REASONS.map((r) => ({ label: r.label, value: r.value })) },
    { name: 'text', label: 'What was missing', type: 'textarea' },
    { name: 'role', type: 'select', options: AUDIENCES.map((a) => ({ label: a.long, value: a.value })) },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'open',
      index: true,
      options: [
        { label: 'Open', value: 'open' },
        { label: 'In progress', value: 'inProgress' },
        { label: 'Done', value: 'done' },
        { label: 'Dismissed', value: 'dismissed' },
      ],
      admin: { position: 'sidebar' },
    },
  ],
}
