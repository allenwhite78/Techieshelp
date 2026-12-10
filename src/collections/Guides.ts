import type { Access, CollectionBeforeChangeHook, CollectionBeforeValidateHook, CollectionConfig, Field, FieldAccess } from 'payload'
import { APIError } from 'payload'
import { isAdmin, isEditor, isFreshnessBot } from '../access'
import { seoTab } from '../lib/seoTab'
import { faqField, audiencesField, editorsPickFields } from '../lib/fields'
import { contentDateFields, stampContentDate } from '../lib/contentDate'
import { refreshContent, refreshContentOnDelete } from '../lib/contentCache'
import { validateGuide } from '../guides/validate'
import { scopeBotUpdate, BotScopeError } from '../guides/botScope'
import { GUIDE_SCENES } from '../guides/scenes'
import { DIFFICULTY_LABELS, GUIDE_CATEGORIES, GUIDE_TYPE_LABELS, type GuideData } from '../guides/types'
import { markReviewed } from '../guides/admin/markReviewed'

/**
 * Setup guides (setup guides handoff §2, part 2 §2). Text lives here so refresh tasks can be fixed quickly in
 * the admin panel; the "What you'll build" diagram is code (src/guides/scenes). Review fields and `freshness`
 * are internal: never shown as a badge, and stripped from public output by `toPublicGuide`.
 */

type U = { role?: string | null } | null
const internalRead: FieldAccess = ({ req: { user } }) => isEditor(user as U) || isFreshnessBot(user as U)
/** Public: published guides, and planned ones (listed as coming soon, noindex). Drafts stay private. */
const readGuides: Access = ({ req: { user } }) => (isEditor(user as U) || isFreshnessBot(user as U) ? true : { status: { in: ['published', 'planned'] } })

const INTERNAL_KEYS = ['freshness', 'lastReviewedAt', 'reviewedBy', 'reviewNotes', 'reviewIntervalDays', 'seedHash']
/** Links to other pages aren't guide content: changing them doesn't move the "Updated" date. */
const NOT_CONTENT = [...INTERNAL_KEYS, 'relatedApps', 'relatedWalkthroughs', 'relatedArticles', 'relatedGuides', 'relatedCheatSheets']

const validate: CollectionBeforeValidateHook = ({ data, originalDoc, req }) => {
  if (isFreshnessBot(req.user as U)) return data
  const merged = { ...(originalDoc ?? {}), ...(data ?? {}) } as GuideData
  if (merged.status === 'planned') return data
  // Drafts can be saved part-done, but never with unknown placeholders, secrets or disabled controls.
  const blocking = (msg: string) => merged.status === 'published' || /placeholder|secret|security control|slug/.test(msg)
  const errors = validateGuide(merged).filter((i) => i.level === 'error' && blocking(i.msg))
  if (errors.length) throw new APIError(`This guide can’t be saved yet:\n${errors.map((e) => `• ${e.where}: ${e.msg}`).join('\n')}`, 400, null, true)
  return data
}

/** Bot saves are cut down to the freshness group (and redirect fixes); editors' saves stamp dates. */
const beforeChange: CollectionBeforeChangeHook = async (args) => {
  const { data, originalDoc, req, operation } = args
  if (isFreshnessBot(req.user as U)) {
    if (operation !== 'update') throw new APIError('freshness-bot can’t create guides', 403)
    // Payload hands hooks the merged document: keep the stored one and overlay only what the bot may change.
    try { return { ...(originalDoc ?? {}), ...scopeBotUpdate(originalDoc ?? {}, data) } } catch (e) { if (e instanceof BotScopeError) throw new APIError(e.message, 403); throw e }
  }
  if (data.status === 'published' && !(originalDoc?.publishedAt || data.publishedAt)) data.publishedAt = new Date().toISOString()
  // Chalks approving and publishing a lock-out guide is its first review: start the review clock.
  if (data.status === 'published' && !(data.lastReviewedAt ?? originalDoc?.lastReviewedAt) && req.user) {
    data.lastReviewedAt = new Date().toISOString()
    data.reviewedBy = (req.user as { email?: string }).email ?? 'admin'
  }
  // The "Updated" date moves only for content changes, not freshness runs or review bookkeeping.
  const strip = (o?: Record<string, unknown>) => (o ? Object.fromEntries(Object.entries(o).filter(([k]) => !NOT_CONTENT.includes(k))) : o)
  const shadow = strip(data) as Record<string, unknown>
  await stampContentDate({ ...args, data: shadow, originalDoc: strip(originalDoc) } as never)
  data.contentHash = shadow.contentHash
  data.contentUpdatedAt = shadow.contentUpdatedAt
  return data
}

const code = (name: string, label: string, description: string, language: string): Field => ({ name, label, type: 'code', admin: { language, description } })

const sources: Field = {
  name: 'sources',
  type: 'array',
  labels: { singular: 'Source', plural: 'Sources' },
  admin: { description: 'Official vendor docs this step relies on (at least one, https). These drive the freshness checks.', initCollapsed: true },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'url', type: 'text', required: true, validate: (v: unknown) => (typeof v === 'string' && /^https:\/\/\S+$/.test(v) ? true : 'Use a full https:// link') },
      ],
    },
  ],
}

const stepFields: Field[] = [
  {
    type: 'row',
    fields: [
      { name: 'title', type: 'text', required: true, admin: { description: 'Imperative: “Create the hub virtual network”.' } },
      { name: 'key', type: 'text', required: true, admin: { description: 'Stable id (lowercase, hyphens). Never change it once published.', width: '30%' } },
    ],
  },
  { name: 'why', type: 'textarea', required: true, admin: { description: 'One or two sentences: why this step matters.' } },
  {
    name: 'portal',
    type: 'group',
    admin: { description: 'Portal tab: a breadcrumb and a field-by-field settings table. Leave empty if the portal can’t do this step.' },
    fields: [
      { name: 'breadcrumb', type: 'array', admin: { initCollapsed: true }, fields: [{ name: 'item', type: 'text', required: true }] },
      {
        name: 'settings',
        type: 'array',
        admin: { initCollapsed: true },
        fields: [{ type: 'row', fields: [{ name: 'setting', type: 'text', required: true }, { name: 'value', type: 'text', required: true }, { name: 'note', type: 'text' }] }],
      },
    ],
  },
  {
    name: 'cli',
    label: 'CLI',
    type: 'group',
    fields: [
      { name: 'tool', type: 'select', options: ['az', 'aws', 'gcloud', 'oci', 'other'].map((v) => ({ label: v, value: v })), admin: { description: 'Which CLI, so the freshness check can test every command with --help.' } },
      code('code', 'Commands (bash)', 'Use {{variable}} for the reader’s values. Never put secrets here.', 'shell'),
    ],
  },
  code('powershell', 'PowerShell', 'Only if PowerShell genuinely works for this step.', 'powershell'),
  code('bicep', 'Bicep', 'All Bicep snippets in a guide must build together as one file (checked weekly).', 'bicep'),
  code('terraform', 'Terraform', 'All Terraform snippets in a guide must validate together (checked weekly).', 'hcl'),
  { name: 'watchOut', label: 'Watch out', type: 'textarea', admin: { description: 'Known gotcha (amber callout). Optional.' } },
  {
    name: 'verify',
    label: 'Check it worked',
    type: 'group',
    fields: [
      { name: 'shell', type: 'select', defaultValue: 'bash', options: ['bash', 'powershell', 'text'].map((v) => ({ label: v, value: v })) },
      code('code', 'Command', 'Optional command to run.', 'shell'),
      { name: 'expected', type: 'textarea', required: true, admin: { description: 'What the reader should see.' } },
    ],
  },
  { name: 'rollback', label: 'If it went wrong / undo', type: 'textarea', required: true, admin: { description: 'How to undo this step, or “Nothing to undo”.' } },
  { name: 'diagramFocus', type: 'text', hasMany: true, admin: { description: 'Node ids in the guide’s scene to highlight while this step is open.' } },
  sources,
  { name: 'local', type: 'checkbox', admin: { description: 'A purely local step (open a terminal, sign in) that needs no source.' } },
]

export const Guides: CollectionConfig = {
  slug: 'guides',
  admin: {
    useAsTitle: 'title',
    group: 'Setup guides',
    defaultColumns: ['title', 'status', 'category', 'updatedAt'],
    preview: (doc) => `/guides/${doc?.slug ?? ''}`,
    description: 'Each guide has a page at /guides/<slug>. Lock-out-risk guides stay drafts until “Approved by Chalks” is ticked.',
  },
  access: {
    read: readGuides,
    create: isAdmin,
    update: ({ req: { user } }) => isEditor(user as U) || isFreshnessBot(user as U),
    delete: isAdmin,
  },
  defaultSort: 'title',
  hooks: { beforeValidate: [validate], beforeChange: [beforeChange], afterChange: [refreshContent], afterDelete: [refreshContentOnDelete] },
  endpoints: [{ path: '/:id/mark-reviewed', method: 'post', handler: markReviewed }],
  fields: [
    { name: 'title', type: 'text', required: true, admin: { description: 'The thing set up, plainly: “Azure hub-and-spoke network”.' } },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Overview',
          fields: [
            { name: 'summary', type: 'textarea', admin: { description: 'One or two sentences for cards, feeds and the default meta description.' } },
            { name: 'outcome', type: 'text', admin: { description: '“By the end you’ll have …”' } },
            { name: 'inShort', label: 'In short', type: 'textarea', admin: { description: 'Two or three sentences that answer the page on their own. Quoted by AI assistants.' } },
            { name: 'keyPoints', type: 'array', admin: { initCollapsed: true, description: 'Three to five bullets.' }, fields: [{ name: 'point', type: 'text', required: true }] },
            {
              type: 'row',
              fields: [
                { name: 'timeMinutes', label: 'Time (minutes)', type: 'number', min: 1 },
                { name: 'costNote', type: 'text', admin: { description: '“Free tier” or “≈ £x/month while running”.' } },
                { name: 'costGbp', label: 'Cost (£/month)', type: 'number', min: 0, admin: { description: 'For structured data. 0 = free; empty = unknown.' } },
              ],
            },
            { type: 'row', fields: [{ name: 'worksWith', type: 'text', admin: { description: 'Optional: “PAN-OS 11.x”, “FortiOS 7.4 / 7.6”.' } }, { name: 'freeToTry', type: 'checkbox', admin: { description: 'Can be tried on a free tier or trial.' } }] },
            { name: 'sceneSlug', label: 'Diagram scene', type: 'text', validate: (v: unknown) => (!v || (typeof v === 'string' && v in GUIDE_SCENES) ? true : `Unknown scene. Known: ${Object.keys(GUIDE_SCENES).join(', ')}`), admin: { description: 'The coded “What you’ll build” scene in src/guides/scenes.' } },
          ],
        },
        {
          label: 'Before you start',
          fields: [
            { name: 'prerequisites', type: 'array', fields: [{ name: 'item', type: 'text', required: true }] },
            { name: 'licences', type: 'text', admin: { description: 'The licence needed, e.g. “Entra ID P1”. Never hide licence gates.' } },
            { name: 'roles', type: 'array', admin: { description: 'Exact built-in roles (least privilege): “Conditional Access Administrator”, not “Global Administrator”.' }, fields: [{ name: 'role', type: 'text', required: true }] },
            { name: 'blastRadius', label: 'What it changes', type: 'textarea' },
            { name: 'productionWarning', label: 'If this is production', type: 'textarea' },
            {
              name: 'lockout',
              type: 'group',
              admin: { description: 'Required when “Needs Chalks’ review” is ticked (lock-out risk).' },
              fields: [
                { name: 'beforeYouStart', type: 'textarea', admin: { description: 'Confirm break-glass accounts; keep a second admin session or console open.' } },
                { name: 'undo', label: 'How to undo if you lock yourself out', type: 'textarea' },
              ],
            },
          ],
        },
        {
          label: 'Values and steps',
          fields: [
            {
              name: 'variables',
              label: 'Your values',
              type: 'array',
              admin: { description: 'The reader’s form. Saved only in their browser. Never ask for secrets.', initCollapsed: true },
              fields: [
                { type: 'row', fields: [{ name: 'key', type: 'text', required: true }, { name: 'label', type: 'text', required: true }, { name: 'default', type: 'text', required: true }] },
                { type: 'row', fields: [{ name: 'pattern', type: 'text', admin: { description: 'Regular expression, no slashes.' } }, { name: 'help', type: 'text' }] },
              ],
            },
            { name: 'steps', type: 'array', labels: { singular: 'Step', plural: 'Steps' }, admin: { initCollapsed: true }, fields: stepFields },
          ],
        },
        {
          label: 'Wrap-up',
          fields: [
            { name: 'finalChecks', type: 'textarea', admin: { description: 'An end-to-end test of the whole setup.' } },
            { name: 'goodLooksLike', label: 'What good looks like', type: 'array', admin: { description: 'Baseline guides: the closing checklist.' }, fields: [{ name: 'item', type: 'text', required: true }] },
            { name: 'teardown', label: 'Tidy up and costs', type: 'textarea', admin: { description: 'Deploy guides: how to remove everything and what keeps costing money.' } },
            { name: 'nextSteps', type: 'array', fields: [{ type: 'row', fields: [{ name: 'label', type: 'text', required: true }, { name: 'href', type: 'text', required: true }] }] },
            faqField,
          ],
        },
        {
          label: 'Review (internal)',
          description: 'Never shown on the site. Drives the freshness checks.',
          fields: [
            { type: 'ui', name: 'freshnessPanel', admin: { components: { Field: '/guides/admin/FreshnessPanel#FreshnessPanel' } } },
            { type: 'row', fields: [{ name: 'lastReviewedAt', type: 'date', access: { read: internalRead }, admin: { readOnly: true } }, { name: 'reviewedBy', type: 'text', access: { read: internalRead }, admin: { readOnly: true } }, { name: 'reviewIntervalDays', type: 'number', defaultValue: 180, access: { read: internalRead }, admin: { description: '90 for fast-moving consoles (Entra, Intune, Azure, AWS).' } }] },
            { name: 'reviewNotes', type: 'textarea', access: { read: internalRead }, admin: { description: 'What it was checked against, with doc dates or versions.' } },
            {
              name: 'freshness',
              type: 'group',
              access: { read: internalRead },
              admin: { description: 'Written by the weekly freshness check. Don’t edit by hand.', readOnly: true },
              fields: [
                { name: 'state', type: 'select', defaultValue: 'fresh', options: ['fresh', 'due', 'needsReview', 'broken'].map((v) => ({ label: v, value: v })) },
                { name: 'lastCheckedAt', type: 'date' },
                {
                  name: 'signals',
                  type: 'array',
                  fields: [
                    { name: 'stepKey', type: 'text' },
                    { name: 'signal', type: 'text', required: true },
                    { name: 'severity', type: 'select', required: true, options: ['low', 'medium', 'high'].map((v) => ({ label: v, value: v })) },
                    { name: 'detail', type: 'text' },
                    { name: 'sourceUrl', type: 'text' },
                    { name: 'changedOn', type: 'text' },
                    { name: 'at', type: 'text' },
                  ],
                },
                {
                  name: 'fingerprints',
                  type: 'array',
                  fields: [
                    { name: 'url', type: 'text', required: true },
                    { name: 'kind', type: 'text', required: true },
                    { name: 'value', type: 'text', required: true },
                    { name: 'recordedAt', type: 'text', required: true },
                  ],
                },
              ],
            },
            { name: 'seedHash', type: 'text', access: { read: internalRead }, admin: { hidden: true } },
          ],
        },
        seoTab,
      ],
    },
    { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { position: 'sidebar' } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: 'Planned (coming soon, not indexed)', value: 'planned' },
        { label: 'Draft (private)', value: 'draft' },
        { label: 'Published', value: 'published' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'needsChalksReview', label: 'Needs Chalks’ review', type: 'checkbox', access: { read: internalRead }, admin: { position: 'sidebar', description: 'Lock-out risk: stays a draft until approved.' } },
    { name: 'chalksApproved', label: 'Approved by Chalks', type: 'checkbox', access: { read: internalRead }, admin: { position: 'sidebar', condition: (d) => Boolean(d?.needsChalksReview) } },
    { name: 'guideType', type: 'select', required: true, options: Object.entries(GUIDE_TYPE_LABELS).map(([value, label]) => ({ label, value })), admin: { position: 'sidebar' } },
    { name: 'category', type: 'select', required: true, options: Object.entries(GUIDE_CATEGORIES).map(([value, label]) => ({ label, value })), admin: { position: 'sidebar' } },
    { name: 'vendors', type: 'relationship', relationTo: 'vendors', hasMany: true, admin: { position: 'sidebar' } },
    { name: 'product', type: 'text', admin: { position: 'sidebar', description: 'Main product, exactly as on the vendor’s product list. Groups guides on the vendor hub.' } },
    { name: 'difficulty', type: 'select', required: true, defaultValue: 'intermediate', options: Object.entries(DIFFICULTY_LABELS).map(([value, label]) => ({ label, value })), admin: { position: 'sidebar' } },
    { name: 'relatedApps', label: 'Related tools', type: 'relationship', relationTo: 'apps', hasMany: true, admin: { position: 'sidebar' } },
    { name: 'relatedWalkthroughs', type: 'relationship', relationTo: 'walkthroughs', hasMany: true, admin: { position: 'sidebar' } },
    { name: 'relatedArticles', type: 'relationship', relationTo: 'articles', hasMany: true, admin: { position: 'sidebar' } },
    { name: 'relatedGuides', type: 'relationship', relationTo: 'guides', hasMany: true, admin: { position: 'sidebar' } },
    { name: 'relatedCheatSheets', type: 'text', hasMany: true, admin: { position: 'sidebar', description: 'Cheat sheet slugs.' } },
    audiencesField(['administrator', 'engineer']),
    ...editorsPickFields,
    { name: 'startHere', label: 'Start here', type: 'checkbox', admin: { position: 'sidebar', description: 'Show in the “Start here” row on /guides.' } },
    { name: 'publishedAt', type: 'date', admin: { position: 'sidebar', readOnly: true } },
    ...contentDateFields,
  ],
}
