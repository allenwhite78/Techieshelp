/**
 * Engagement signals (claude/build-handoff-engagement-signals.md): shared constants and pure helpers.
 * No personal data anywhere: votes and downloads are aggregate counters; the browser keeps its own memory.
 */
import { AUDIENCE_VALUES, type Audience } from './audiences'

/** Content types that can be voted on, saved or downloaded. The id is always the item's slug. */
export const ITEM_TYPES = ['app', 'article', 'walkthrough', 'template', 'cheat-sheet', 'patch-release', 'reference', 'guide'] as const
export type ItemType = (typeof ITEM_TYPES)[number]
export const isItemType = (v: unknown): v is ItemType => typeof v === 'string' && (ITEM_TYPES as readonly string[]).includes(v)

/** Payload collection behind each item type (reference pages have no collection; guides don't exist yet). */
export const COLLECTION_OF: Partial<Record<ItemType, string>> = {
  app: 'apps',
  article: 'articles',
  walkthrough: 'walkthroughs',
  template: 'templates',
  'cheat-sheet': 'cheat-sheets',
  'patch-release': 'patch-releases',
}

/** Public URL of an item, for toolkit cards and admin links. */
export function itemPath(type: ItemType, slug: string): string {
  const base: Record<ItemType, string> = {
    app: '/apps',
    article: '/articles',
    walkthrough: '/walkthroughs',
    template: '/templates',
    'cheat-sheet': '/cheat-sheets',
    'patch-release': '/patch-tuesday',
    reference: '/reference',
    guide: '/guides',
  }
  return `${base[type]}/${slug}`
}

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  app: 'Tools',
  article: 'Articles',
  walkthrough: 'Walkthroughs',
  template: 'Templates',
  'cheat-sheet': 'Cheat sheets',
  'patch-release': 'Patch Tuesday',
  reference: 'Reference',
  guide: 'Guides',
}

export const DOWN_REASONS = [
  { value: 'outdated', label: 'Wrong or out of date' },
  { value: 'missing', label: 'Missing something' },
  { value: 'unclear', label: 'Hard to follow' },
  { value: 'broken', label: 'Didn’t work' },
  { value: 'other', label: 'Other' },
] as const
export type DownReason = (typeof DOWN_REASONS)[number]['value']
export const isDownReason = (v: unknown): v is DownReason => typeof v === 'string' && DOWN_REASONS.some((r) => r.value === v)
export const isRole = (v: unknown): v is Audience => typeof v === 'string' && (AUDIENCE_VALUES as string[]).includes(v)

/** "1 download", "37 downloads", "1,204 downloads", "12.4k downloads". Nothing at all for zero. */
export function formatDownloads(n: number | null | undefined): string {
  const v = Math.max(0, Math.floor(Number(n) || 0))
  if (v === 0) return ''
  if (v === 1) return '1 download'
  if (v <= 9999) return `${v.toLocaleString('en-GB')} downloads`
  const k = Math.floor(v / 100) / 10
  return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k downloads`
}

/** Plain text, no HTML, collapsed whitespace, capped. */
export function cleanText(v: unknown, max = 500): string {
  return String(v ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

/** Crawlers, link-preview fetchers (Slack, Teams, social unfurlers) and scripted clients. */
const BOT_RE =
  /bot\b|bot\/|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|slack|skypeuripreview|microsoft (teams|office)|teams\/|linkedinbot|twitterbot|bingpreview|headless|python-requests|curl\/|wget\/|httpclient|okhttp|go-http-client|java\/|axios\/|node-fetch|scrapy|lighthouse|pagespeed|monitor|uptime|feedfetcher|validator/i

export function isBot(userAgent: string | null | undefined): boolean {
  const ua = (userAgent ?? '').trim()
  return ua === '' || BOT_RE.test(ua)
}
