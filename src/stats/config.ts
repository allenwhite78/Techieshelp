/**
 * Site stats: our own, cookieless analytics (claude/proposal-site-stats.md, approved by Chalks 21 Dec 2026).
 * Constants shared by the collector, the nightly job and the tests. No cookies, nothing stored in the visitor's
 * browser, no raw IP addresses anywhere, no consent prompts: if a feature would need consent, it isn't here.
 */

/** Flush the in-memory buffer every 10 seconds, or sooner once it holds this many hits (§3). */
export const FLUSH_MS = 10_000
export const FLUSH_HITS = 500
/** The largest beacon body we read. */
export const MAX_BODY_BYTES = 1024
/** Distinct values kept per day for referrer domains and 404 paths; the rest are counted as "(other)" (§3). */
export const DIM_CAP = 200
/** Distinct landing rows (page and source) kept per day; the rest count as "other pages" (S4). */
export const LANDING_CAP = 500
/** Hits per minute from one connection before the rest are dropped (counted in memory under a hashed key). */
export const RATE_PER_MINUTE = 120
/** The pseudonymous visitor hash also covers the site, so the same visitor on another site couldn't match. */
export const SITE_ID = 'techieshelp.com'

export const OTHER = '(other)'

/** Defaults and limits for the admin settings (§4). */
export const RETENTION = { dailyMonths: 13, dailyMin: 3, dailyMax: 36, monthlyYears: 5, monthlyMin: 1, monthlyMax: 10 } as const
export const CAP_DEFAULT_MB = 500
export const CAP_AMBER = 0.9

/**
 * Event names the beacon accepts: the ones the site already sends to GA4 (§2: "reuse the event names"). A test
 * fails if a `track('…')` call in the code uses a name that isn't here, so the two never drift.
 */
export const STATS_EVENTS = [
  'app_use', 'guide_complete', 'nav_click', 'newsletter_signup', 'save_item', 'search_select', 'share', 'sponsor_click',
  'studio_action', 'studio_open', 'template_download', 'useful_vote',
  'cost_bill_matched', 'cost_board_created', 'cost_budget_created', 'cost_card_pinned', 'cost_dates_ics', 'cost_dates_to_calendar',
  'cost_file_imported', 'cost_mapping_created', 'cost_metric_added', 'cost_new_month_imported', 'cost_note_added',
  'cost_reminder_downloaded', 'cost_report_exported', 'cost_sample_opened', 'cost_sql_run', 'cost_tag_rule_saved', 'cost_view_saved',
  'docstudio_bundle_built', 'docstudio_clean_applied', 'docstudio_file_loaded', 'docstudio_output_downloaded', 'docstudio_pdf_tool',
  'docstudio_policy_exported', 'docstudio_redaction_applied', 'docstudio_verify_failed', 'docstudio_workflow_step',
  'itcal_embed_copied', 'itcal_export', 'itcal_feed_subscribed', 'itcal_ics_downloaded', 'itcal_own_date_added',
  'itcal_return_with_stack', 'itcal_settings_exported', 'itcal_share_link', 'itcal_stack_created', 'itcal_view_saved',
] as const
export type StatsEvent = (typeof STATS_EVENTS)[number]
const EVENT_SET = new Set<string>(STATS_EVENTS)
export const isStatsEvent = (e: unknown): e is StatsEvent => typeof e === 'string' && EVENT_SET.has(e)

/** AI assistants people arrive from (shown as one group in S2's dashboard). */
export const AI_REFERRERS = ['chatgpt.com', 'chat.openai.com', 'perplexity.ai', 'copilot.microsoft.com', 'gemini.google.com', 'claude.ai', 'chat.mistral.ai', 'grok.com', 'deepseek.com', 'you.com', 'phind.com', 'meta.ai'] as const

/** The stats tables, in the order the size panel shows them. Names are constants, so building SQL from them is safe. */
export const STATS_TABLES = [
  'site_stats_daily_pages', 'site_stats_daily_dims', 'site_stats_daily_events', 'site_stats_daily_landings',
  'site_stats_monthly_pages', 'site_stats_monthly_dims', 'site_stats_monthly_events', 'site_stats_monthly_landings',
  'site_stats_seen', 'site_stats_salt', 'site_stats_state', 'site_stats_log',
] as const

/** The environment switch (§3): SITE_STATS=off stops the beacon being served and the endpoint drops every hit. */
export const envEnabled = () => (process.env.SITE_STATS ?? '').trim().toLowerCase() !== 'off'
