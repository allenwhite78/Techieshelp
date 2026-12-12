/**
 * The one site bot for every scheduled job (Chalks, 12 Dec 2026): guide and site freshness, and the Domain Health
 * Hall of Fame. One Payload user with role "site-bot", one API key, one GitHub secret.
 *
 * The secret is PAYLOAD_SITE_BOT_KEY. The old per-job secrets (PAYLOAD_FRESHNESS_BOT_KEY,
 * PAYLOAD_DOMAIN_HEALTH_BOT_KEY) are still read as fallbacks until Chalks has switched over, and the setup check says
 * which one was used.
 */

export const SITE_BOT_SECRET = 'PAYLOAD_SITE_BOT_KEY'
export const FALLBACK_SECRETS = ['PAYLOAD_FRESHNESS_BOT_KEY', 'PAYLOAD_DOMAIN_HEALTH_BOT_KEY'] as const

export function siteBotKey(env: Record<string, string | undefined>): { key: string; from: string | null } {
  for (const name of [SITE_BOT_SECRET, ...FALLBACK_SECRETS]) {
    const v = (env[name] ?? '').trim()
    if (v) return { key: v, from: name }
  }
  return { key: '', from: null }
}

/** Everything the scheduled jobs do through the API. The setup check fails if any is missing. */
export const NEEDS: [collection: string, op: string, why: string][] = [
  ['guides', 'read', 'guide freshness: read guides, including review fields'],
  ['guides', 'update', 'guide freshness: write the freshness results (the collection limits it to those fields)'],
  ['improvement-tasks', 'read', 'read its own open tasks, so re-runs update rather than duplicate'],
  ['improvement-tasks', 'create', 'raise tasks'],
  ['improvement-tasks', 'update', 'update its own tasks'],
  ['hall-of-fame', 'read', 'Hall of Fame: read claims and listed domains'],
  ['hall-of-fame', 'update', 'Hall of Fame: save each check'],
]

/** Things the bot must not be able to do. The setup check fails if the key can do any of them (too much power). */
export const MUST_NOT: [collection: string, op: string][] = [
  ['users', 'create'], ['users', 'update'], ['users', 'delete'],
  ['articles', 'update'], ['apps', 'update'], ['walkthroughs', 'update'], ['cheat-sheets', 'update'], ['templates', 'update'],
  ['guides', 'create'], ['guides', 'delete'],
  ['improvement-tasks', 'delete'], ['hall-of-fame', 'create'], ['hall-of-fame', 'delete'],
  ['patch-releases', 'update'], ['legal-pages', 'update'], ['media', 'create'],
]

export type SetupProblem = { title: string; fix: string }
type Access = { canAccessAdmin?: boolean; collections?: Record<string, Record<string, unknown>> }

export const SITE_BOT_FIX =
  'In the admin panel: Users → Create new → role “Site bot (API only)” → tick Enable API Key → save and copy the key. ' +
  'In GitHub: Settings → Secrets and variables → Actions → New repository secret PAYLOAD_SITE_BOT_KEY → paste it. ' +
  'Then run both workflows (Guides freshness, Domain Health Hall of Fame) with “setup_check” ticked.'

export function can(a: Access, c: string, op: string): boolean {
  const v = a.collections?.[c]?.[op]
  return v === true || (typeof v === 'object' && v !== null && (v as { permission?: boolean }).permission === true)
}

/** One line per permission, for the job summary: what the key can and can't do. */
export function permissionReport(body: unknown): string[] {
  const a = (body ?? {}) as Access
  return [
    ...NEEDS.map(([c, op, why]) => `${can(a, c, op) ? '✅' : '❌'} can ${op} ${c}: ${why}`),
    ...MUST_NOT.map(([c, op]) => `${can(a, c, op) ? '❌ CAN' : '✅ can’t'} ${op} ${c}`),
    `${a.canAccessAdmin ? '❌ CAN' : '✅ can’t'} open the admin panel`,
  ]
}

/**
 * Decide from GET /api/access (Payload's "what may this caller do", sent with the key) whether the jobs can run.
 * The key must belong to the least-privilege site bot: every permission in NEEDS, none in MUST_NOT, no admin panel.
 * An editor's or admin's key opens the admin panel and is refused, so a person's key can never run the bot.
 */
export function siteBotProblem(input: { url: string; key: string; from?: string | null; status?: number; body?: unknown; error?: string }): SetupProblem | null {
  if (!input.url) return { title: 'PAYLOAD_URL isn’t set', fix: 'Set PAYLOAD_URL in the workflow (it should be https://techieshelp.com).' }
  if (!input.key) return { title: `The ${SITE_BOT_SECRET} secret is missing or empty`, fix: SITE_BOT_FIX }
  if (input.error) return { title: `Couldn’t reach ${input.url}: ${input.error}`, fix: 'Check the site is up and reachable from GitHub (firewall, Cloudflare or rate limits blocking GitHub’s runners).' }
  if (input.status === 401 || input.status === 403) return { title: `The site refused the bot’s API key (HTTP ${input.status})`, fix: `The key may be old, or API keys may be turned off for the user. ${SITE_BOT_FIX}` }
  if (!input.status || input.status >= 400) return { title: `The site answered HTTP ${input.status ?? 'nothing'} to /api/access`, fix: 'Check the site and its logs (docker compose logs techieshelp), then run the workflow again.' }
  const a = (input.body ?? {}) as Access
  if (a.canAccessAdmin) return { title: 'The key belongs to an admin-panel user, not the site bot', fix: `Only the least-privilege site bot may run these jobs: replace the secret with the site bot’s key, and rotate the key you used. ${SITE_BOT_FIX}` }
  const missing = NEEDS.filter(([c, op]) => !can(a, c, op)).map(([c, op]) => `${op} ${c}`)
  if (missing.length) return { title: `The key can’t do everything the jobs need (missing: ${missing.join(', ')})`, fix: `The key doesn’t belong to the site bot, or the user’s role isn’t “Site bot”. ${SITE_BOT_FIX}` }
  const extra = MUST_NOT.filter(([c, op]) => can(a, c, op)).map(([c, op]) => `${op} ${c}`)
  if (extra.length) return { title: `The key can do more than the site bot should (${extra.join(', ')})`, fix: `Use a user whose role is “Site bot”, not another role. ${SITE_BOT_FIX}` }
  return null
}
