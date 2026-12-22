import type { Access, CollectionBeforeChangeHook, CollectionConfig } from 'payload'
import { isAdmin, isEditor, isFreshnessBot } from '../access'
import { AUDIENCES } from '../lib/audiences'
import { DOWN_REASONS, ITEM_TYPES } from '../lib/engage'

/**
 * One queue for everything that needs improving (engagement handoff §6): reader 👎 feedback now, and later the
 * setup-guide freshness bot and "report a problem" links. Feedback text lives here only, never in analytics.
 */
// ---- Setup guides (build chat 2, setup guides part 2 §1.3): the freshness bot and "Report an outdated step". ----
type U = { role?: string | null } | null
export const TASK_SIGNALS = ['reviewDue', 'sourceChanged', 'brokenLink', 'cliMissing', 'cliDeprecated', 'iacInvalid', 'newMajorVersion', 'readerReport'] as const
/** The freshness bot reads its own tasks and reader reports (they count as freshness signals); it edits only its own. */
const botRead: Access = ({ req: { user } }) => (isEditor(user as U) ? true : isFreshnessBot(user as U) ? { source: { in: ['freshnessBot', 'readerReport'] } } : false)
const botOwn: Access = ({ req: { user } }) => (isEditor(user as U) ? true : isFreshnessBot(user as U) ? { source: { equals: 'freshnessBot' } } : false)
const guideTaskHook: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  if (isFreshnessBot(req.user as U)) data.source = 'freshnessBot'
  const status = data.status ?? originalDoc?.status
  if ((status === 'done' || status === 'dismissed') && !(data.resolvedAt ?? originalDoc?.resolvedAt)) data.resolvedAt = new Date().toISOString()
  if ((status === 'open' || status === 'inProgress') && originalDoc?.resolvedAt) data.resolvedAt = null
  return data
}

export const ImprovementTasks: CollectionConfig = {
  slug: 'improvement-tasks',
  labels: { singular: 'Improvement task', plural: 'Improvement tasks' },
  admin: {
    group: 'Engagement',
    useAsTitle: 'itemId',
    defaultColumns: ['itemType', 'itemId', 'source', 'signal', 'severity', 'status', 'createdAt'],
    description: 'Reader feedback from “Was this useful? 👎”, reader reports, and the weekly site freshness check (guides, articles, cheat sheets, walkthroughs, tools). Work through them and set the status; the check closes its own tasks once the problem has gone.',
  },
  access: { read: botRead, create: ({ req: { user } }) => isEditor(user as U) || isFreshnessBot(user as U), update: botOwn, delete: isAdmin },
  hooks: { beforeChange: [guideTaskHook] },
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
    // Setup guides: which guide and step, what the freshness check found, and de-duplication.
    {
      type: 'collapsible',
      label: 'Freshness check details',
      // Guides, and anything the site freshness check raised (articles, cheat sheets, walkthroughs, tools).
      admin: { initCollapsed: false, condition: (d) => d?.itemType === 'guide' || d?.source === 'freshnessBot' },
      fields: [
        { name: 'guide', type: 'relationship', relationTo: 'guides', admin: { description: 'Opens the guide to fix it.' } },
        {
          type: 'row',
          fields: [
            { name: 'step', type: 'text', admin: { description: 'The step key.' } },
            { name: 'signal', type: 'select', options: TASK_SIGNALS.map((v) => ({ label: v, value: v })) },
            { name: 'severity', type: 'select', defaultValue: 'medium', options: ['low', 'medium', 'high'].map((v) => ({ label: v, value: v })) },
          ],
        },
        { name: 'evidence', type: 'json', admin: { description: 'What changed: old and new date or fingerprint, the failing command output, links.' } },
        { type: 'row', fields: [{ name: 'reports', type: 'number', defaultValue: 1, admin: { description: 'Reader reports merged into this task.' } }, { name: 'autoFixed', type: 'checkbox', admin: { description: 'The bot updated a permanently redirected source URL itself.' } }] },
        { name: 'contactEmail', type: 'email', admin: { description: 'Only if the reader chose to give one.' } },
        { name: 'dedupeKey', type: 'text', index: true, admin: { readOnly: true, description: 'One open task per guide and source page, or per guide, step and signal.' } },
      ],
    },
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
    { name: 'resolvedAt', type: 'date', admin: { position: 'sidebar', readOnly: true } },
  ],
}
